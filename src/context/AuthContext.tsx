import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { api, type AuthUser, type PlantSceneId, type SavedProgram, type UserProgress } from '../utils/api';
import {
  MAX_PROGRAM_DESC_LENGTH,
  MAX_PROGRAM_NAME_LENGTH,
  MAX_ST_CODE_LENGTH,
  mergeUserProgress,
  sanitizeDisplayName,
  sanitizePlantScene,
  sanitizeProgress,
  sanitizeRungs,
  validatePlcProgramWrite,
  validateUserProgressWrite,
} from '../utils/userProgressSchema';
import type { LadderRung } from '../plc/types';

const GUEST_MODE_KEY = 'automation_hub_guest_mode_v2';
const GUEST_PROGRESS_KEY = 'automation_hub_guest_progress_v2';
const GUEST_PROGRAMS_KEY = 'automation_hub_guest_programs_v2';

const EMPTY_PROGRESS: UserProgress = {
  completedLessonIds: [],
  quizBestScores: {},
  completedChallengeIds: [],
};

function readGuestProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(GUEST_PROGRESS_KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      quizBestScores: parsed.quizBestScores && typeof parsed.quizBestScores === 'object' ? parsed.quizBestScores : {},
      completedChallengeIds: Array.isArray(parsed.completedChallengeIds) ? parsed.completedChallengeIds : [],
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

function writeGuestProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

function clearGuestFlag(): void {
  try {
    localStorage.removeItem(GUEST_MODE_KEY);
  } catch {
    // ignore
  }
}

function hasAnyProgress(progress: UserProgress): boolean {
  return (
    progress.completedLessonIds.length > 0 ||
    progress.completedChallengeIds.length > 0 ||
    Object.keys(progress.quizBestScores).length > 0
  );
}

function progressEquals(a: UserProgress, b: UserProgress): boolean {
  if (a.completedLessonIds.length !== b.completedLessonIds.length) return false;
  if (a.completedChallengeIds.length !== b.completedChallengeIds.length) return false;
  for (let i = 0; i < a.completedLessonIds.length; i++) {
    if (a.completedLessonIds[i] !== b.completedLessonIds[i]) return false;
  }
  for (let i = 0; i < a.completedChallengeIds.length; i++) {
    if (a.completedChallengeIds[i] !== b.completedChallengeIds[i]) return false;
  }
  const aKeys = Object.keys(a.quizBestScores);
  const bKeys = Object.keys(b.quizBestScores);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) {
    if (a.quizBestScores[k] !== b.quizBestScores[k]) return false;
  }
  return true;
}

function readGuestPrograms(): SavedProgram[] {
  try {
    const raw = localStorage.getItem(GUEST_PROGRAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestPrograms(programs: SavedProgram[]): void {
  try {
    localStorage.setItem(GUEST_PROGRAMS_KEY, JSON.stringify(programs));
  } catch {
    // Ignore storage quota errors
  }
}

function toIsoTimestamp(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapFirebaseUser(fbUser: FirebaseUser): AuthUser {
  return {
    id: fbUser.uid,
    name: sanitizeDisplayName(fbUser.displayName ?? fbUser.email?.split('@')[0]),
    email: fbUser.email ?? '',
    createdAt: fbUser.metadata.creationTime ?? new Date().toISOString(),
    photoURL: fbUser.photoURL ?? null,
    provider: 'google',
  };
}

function mapFirebaseAuthError(error: unknown): Error {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return new Error('Google sign-in was cancelled before completing.');
    case 'auth/cancelled-popup-request':
      return new Error('Another sign-in window is already open. Please finish or close it first.');
    case 'auth/popup-blocked':
      return new Error('Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.');
    case 'auth/unauthorized-domain':
      return new Error('This domain is not yet authorized for Google sign-in. Please check Firebase Auth settings.');
    case 'auth/network-request-failed':
      return new Error('Network error while contacting Google sign-in. Please check your connection and retry.');
    case 'auth/account-exists-with-different-credential':
      return new Error('An account already exists with this email using a different sign-in method.');
    case 'auth/too-many-requests':
      return new Error('Too many sign-in attempts. Please wait a moment and try again.');
    default:
      return new Error('Unable to sign in with Google right now. Please try again.');
  }
}

function parseCleanRungs(content: string): LadderRung[] {
  try {
    const parsed = JSON.parse(content);
    const bounded = sanitizeRungs(parsed);
    const plain = JSON.parse(JSON.stringify(bounded)) as unknown[];
    return plain.filter((item): item is LadderRung => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
  } catch {
    return [];
  }
}

function sanitizeProgramName(raw: string): string {
  const cleaned = raw.trim().slice(0, MAX_PROGRAM_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'Untitled Program';
}

function sanitizeProgramDescription(raw: string): string {
  return raw.trim().slice(0, MAX_PROGRAM_DESC_LENGTH);
}

interface AuthContextValue {
  user: AuthUser | null;
  isGuest: boolean;
  loading: boolean;
  progress: UserProgress;
  savedPrograms: SavedProgram[];
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  toggleLessonComplete: (lessonId: string) => Promise<void>;
  recordQuizScore: (quizId: string, scorePercent: number) => Promise<void>;
  markChallengeComplete: (challengeId: string) => Promise<void>;
  saveProgram: (data: {
    id?: string;
    name: string;
    language: 'ladder' | 'st';
    description: string;
    plantScene: PlantSceneId;
    content: string;
  }) => Promise<SavedProgram>;
  deleteProgram: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [progress, setProgress] = useState<UserProgress>({ ...EMPTY_PROGRESS });
  const [savedPrograms, setSavedPrograms] = useState<SavedProgram[]>([]);

  const authSourceRef = useRef<'firebase' | 'local' | null>(null);
  const firebaseDocReadyUidRef = useRef<string | null>(null);
  const isGuestRef = useRef<boolean>(false);
  isGuestRef.current = isGuest;

  const progressRef = useRef<UserProgress>(progress);
  progressRef.current = progress;

  const savedProgramsRef = useRef<SavedProgram[]>(savedPrograms);
  savedProgramsRef.current = savedPrograms;

  const hydrationRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const mergeGuestOnNextHydrateRef = useRef<boolean>(false);

  const hydrateLocalBackendData = useCallback(async () => {
    const [progRes, progsRes] = await Promise.all([api.getProgress(), api.listPrograms()]);
    setProgress(progRes.progress);
    setSavedPrograms(progsRes.programs);
  }, []);

  const ensureFirebaseUserDoc = useCallback(
    async (fbUser: FirebaseUser, mergeGuest: boolean): Promise<UserProgress> => {
      const uid = fbUser.uid;
      const userPath = `users/${uid}`;
      const userDocRef = doc(db, 'users', uid);

      let snap;
      try {
        snap = await getDoc(userDocRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      }

      const displayName = sanitizeDisplayName(fbUser.displayName ?? fbUser.email?.split('@')[0]);
      const localGuest = sanitizeProgress(readGuestProgress());

      if (!snap.exists()) {
        const initialProgress = hasAnyProgress(localGuest) ? localGuest : { ...EMPTY_PROGRESS };
        const nowSentinel = Symbol('serverTime');
        const check = validateUserProgressWrite(
          {
            uid,
            displayName,
            completedLessonIds: initialProgress.completedLessonIds,
            completedChallengeIds: initialProgress.completedChallengeIds,
            quizBestScores: initialProgress.quizBestScores,
            createdAt: nowSentinel,
            updatedAt: nowSentinel,
          },
          {
            authUid: uid,
            emailVerified: fbUser.emailVerified,
            pathUserId: uid,
            isUpdate: false,
            requestTime: nowSentinel,
          },
        );
        if (!check.valid) {
          throw new Error(check.reason ?? 'Invalid user profile payload');
        }
        try {
          await setDoc(userDocRef, {
            uid,
            displayName,
            completedLessonIds: initialProgress.completedLessonIds,
            completedChallengeIds: initialProgress.completedChallengeIds,
            quizBestScores: initialProgress.quizBestScores,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, userPath);
        }
        firebaseDocReadyUidRef.current = uid;
        return initialProgress;
      }

      const rawData = snap.data() as Partial<UserProgress> & { displayName?: string };
      const remoteProgress = sanitizeProgress(rawData);
      firebaseDocReadyUidRef.current = uid;

      if (mergeGuest && hasAnyProgress(localGuest)) {
        const merged = mergeUserProgress(localGuest, remoteProgress);
        if (!progressEquals(merged, remoteProgress)) {
          try {
            await updateDoc(userDocRef, {
              displayName: sanitizeDisplayName(rawData.displayName ?? displayName),
              completedLessonIds: merged.completedLessonIds,
              completedChallengeIds: merged.completedChallengeIds,
              quizBestScores: merged.quizBestScores,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, userPath);
          }
          return merged;
        }
      }

      return remoteProgress;
    },
    [],
  );

  const hydrateFirebaseUser = useCallback(
    (fbUser: FirebaseUser, mergeGuest: boolean): Promise<void> => {
      if (hydrationRef.current && hydrationRef.current.uid === fbUser.uid) {
        return hydrationRef.current.promise;
      }
      const promise = (async () => {
        const mapped = mapFirebaseUser(fbUser);
        authSourceRef.current = 'firebase';
        setUser(mapped);
        setIsGuest(false);
        clearGuestFlag();

        try {
          const loadedProgress = await ensureFirebaseUserDoc(fbUser, mergeGuest);
          if (authSourceRef.current !== 'firebase' || auth.currentUser?.uid !== fbUser.uid) return;
          setProgress(loadedProgress);

          const programsPath = `users/${fbUser.uid}/programs`;
          const programsQuery = query(
            collection(db, 'users', fbUser.uid, 'programs'),
            where('ownerId', '==', fbUser.uid),
            limit(50),
          );
          let querySnap;
          try {
            querySnap = await getDocs(programsQuery);
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, programsPath);
          }
          if (authSourceRef.current !== 'firebase' || auth.currentUser?.uid !== fbUser.uid) return;

          const items: SavedProgram[] = querySnap.docs.map((docSnap) => {
            const d = docSnap.data() as {
              id?: string;
              ownerId?: string;
              name?: string;
              language?: 'ladder' | 'st';
              description?: string;
              plantScene?: string;
              code?: string;
              rungs?: unknown;
              updatedAt?: unknown;
            };
            const language: 'ladder' | 'st' = d.language === 'ladder' ? 'ladder' : 'st';
            const content =
              language === 'ladder'
                ? JSON.stringify(sanitizeRungs(d.rungs))
                : typeof d.code === 'string'
                  ? d.code
                  : '';
            return {
              id: typeof d.id === 'string' ? d.id : docSnap.id,
              userId: d.ownerId,
              name: typeof d.name === 'string' ? d.name : 'Untitled Program',
              language,
              description: typeof d.description === 'string' ? d.description : '',
              plantScene: sanitizePlantScene(typeof d.plantScene === 'string' ? d.plantScene : 'motor'),
              content,
              updatedAt: toIsoTimestamp(d.updatedAt),
            };
          });

          items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setSavedPrograms(items);
        } catch {
          // Structured error was already logged by handleFirestoreError; keep user signed in with safe local defaults.
        } finally {
          if (hydrationRef.current?.uid === fbUser.uid) {
            hydrationRef.current = null;
          }
        }
      })();

      hydrationRef.current = { uid: fbUser.uid, promise };
      return promise;
    },
    [ensureFirebaseUserDoc],
  );

  useEffect(() => {
    let active = true;
    let initialResolved = false;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;

      if (fbUser && fbUser.emailVerified) {
        const shouldMergeGuest = mergeGuestOnNextHydrateRef.current;
        mergeGuestOnNextHydrateRef.current = false;
        await hydrateFirebaseUser(fbUser, shouldMergeGuest);
        if (active && !initialResolved) {
          initialResolved = true;
          setLoading(false);
        }
        return;
      }

      if (fbUser && !fbUser.emailVerified) {
        await signOut(auth).catch(() => {});
      }

      if (!initialResolved) {
        initialResolved = true;
        try {
          const { user: currentUser } = await api.getMe();
          if (!active) return;
          if (currentUser) {
            authSourceRef.current = 'local';
            setUser({ ...currentUser, provider: 'email' });
            setIsGuest(false);
            clearGuestFlag();
            await hydrateLocalBackendData();
          } else {
            let storedGuest = false;
            try {
              storedGuest = localStorage.getItem(GUEST_MODE_KEY) === 'true';
            } catch {
              storedGuest = false;
            }
            if (storedGuest) {
              setIsGuest(true);
              setProgress(readGuestProgress());
              setSavedPrograms(readGuestPrograms());
            }
          }
        } catch {
          // Backend unreachable or no session; keep on sign-in screen
        } finally {
          if (active) setLoading(false);
        }
      } else if (authSourceRef.current === 'firebase') {
        authSourceRef.current = null;
        firebaseDocReadyUidRef.current = null;
        setUser(null);
        setProgress({ ...EMPTY_PROGRESS });
        setSavedPrograms([]);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateFirebaseUser, hydrateLocalBackendData]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: loggedIn } = await api.login(email, password);
      if (auth.currentUser) {
        authSourceRef.current = 'local';
        await signOut(auth).catch(() => {});
      }
      authSourceRef.current = 'local';
      firebaseDocReadyUidRef.current = null;
      setUser({ ...loggedIn, provider: 'email' });
      setIsGuest(false);
      clearGuestFlag();
      await hydrateLocalBackendData();
    },
    [hydrateLocalBackendData],
  );

  const loginWithGoogle = useCallback(async () => {
    const wasGuest = isGuestRef.current;
    mergeGuestOnNextHydrateRef.current = wasGuest;
    let credential;
    try {
      credential = await signInWithPopup(auth, googleProvider);
    } catch (err) {
      mergeGuestOnNextHydrateRef.current = false;
      throw mapFirebaseAuthError(err);
    }

    const fbUser = credential.user;
    if (!fbUser.emailVerified) {
      mergeGuestOnNextHydrateRef.current = false;
      await signOut(auth).catch(() => {});
      throw new Error('Your Google account email must be verified before signing in.');
    }

    mergeGuestOnNextHydrateRef.current = false;
    await hydrateFirebaseUser(fbUser, wasGuest);
  }, [hydrateFirebaseUser]);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { user: created } = await api.register(name, email, password);
      if (auth.currentUser) {
        authSourceRef.current = 'local';
        await signOut(auth).catch(() => {});
      }
      authSourceRef.current = 'local';
      firebaseDocReadyUidRef.current = null;
      setUser({ ...created, provider: 'email' });
      setIsGuest(false);
      clearGuestFlag();
      await hydrateLocalBackendData();
    },
    [hydrateLocalBackendData],
  );

  const logout = useCallback(async () => {
    const wasFirebase = authSourceRef.current === 'firebase' || Boolean(auth.currentUser);
    authSourceRef.current = null;
    firebaseDocReadyUidRef.current = null;
    hydrationRef.current = null;
    await Promise.all([
      wasFirebase ? signOut(auth).catch(() => {}) : Promise.resolve(),
      api.logout().catch(() => {}),
    ]);
    setUser(null);
    setIsGuest(false);
    setProgress({ ...EMPTY_PROGRESS });
    setSavedPrograms([]);
    clearGuestFlag();
  }, []);

  const enterGuestMode = useCallback(() => {
    authSourceRef.current = null;
    setIsGuest(true);
    setUser(null);
    setProgress(readGuestProgress());
    setSavedPrograms(readGuestPrograms());
    try {
      localStorage.setItem(GUEST_MODE_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const exitGuestMode = useCallback(() => {
    setIsGuest(false);
    clearGuestFlag();
  }, []);

  const commitProgress = useCallback(
    async (updater: (prev: UserProgress) => UserProgress) => {
      const prevState = progressRef.current;
      const nextState = updater(prevState);
      if (nextState === prevState) return;
      progressRef.current = nextState;
      setProgress(nextState);

      if (authSourceRef.current === 'firebase' && auth.currentUser) {
        const fbUser = auth.currentUser;
        const clean = sanitizeProgress(nextState);
        const userPath = `users/${fbUser.uid}`;
        const userDocRef = doc(db, 'users', fbUser.uid);
        try {
          if (firebaseDocReadyUidRef.current !== fbUser.uid) {
            await ensureFirebaseUserDoc(fbUser, false);
          }
          await updateDoc(userDocRef, {
            displayName: sanitizeDisplayName(user?.name ?? fbUser.displayName),
            completedLessonIds: clean.completedLessonIds,
            completedChallengeIds: clean.completedChallengeIds,
            quizBestScores: clean.quizBestScores,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.UPDATE, userPath);
          } catch {
            // Keep optimistic UI state; structured error logged above
          }
        }
        return;
      }

      if (user) {
        try {
          await api.saveProgress(nextState);
        } catch {
          // Keep optimistic UI update
        }
      } else {
        writeGuestProgress(nextState);
      }
    },
    [ensureFirebaseUserDoc, user],
  );

  const toggleLessonComplete = useCallback(
    async (lessonId: string) => {
      await commitProgress((prev) => {
        const exists = prev.completedLessonIds.includes(lessonId);
        return {
          ...prev,
          completedLessonIds: exists
            ? prev.completedLessonIds.filter((id) => id !== lessonId)
            : [...prev.completedLessonIds, lessonId],
        };
      });
    },
    [commitProgress],
  );

  const recordQuizScore = useCallback(
    async (quizId: string, scorePercent: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(scorePercent)));
      await commitProgress((prev) => {
        const currentBest = prev.quizBestScores[quizId] ?? 0;
        if (clamped <= currentBest && prev.quizBestScores[quizId] !== undefined) {
          return prev;
        }
        return {
          ...prev,
          quizBestScores: { ...prev.quizBestScores, [quizId]: clamped },
        };
      });
    },
    [commitProgress],
  );

  const markChallengeComplete = useCallback(
    async (challengeId: string) => {
      await commitProgress((prev) => {
        if (prev.completedChallengeIds.includes(challengeId)) return prev;
        return {
          ...prev,
          completedChallengeIds: [...prev.completedChallengeIds, challengeId],
        };
      });
    },
    [commitProgress],
  );

  const saveProgram = useCallback<AuthContextValue['saveProgram']>(
    async (data) => {
      if (authSourceRef.current === 'firebase' && auth.currentUser) {
        const fbUser = auth.currentUser;
        const uid = fbUser.uid;
        if (firebaseDocReadyUidRef.current !== uid) {
          await ensureFirebaseUserDoc(fbUser, false);
        }

        const existingProgram = data.id
          ? savedProgramsRef.current.find((p) => p.id === data.id && p.language === data.language)
          : undefined;
        const programId = existingProgram
          ? existingProgram.id
          : `prog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        const programPath = `users/${uid}/programs/${programId}`;
        const programRef = doc(db, 'users', uid, 'programs', programId);

        const name = sanitizeProgramName(data.name);
        const description = sanitizeProgramDescription(data.description);
        const plantScene = sanitizePlantScene(data.plantScene);
        const language: 'ladder' | 'st' = data.language === 'ladder' ? 'ladder' : 'st';

        const nowIso = new Date().toISOString();
        const nowSentinel = Symbol('serverTime');
        const cleanRungs = language === 'ladder' ? parseCleanRungs(data.content) : null;
        const cleanCode = language === 'st' ? data.content.slice(0, MAX_ST_CODE_LENGTH) : '';

        const baseValidation = {
          id: programId,
          ownerId: uid,
          name,
          language,
          description,
          plantScene,
          createdAt: nowSentinel,
          updatedAt: nowSentinel,
          ...(language === 'ladder' ? { rungs: cleanRungs ?? [] } : { code: cleanCode }),
        };

        const check = validatePlcProgramWrite(baseValidation, {
          authUid: uid,
          emailVerified: fbUser.emailVerified,
          pathUserId: uid,
          pathProgramId: programId,
          isUpdate: Boolean(existingProgram),
          existing: existingProgram ? baseValidation : null,
          requestTime: nowSentinel,
        });
        if (!check.valid) {
          throw new Error(check.reason ?? 'Invalid PLC program payload');
        }

        if (existingProgram) {
          const updatePayload: Record<string, unknown> = {
            name,
            description,
            plantScene,
            updatedAt: serverTimestamp(),
          };
          if (language === 'ladder') {
            updatePayload.rungs = cleanRungs ?? [];
          } else {
            updatePayload.code = cleanCode;
          }
          try {
            await updateDoc(programRef, updatePayload);
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, programPath);
          }
        } else {
          const createPayload: Record<string, unknown> = {
            id: programId,
            ownerId: uid,
            name,
            language,
            description,
            plantScene,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (language === 'ladder') {
            createPayload.rungs = cleanRungs ?? [];
          } else {
            createPayload.code = cleanCode;
          }
          try {
            await setDoc(programRef, createPayload);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, programPath);
          }
        }

        const saved: SavedProgram = {
          id: programId,
          userId: uid,
          name,
          language,
          description,
          plantScene,
          content: language === 'ladder' ? JSON.stringify(cleanRungs ?? []) : cleanCode,
          updatedAt: nowIso,
        };
        setSavedPrograms((prev) =>
          [saved, ...prev.filter((p) => p.id !== saved.id)].sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          ),
        );
        return saved;
      }

      if (user) {
        if (data.id && savedProgramsRef.current.some((p) => p.id === data.id)) {
          const { program } = await api.updateProgram(data.id, {
            name: data.name,
            description: data.description,
            plantScene: data.plantScene,
            content: data.content,
          });
          setSavedPrograms((prev) =>
            [program, ...prev.filter((p) => p.id !== program.id)].sort((a, b) =>
              b.updatedAt.localeCompare(a.updatedAt),
            ),
          );
          return program;
        }
        const { program } = await api.createProgram({
          name: data.name,
          language: data.language,
          description: data.description,
          plantScene: data.plantScene,
          content: data.content,
        });
        setSavedPrograms((prev) => [program, ...prev]);
        return program;
      }

      // Guest local save
      const now = new Date().toISOString();
      const id = data.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entry: SavedProgram = {
        id,
        name: data.name,
        language: data.language,
        description: data.description,
        plantScene: data.plantScene,
        content: data.content,
        updatedAt: now,
      };
      setSavedPrograms((prev) => {
        const next = [entry, ...prev.filter((p) => p.id !== id)];
        writeGuestPrograms(next);
        return next;
      });
      return entry;
    },
    [ensureFirebaseUserDoc, user],
  );

  const deleteProgram = useCallback(
    async (id: string) => {
      if (authSourceRef.current === 'firebase' && auth.currentUser) {
        const uid = auth.currentUser.uid;
        const programPath = `users/${uid}/programs/${id}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'programs', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, programPath);
        }
        setSavedPrograms((prev) => prev.filter((p) => p.id !== id));
        return;
      }
      if (user) {
        await api.deleteProgram(id);
        setSavedPrograms((prev) => prev.filter((p) => p.id !== id));
        return;
      }
      setSavedPrograms((prev) => {
        const next = prev.filter((p) => p.id !== id);
        writeGuestPrograms(next);
        return next;
      });
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isGuest,
      loading,
      progress,
      savedPrograms,
      login,
      loginWithGoogle,
      register,
      logout,
      enterGuestMode,
      exitGuestMode,
      toggleLessonComplete,
      recordQuizScore,
      markChallengeComplete,
      saveProgram,
      deleteProgram,
    }),
    [
      user,
      isGuest,
      loading,
      progress,
      savedPrograms,
      login,
      loginWithGoogle,
      register,
      logout,
      enterGuestMode,
      exitGuestMode,
      toggleLessonComplete,
      recordQuizScore,
      markChallengeComplete,
      saveProgram,
      deleteProgram,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
