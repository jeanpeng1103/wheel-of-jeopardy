import type { ApiCategory, ApiQuestion } from './game/types';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getCategories: () => request<ApiCategory[]>('/categories'),
  createCategory: (name: string) =>
    request<ApiCategory>('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  updateCategory: (id: number, name: string) =>
    request<ApiCategory>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteCategory: (id: number) => request<void>(`/categories/${id}`, { method: 'DELETE' }),

  getQuestions: (categoryId?: number) =>
    request<ApiQuestion[]>(categoryId ? `/questions?categoryId=${categoryId}` : '/questions'),
  createQuestion: (data: Omit<ApiQuestion, 'id'>) =>
    request<ApiQuestion>('/questions', { method: 'POST', body: JSON.stringify(data) }),
  updateQuestion: (id: number, data: Omit<ApiQuestion, 'id'>) =>
    request<ApiQuestion>(`/questions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteQuestion: (id: number) => request<void>(`/questions/${id}`, { method: 'DELETE' }),

  seed: () => request<{ message: string; categories: number; questions: number }>('/seed', { method: 'POST' }),

  uploadMedia: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE}/media/upload`, { method: 'POST', body: formData });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json();
  },
};

export type QuestionWithCategory = ApiQuestion & { category_name?: string };
