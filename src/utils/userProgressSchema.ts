import type { PlantSceneId, UserProgress } from './api';
import type { LadderRung } from '../plc/types';

export const ALLOWED_QUIZ_KEYS = [
  'quiz-automation-fundamentals',
  'quiz-plc-fundamentals',
  'quiz-ladder-logic',
  'quiz-structured-text',
  'quiz-hmi',
  'quiz-scada',
  'quiz-industrial-comm',
  'quiz-vfd-motor-control',
] as const;

export const ALLOWED_PLANT_SCENES: readonly PlantSceneId[] = [
  'motor',
  'conveyor',
  'traffic',
  'tank',
  'bottle',
  'sorter',
  'sequence',
] as const;

export const MAX_UID_LENGTH = 128;
export const MAX_DISPLAY_NAME_LENGTH = 80;
export const MAX_LEARNER_TITLE_LENGTH = 60;
export const MAX_COMPLETED_LESSONS = 80;
export const MAX_COMPLETED_CHALLENGES = 20;
export const MAX_SLUG_ID_LENGTH = 60;

export const MAX_PROGRAM_NAME_LENGTH = 100;
export const MAX_PROGRAM_DESC_LENGTH = 240;
export const MAX_ST_CODE_LENGTH = 32768;
export const MAX_LADDER_RUNGS = 40;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const VALID_SLUG_ID_REGEX = /^[a-z0-9_-]+$/;

export const REQUIRED_USER_PROGRESS_KEYS = [
  'uid',
  'displayName',
  'completedLessonIds',
  'completedChallengeIds',
  'quizBestScores',
  'createdAt',
  'updatedAt',
] as const;

export const ALLOWED_USER_PROGRESS_KEYS = [
  ...REQUIRED_USER_PROGRESS_KEYS,
  'learnerTitle',
] as const;

export const REQUIRED_PROGRAM_KEYS = [
  'id',
  'ownerId',
  'name',
  'language',
  'description',
  'plantScene',
  'createdAt',
  'updatedAt',
] as const;

export const ALLOWED_PROGRAM_KEYS = [
  ...REQUIRED_PROGRAM_KEYS,
  'code',
  'rungs',
] as const;

export interface ValidationContext {
  authUid: string | null;
  emailVerified: boolean;
  pathUserId: string;
  pathProgramId?: string;
  isUpdate?: boolean;
  existing?: Record<string, unknown> | null;
  requestTime?: unknown;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= MAX_UID_LENGTH && VALID_ID_REGEX.test(id);
}

export function isValidSlugId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= MAX_SLUG_ID_LENGTH &&
    VALID_SLUG_ID_REGEX.test(id)
  );
}

export function validateUserProgressWrite(data: unknown, ctx: ValidationContext): ValidationResult {
  if (!ctx.authUid) return { valid: false, reason: 'PERMISSION_DENIED: unauthenticated' };
  if (!ctx.emailVerified) return { valid: false, reason: 'PERMISSION_DENIED: email_not_verified' };
  if (!isValidId(ctx.pathUserId)) return { valid: false, reason: 'PERMISSION_DENIED: invalid_path_id' };
  if (ctx.authUid !== ctx.pathUserId) return { valid: false, reason: 'PERMISSION_DENIED: cross_user_access' };
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, reason: 'PERMISSION_DENIED: payload_not_object' };
  }

  const record = data as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!(ALLOWED_USER_PROGRESS_KEYS as readonly string[]).includes(key)) {
      return { valid: false, reason: `PERMISSION_DENIED: unexpected_field_${key}` };
    }
  }
  for (const reqKey of REQUIRED_USER_PROGRESS_KEYS) {
    if (!(reqKey in record)) {
      return { valid: false, reason: `PERMISSION_DENIED: missing_field_${reqKey}` };
    }
  }

  if (!isValidId(record.uid) || record.uid !== ctx.authUid) {
    return { valid: false, reason: 'PERMISSION_DENIED: uid_mismatch' };
  }
  if (
    typeof record.displayName !== 'string' ||
    record.displayName.length < 1 ||
    record.displayName.length > MAX_DISPLAY_NAME_LENGTH
  ) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_display_name' };
  }
  if ('learnerTitle' in record && record.learnerTitle !== undefined) {
    if (typeof record.learnerTitle !== 'string' || record.learnerTitle.length > MAX_LEARNER_TITLE_LENGTH) {
      return { valid: false, reason: 'PERMISSION_DENIED: invalid_learner_title' };
    }
  }

  if (!Array.isArray(record.completedLessonIds) || record.completedLessonIds.length > MAX_COMPLETED_LESSONS) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_completed_lessons' };
  }
  for (const item of record.completedLessonIds) {
    if (!isValidSlugId(item)) return { valid: false, reason: 'PERMISSION_DENIED: invalid_lesson_id' };
  }

  if (
    !Array.isArray(record.completedChallengeIds) ||
    record.completedChallengeIds.length > MAX_COMPLETED_CHALLENGES
  ) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_completed_challenges' };
  }
  for (const item of record.completedChallengeIds) {
    if (!isValidSlugId(item)) return { valid: false, reason: 'PERMISSION_DENIED: invalid_challenge_id' };
  }

  if (!record.quizBestScores || typeof record.quizBestScores !== 'object' || Array.isArray(record.quizBestScores)) {
    return { valid: false, reason: 'PERMISSION_DENIED: quiz_scores_not_map' };
  }
  for (const [quizKey, score] of Object.entries(record.quizBestScores as Record<string, unknown>)) {
    if (!(ALLOWED_QUIZ_KEYS as readonly string[]).includes(quizKey)) {
      return { valid: false, reason: `PERMISSION_DENIED: invalid_quiz_key_${quizKey}` };
    }
    if (typeof score !== 'number' || Number.isNaN(score) || score < 0 || score > 100) {
      return { valid: false, reason: `PERMISSION_DENIED: invalid_quiz_score_${quizKey}` };
    }
  }

  if (ctx.requestTime !== undefined) {
    if (record.updatedAt !== ctx.requestTime) {
      return { valid: false, reason: 'PERMISSION_DENIED: updatedAt_must_match_server_time' };
    }
    if (!ctx.isUpdate && record.createdAt !== ctx.requestTime) {
      return { valid: false, reason: 'PERMISSION_DENIED: createdAt_must_match_server_time' };
    }
  }

  if (ctx.isUpdate && ctx.existing) {
    if (record.uid !== ctx.existing.uid) return { valid: false, reason: 'PERMISSION_DENIED: uid_immutable' };
    if (record.createdAt !== ctx.existing.createdAt) {
      return { valid: false, reason: 'PERMISSION_DENIED: createdAt_immutable' };
    }
  }

  return { valid: true };
}

export function validatePlcProgramWrite(data: unknown, ctx: ValidationContext): ValidationResult {
  if (!ctx.authUid) return { valid: false, reason: 'PERMISSION_DENIED: unauthenticated' };
  if (!ctx.emailVerified) return { valid: false, reason: 'PERMISSION_DENIED: email_not_verified' };
  if (!isValidId(ctx.pathUserId) || !isValidId(ctx.pathProgramId)) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_path_id' };
  }
  if (ctx.authUid !== ctx.pathUserId) return { valid: false, reason: 'PERMISSION_DENIED: cross_user_access' };
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, reason: 'PERMISSION_DENIED: payload_not_object' };
  }

  const record = data as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!(ALLOWED_PROGRAM_KEYS as readonly string[]).includes(key)) {
      return { valid: false, reason: `PERMISSION_DENIED: unexpected_field_${key}` };
    }
  }
  for (const reqKey of REQUIRED_PROGRAM_KEYS) {
    if (!(reqKey in record)) {
      return { valid: false, reason: `PERMISSION_DENIED: missing_field_${reqKey}` };
    }
  }
  if (record.id !== ctx.pathProgramId) return { valid: false, reason: 'PERMISSION_DENIED: id_mismatch' };
  if (record.ownerId !== ctx.authUid) return { valid: false, reason: 'PERMISSION_DENIED: owner_mismatch' };
  if (typeof record.name !== 'string' || record.name.length < 1 || record.name.length > MAX_PROGRAM_NAME_LENGTH) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_name' };
  }
  if (typeof record.description !== 'string' || record.description.length > MAX_PROGRAM_DESC_LENGTH) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_description' };
  }
  if (record.language !== 'ladder' && record.language !== 'st') {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_language' };
  }
  if (!ALLOWED_PLANT_SCENES.includes(record.plantScene as PlantSceneId)) {
    return { valid: false, reason: 'PERMISSION_DENIED: invalid_plant_scene' };
  }
  if (record.language === 'st') {
    if (typeof record.code !== 'string' || record.code.length > MAX_ST_CODE_LENGTH) {
      return { valid: false, reason: 'PERMISSION_DENIED: invalid_st_code' };
    }
  } else {
    if (!Array.isArray(record.rungs) || record.rungs.length > MAX_LADDER_RUNGS) {
      return { valid: false, reason: 'PERMISSION_DENIED: invalid_ladder_rungs' };
    }
  }
  if (ctx.requestTime !== undefined) {
    if (record.updatedAt !== ctx.requestTime) {
      return { valid: false, reason: 'PERMISSION_DENIED: updatedAt_must_match_server_time' };
    }
    if (!ctx.isUpdate && record.createdAt !== ctx.requestTime) {
      return { valid: false, reason: 'PERMISSION_DENIED: createdAt_must_match_server_time' };
    }
  }
  if (ctx.isUpdate && ctx.existing) {
    if (
      record.id !== ctx.existing.id ||
      record.ownerId !== ctx.existing.ownerId ||
      record.language !== ctx.existing.language ||
      record.createdAt !== ctx.existing.createdAt
    ) {
      return { valid: false, reason: 'PERMISSION_DENIED: immutable_field_changed' };
    }
  }
  return { valid: true };
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'Automation Learner';
}

export function sanitizeProgress(input: Partial<UserProgress>): UserProgress {
  const seenLessons = new Set<string>();
  const completedLessonIds: string[] = [];
  if (Array.isArray(input.completedLessonIds)) {
    for (const id of input.completedLessonIds) {
      if (completedLessonIds.length >= MAX_COMPLETED_LESSONS) break;
      if (!isValidSlugId(id) || seenLessons.has(id)) continue;
      seenLessons.add(id);
      completedLessonIds.push(id);
    }
  }

  const seenChallenges = new Set<string>();
  const completedChallengeIds: string[] = [];
  if (Array.isArray(input.completedChallengeIds)) {
    for (const id of input.completedChallengeIds) {
      if (completedChallengeIds.length >= MAX_COMPLETED_CHALLENGES) break;
      if (!isValidSlugId(id) || seenChallenges.has(id)) continue;
      seenChallenges.add(id);
      completedChallengeIds.push(id);
    }
  }

  const quizBestScores: Record<string, number> = {};
  if (input.quizBestScores && typeof input.quizBestScores === 'object') {
    for (const key of ALLOWED_QUIZ_KEYS) {
      const val = input.quizBestScores[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        quizBestScores[key] = Math.min(100, Math.max(0, Math.round(val)));
      }
    }
  }

  return { completedLessonIds, completedChallengeIds, quizBestScores };
}

export function mergeUserProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const cleanLocal = sanitizeProgress(local);
  const cleanRemote = sanitizeProgress(remote);

  const completedLessonIds = Array.from(
    new Set([...cleanRemote.completedLessonIds, ...cleanLocal.completedLessonIds]),
  ).slice(0, MAX_COMPLETED_LESSONS);

  const completedChallengeIds = Array.from(
    new Set([...cleanRemote.completedChallengeIds, ...cleanLocal.completedChallengeIds]),
  ).slice(0, MAX_COMPLETED_CHALLENGES);

  const quizBestScores: Record<string, number> = {};
  for (const key of ALLOWED_QUIZ_KEYS) {
    const a = cleanRemote.quizBestScores[key];
    const b = cleanLocal.quizBestScores[key];
    if (a !== undefined || b !== undefined) {
      quizBestScores[key] = Math.max(a ?? 0, b ?? 0);
    }
  }

  return { completedLessonIds, completedChallengeIds, quizBestScores };
}

export function sanitizePlantScene(scene: string): PlantSceneId {
  return ALLOWED_PLANT_SCENES.includes(scene as PlantSceneId) ? (scene as PlantSceneId) : 'motor';
}

export function sanitizeRungs(raw: unknown): LadderRung[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_LADDER_RUNGS) as LadderRung[];
}
