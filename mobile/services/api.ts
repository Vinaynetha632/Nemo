import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Web (co-hosted on API): same-origin ''. Android emu: 10.0.2.2. Else localhost.
// Override anytime with EXPO_PUBLIC_API_URL.
const defaultHost =
  Platform.OS === 'web'
    ? ''
    : Platform.OS === 'android'
      ? 'http://10.0.2.2:4000'
      : 'http://localhost:4000';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || defaultHost;

type Options = RequestInit & { token?: string | null };

async function request<T>(path: string, options: Options = {}): Promise<T> {
  // Explicit `token: null` skips Authorization (login/signup). `undefined` loads stored JWT.
  const token =
    options.token !== undefined ? options.token : await AsyncStorage.getItem('nemo_token');
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Cannot reach API at ${API_URL}. Is the backend running?`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  signup: (body: { email: string; password: string; name: string }) =>
    request<{ token: string; user: any }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(body),
      token: null,
    }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      token: null,
    }),
  me: () => request<{ user: any; profile: any }>('/api/auth/me'),
  updateMe: (body: { name?: string }) =>
    request('/api/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),
  getProfile: () => request<{ profile: any }>('/api/profile'),
  saveProfile: (body: any) =>
    request<{ profile: any }>('/api/profile', { method: 'PUT', body: JSON.stringify(body) }),
  dashboard: () => request<any>('/api/finance/dashboard'),
  addIncome: (body: any) =>
    request('/api/finance/incomes', { method: 'POST', body: JSON.stringify(body) }),
  deleteIncome: (id: string) => request(`/api/finance/incomes/${id}`, { method: 'DELETE' }),
  addExpense: (body: any) =>
    request('/api/finance/expenses', { method: 'POST', body: JSON.stringify(body) }),
  deleteExpense: (id: string) => request(`/api/finance/expenses/${id}`, { method: 'DELETE' }),
  addBudget: (body: any) =>
    request('/api/finance/budgets', { method: 'POST', body: JSON.stringify(body) }),
  addGoal: (body: any) =>
    request('/api/finance/goals', { method: 'POST', body: JSON.stringify(body) }),
  updateGoal: (id: string, body: any) =>
    request(`/api/finance/goals/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  uploadStatement: async (uri: string, name: string) => {
    const token = await AsyncStorage.getItem('nemo_token');
    const form = new FormData();
    form.append('statement', {
      uri,
      name,
      type: 'application/pdf',
    } as any);
    const res = await fetch(`${API_URL}/api/statements/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  },
  conversations: () => request<{ conversations: any[] }>('/api/chat/conversations'),
  createConversation: (title?: string) =>
    request<{ id: string; title: string }>('/api/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  getConversation: (id: string) =>
    request<{ conversation: any; messages: any[] }>(`/api/chat/conversations/${id}`),
  deleteConversation: (id: string) =>
    request(`/api/chat/conversations/${id}`, { method: 'DELETE' }),
  sendMessage: (id: string, content: string) =>
    request<{ userMessage: any; assistantMessage: any }>(`/api/chat/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  getNotificationPrefs: () => request<{ preferences: any }>('/api/settings/notifications'),
  saveNotificationPrefs: (body: any) =>
    request('/api/settings/notifications', { method: 'PUT', body: JSON.stringify(body) }),
  reminders: () => request<{ reminders: any[] }>('/api/settings/reminders'),
};
