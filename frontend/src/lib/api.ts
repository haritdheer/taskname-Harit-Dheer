import axios, { type AxiosError } from 'axios';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  Project,
  ProjectWithTasks,
  CreateProjectRequest,
  UpdateProjectRequest,
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  Comment,
  ActivityEntry,
  ApiError,
} from '@/types';

export const BASE_URL = 'http://localhost:4000';

const client = axios.create({ baseURL: BASE_URL });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function extractApiError(err: unknown): ApiError {
  const axiosErr = err as AxiosError<ApiError>;
  if (axiosErr.response?.data?.error) return axiosErr.response.data;
  return { error: 'An unexpected error occurred.' };
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    return (await fn()).data;
  } catch (err) {
    throw extractApiError(err);
  }
}

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (body: LoginRequest) =>
    request<AuthResponse>(() => client.post('/auth/login', body)),
  register: (body: RegisterRequest) =>
    request<AuthResponse>(() => client.post('/auth/register', body)),
};

// ─── Projects ────────────────────────────────────────────────────────────────
export const projectsApi = {
  list: () =>
    request<{ projects: Project[] }>(() => client.get('/projects')),
  get: (id: string) =>
    request<ProjectWithTasks>(() => client.get(`/projects/${id}`)),
  create: (body: CreateProjectRequest) =>
    request<Project>(() => client.post('/projects', body)),
  update: (id: string, body: UpdateProjectRequest) =>
    request<Project>(() => client.patch(`/projects/${id}`, body)),
  delete: (id: string) =>
    request<void>(() => client.delete(`/projects/${id}`)),
};

// ─── Tasks ───────────────────────────────────────────────────────────────────
export const tasksApi = {
  list: (projectId: string, params?: { status?: string; assignee?: string }) =>
    request<{ tasks: Task[] }>(() =>
      client.get(`/projects/${projectId}/tasks`, { params })
    ),
  create: (projectId: string, body: CreateTaskRequest) =>
    request<Task>(() => client.post(`/projects/${projectId}/tasks`, body)),
  update: (taskId: string, body: UpdateTaskRequest) =>
    request<Task>(() => client.patch(`/tasks/${taskId}`, body)),
  delete: (taskId: string) =>
    request<void>(() => client.delete(`/tasks/${taskId}`)),
};

// ─── Comments ────────────────────────────────────────────────────────────────
export const commentsApi = {
  list: (taskId: string) =>
    request<{ comments: Comment[] }>(() => client.get(`/tasks/${taskId}/comments`)),
  create: (taskId: string, body: string) =>
    request<Comment>(() => client.post(`/tasks/${taskId}/comments`, { body })),
  delete: (commentId: string) =>
    request<void>(() => client.delete(`/comments/${commentId}`)),
};

// ─── Activities ───────────────────────────────────────────────────────────────
export const activitiesApi = {
  list: (taskId: string) =>
    request<{ activities: ActivityEntry[] }>(() => client.get(`/tasks/${taskId}/activity`)),
};
