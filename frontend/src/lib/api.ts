import type { User } from 'firebase/auth';

import type { Board, Card, CardPosition, CreateCardInput } from '../types';

const readEnv = (name: string): string => {
  const value = (import.meta.env as Record<string, string | undefined>)[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const API_BASE_URL = readEnv('VITE_API_BASE_URL');

type RequestOptions = {
  method?: 'GET' | 'POST' | 'DELETE' | 'PATCH';
  body?: unknown;
  user: User;
};

const apiRequest = async <T>(path: string, options: RequestOptions): Promise<T> => {
  const idToken = await options.user.getIdToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorData?.error ?? 'Request failed.');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';

  if (!contentType.includes('application/json')) {
    return undefined as T;
  }

  return (await response.json()) as T;
};

export const createBoard = async (user: User, input: { title: string; description?: string }) =>
  apiRequest<{ board: Board }>('/boards', {
    method: 'POST',
    user,
    body: input
  });

export const fetchBoards = async (user: User) => apiRequest<{ boards: Board[] }>('/boards', { user });

export const fetchBoard = async (user: User, boardId: string) =>
  apiRequest<{ board: Board }>(`/boards/${boardId}`, { user });

export const fetchCards = async (user: User, boardId: string) =>
  apiRequest<{ cards: Card[] }>(`/boards/${boardId}/cards`, { user });

export const createCard = async (
  user: User,
  boardId: string,
  input: CreateCardInput
) =>
  apiRequest<{ card: Card }>(`/boards/${boardId}/cards`, {
    method: 'POST',
    user,
    body: input
  });

export const requestUploadUrl = async (user: User, boardId: string, mimeType: string) =>
  apiRequest<{ key: string; uploadUrl: string; expiresIn: number }>('/presign-upload', {
    method: 'POST',
    user,
    body: { boardId, mimeType }
  });

export const deleteCard = async (user: User, boardId: string, cardId: string) =>
  apiRequest<void>(`/boards/${boardId}/cards/${cardId}`, {
    method: 'DELETE',
    user
  });

export const updateCardPosition = async (
  user: User,
  boardId: string,
  cardId: string,
  position: CardPosition
) =>
  apiRequest<{ card: Card }>(`/boards/${boardId}/cards/${cardId}/position`, {
    method: 'PATCH',
    user,
    body: { position }
  });
