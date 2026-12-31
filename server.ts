import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_COOKIE_NAME = 'ah_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

// Ephemeral fallback for HMAC/keyed helpers when unset; never persisted to disk
const TOKEN_PEPPER = process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
  ? process.env.SESSION_SECRET
  : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const TMP_PATH = path.resolve(DATA_DIR, 'store.json.tmp');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep) || !TMP_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid data storage path configuration.');
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
  createdAt: number;
}

interface StoredPasswordReset {
  email: string;
  codeHash: string;
  expiresAt: number;
}

export interface UserProgressData {
  completedLessonIds: string[];
  quizBestScores: Record<string, number>;
  completedChallengeIds: string[];
}

export interface SavedPlcProgram {
  id: string;
  userId: string;
  name: string;
  language: 'ladder' | 'st';
  description: string;
  plantScene: string;
  content: string;
  updatedAt: string;
}

interface StoreSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  passwordResets: StoredPasswordReset[];
  progress: Record<string, UserProgressData>;
  programs: SavedPlcProgram[];
}

const DEFAULT_PROGRESS: UserProgressData = {
  completedLessonIds: [],
  quizBestScores: {},
  completedChallengeIds: [],
};

function emptyStore(): StoreSchema {
  return {
    users: [],
    sessions: [],
    passwordResets: [],
    progress: {},
    programs: [],
  };
}

function loadStore(): StoreSchema {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      programs: Array.isArray(parsed.programs) ? parsed.programs : [],
    };
  } catch {
    return emptyStore();
  }
}

let store: StoreSchema = loadStore();

function persistStore(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
  store.passwordResets = store.passwordResets.filter((r) => r.expiresAt > now);
  const serialized = JSON.stringify(store, null, 2);
  fs.writeFileSync(TMP_PATH, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(TMP_PATH, STORE_PATH);
}

function hashToken(raw: string): string {
  return crypto.createHmac('sha256', TOKEN_PEPPER).update(raw).digest('hex');
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64, { N: 16384, r: 8, p: 1 });
  return { salt: actualSalt, hash: derived.toString('hex') };
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function setSessionCookie(res: Response, token: string, maxAgeSeconds: number): void {
  const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`;
  res.setHeader('Set-Cookie', cookie);
}

function clearSessionCookie(res: Response): void {
  const cookie = `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
  res.setHeader('Set-Cookie', cookie);
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getUserProgress(userId: string): UserProgressData {
  const existing = store.progress[userId];
  if (!existing) {
    return {
      completedLessonIds: [...DEFAULT_PROGRESS.completedLessonIds],
      quizBestScores: {},
      completedChallengeIds: [...DEFAULT_PROGRESS.completedChallengeIds],
    };
  }
  return {
    completedLessonIds: [...existing.completedLessonIds],
    quizBestScores: { ...existing.quizBestScores },
    completedChallengeIds: [...existing.completedChallengeIds],
  };
}

// Lightweight in-memory rate limiter for auth endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function authRateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({ error: 'Too many attempts. Please wait a moment and try again.' });
      return;
    }
    existing.count += 1;
    next();
  };
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authTokenHash?: string;
}

function resolveSession(req: Request): { user: StoredUser; tokenHash: string } | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const session = store.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return { user, tokenHash };
}

function requireCsrfGuard(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }
  const xrw = req.headers['x-requested-with'];
  if (xrw !== 'XMLHttpRequest') {
    res.status(403).json({ error: 'Missing required request header.' });
    return;
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const forwardedHost = (req.headers['x-forwarded-host']?.toString().split(',')[0] ?? '').trim().toLowerCase();
      const host = (req.headers.host ?? '').trim().toLowerCase();
      if (originHost !== forwardedHost && originHost !== host) {
        res.status(403).json({ error: 'Cross-origin request rejected.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const resolved = resolveSession(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = resolved.user;
  req.authTokenHash = resolved.tokenHash;
  next();
}

function createSession(res: Response, userId: string): void {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  store.sessions.push({
    tokenHash,
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  persistStore();
  setSessionCookie(res, rawToken, Math.floor(SESSION_TTL_MS / 1000));
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Basic protective headers (never set X-Frame-Options so iframe preview works)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', requireCsrfGuard);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Auth routes
  app.get('/api/auth/me', (req, res) => {
    const resolved = resolveSession(req);
    if (!resolved) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(resolved.user) });
  });

  app.post('/api/auth/register', authRateLimit(20, 15 * 60 * 1000), (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2 to 80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    const existing = store.users.find((u) => u.email === email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    store.progress[newUser.id] = {
      completedLessonIds: [],
      quizBestScores: {},
      completedChallengeIds: [],
    };
    createSession(res, newUser.id);
    res.status(201).json({ user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', authRateLimit(30, 15 * 60 * 1000), (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || password.length === 0 || password.length > 128) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    createSession(res, user.id);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const resolved = resolveSession(req);
    if (resolved) {
      store.sessions = store.sessions.filter((s) => s.tokenHash !== resolved.tokenHash);
      persistStore();
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', authRateLimit(10, 15 * 60 * 1000), (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = store.users.find((u) => u.email === email);
    if (user) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      store.passwordResets = store.passwordResets.filter((r) => r.email !== email);
      store.passwordResets.push({
        email,
        codeHash: hashToken(code),
        expiresAt: Date.now() + RESET_TTL_MS,
      });
      persistStore();
      // Never leak reset codes in HTTP responses; SMTP integration is required for email delivery.
      console.info(`[AUTOMATION HUB] Password reset requested for ${email}. Configure SMTP delivery to send codes externally.`);
    }

    res.json({
      ok: true,
      smtpConfigured: false,
      message:
        'If an account matches that email, a time-limited reset request has been created. Outbound email delivery requires configuring an SMTP provider on the server.',
    });
  });

  app.post('/api/auth/reset-password', authRateLimit(15, 15 * 60 * 1000), (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!isValidEmail(email) || code.length < 6 || code.length > 32) {
      res.status(400).json({ error: 'Please enter a valid email and verification code.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const now = Date.now();
    const record = store.passwordResets.find((r) => r.email === email && r.expiresAt > now);
    if (!record) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }
    const providedHash = Buffer.from(hashToken(code), 'hex');
    const expectedHash = Buffer.from(record.codeHash, 'hex');
    if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }

    const user = store.users.find((u) => u.email === email);
    if (!user) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    store.passwordResets = store.passwordResets.filter((r) => r.email !== email);
    // Invalidate all existing sessions after password change
    store.sessions = store.sessions.filter((s) => s.userId !== user.id);
    persistStore();

    res.json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  });

  // Learning progress routes
  app.get('/api/progress', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    res.json({ progress: getUserProgress(userId) });
  });

  app.put('/api/progress', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const body = req.body as Record<string, unknown> | undefined;
    const rawLessons = Array.isArray(body?.completedLessonIds) ? body.completedLessonIds : [];
    const rawChallenges = Array.isArray(body?.completedChallengeIds) ? body.completedChallengeIds : [];
    const rawScores = body?.quizBestScores && typeof body.quizBestScores === 'object' && !Array.isArray(body.quizBestScores)
      ? (body.quizBestScores as Record<string, unknown>)
      : {};

    const completedLessonIds = Array.from(
      new Set(rawLessons.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100)),
    ).slice(0, 500);

    const completedChallengeIds = Array.from(
      new Set(rawChallenges.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100)),
    ).slice(0, 200);

    const quizBestScores: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawScores).slice(0, 100)) {
      if (k.length > 0 && k.length <= 100 && typeof v === 'number' && Number.isFinite(v)) {
        quizBestScores[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    }

    const updated: UserProgressData = { completedLessonIds, quizBestScores, completedChallengeIds };
    store.progress[userId] = updated;
    persistStore();
    res.json({ progress: updated });
  });

  // Saved PLC program routes
  const ALLOWED_SCENES = new Set(['motor', 'conveyor', 'traffic', 'tank', 'bottle', 'sorter', 'sequence']);

  app.get('/api/programs', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const programs = store.programs
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ programs });
  });

  app.post('/api/programs', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const language = body?.language === 'ladder' || body?.language === 'st' ? body.language : null;
    const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 300) : '';
    const plantScene = typeof body?.plantScene === 'string' && ALLOWED_SCENES.has(body.plantScene) ? body.plantScene : 'motor';
    const content = typeof body?.content === 'string' ? body.content : '';

    if (name.length < 1 || name.length > 80) {
      res.status(400).json({ error: 'Program name must be between 1 and 80 characters.' });
      return;
    }
    if (!language) {
      res.status(400).json({ error: 'Program language must be ladder or st.' });
      return;
    }
    if (content.length > 100_000) {
      res.status(400).json({ error: 'Program content exceeds maximum allowed size.' });
      return;
    }

    const userCount = store.programs.filter((p) => p.userId === userId).length;
    if (userCount >= 100) {
      res.status(400).json({ error: 'Maximum of 100 saved programs reached. Please delete an older program first.' });
      return;
    }

    const created: SavedPlcProgram = {
      id: crypto.randomUUID(),
      userId,
      name,
      language,
      description,
      plantScene,
      content,
      updatedAt: new Date().toISOString(),
    };
    store.programs.push(created);
    persistStore();
    res.status(201).json({ program: created });
  });

  app.put('/api/programs/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const id = req.params.id;
    const existing = store.programs.find((p) => p.id === id && p.userId === userId);
    if (!existing) {
      res.status(404).json({ error: 'Saved program not found.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (typeof body?.name === 'string') {
      const trimmed = body.name.trim();
      if (trimmed.length < 1 || trimmed.length > 80) {
        res.status(400).json({ error: 'Program name must be between 1 and 80 characters.' });
        return;
      }
      existing.name = trimmed;
    }
    if (typeof body?.description === 'string') {
      existing.description = body.description.trim().slice(0, 300);
    }
    if (typeof body?.plantScene === 'string' && ALLOWED_SCENES.has(body.plantScene)) {
      existing.plantScene = body.plantScene;
    }
    if (typeof body?.content === 'string') {
      if (body.content.length > 100_000) {
        res.status(400).json({ error: 'Program content exceeds maximum allowed size.' });
        return;
      }
      existing.content = body.content;
    }
    existing.updatedAt = new Date().toISOString();
    persistStore();
    res.json({ program: existing });
  });

  app.delete('/api/programs/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const id = req.params.id;
    const idx = store.programs.findIndex((p) => p.id === id && p.userId === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Saved program not found.' });
      return;
    }
    store.programs.splice(idx, 1);
    persistStore();
    res.json({ ok: true });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Frontend serving: Vite middleware in dev, dist/ static files in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[AUTOMATION HUB] Server error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`[AUTOMATION HUB] Server running at http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[AUTOMATION HUB] Failed to start server:', err);
  process.exit(1);
});
