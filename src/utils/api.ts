export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  photoURL?: string | null;
  provider?: 'google' | 'email';
}

export interface UserProgress {
  completedLessonIds: string[];
  quizBestScores: Record<string, number>;
  completedChallengeIds: string[];
}

export type PlantSceneId =
  | 'motor'
  | 'conveyor'
  | 'traffic'
  | 'tank'
  | 'bottle'
  | 'sorter'
  | 'sequence';

export interface SavedProgram {
  id: string;
  userId?: string;
  name: string;
  language: 'ladder' | 'st';
  description: string;
  plantScene: PlantSceneId;
  content: string;
  updatedAt: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return payload as T;
}

export const api = {
  getMe: () => request<{ user: AuthUser | null }>('/api/auth/me'),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),
  forgotPassword: (email: string) =>
    request<{ ok: boolean; smtpConfigured: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (email: string, code: string, newPassword: string) =>
    request<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    }),
  getProgress: () => request<{ progress: UserProgress }>('/api/progress'),
  saveProgress: (progress: UserProgress) =>
    request<{ progress: UserProgress }>('/api/progress', {
      method: 'PUT',
      body: JSON.stringify(progress),
    }),
  listPrograms: () => request<{ programs: SavedProgram[] }>('/api/programs'),
  createProgram: (data: {
    name: string;
    language: 'ladder' | 'st';
    description: string;
    plantScene: PlantSceneId;
    content: string;
  }) =>
    request<{ program: SavedProgram }>('/api/programs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProgram: (
    id: string,
    data: {
      name?: string;
      description?: string;
      plantScene?: PlantSceneId;
      content?: string;
    },
  ) =>
    request<{ program: SavedProgram }>(`/api/programs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteProgram: (id: string) =>
    request<{ ok: boolean }>(`/api/programs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
