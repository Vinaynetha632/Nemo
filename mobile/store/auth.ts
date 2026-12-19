import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

type User = { id: string; email: string; name: string };
type Profile = any;

type AuthState = {
  token: string | null;
  user: User | null;
  profile: Profile | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  refresh: () => Promise<void>;
  setProfile: (profile: Profile) => void;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  profile: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const token = await AsyncStorage.getItem('nemo_token');
      if (!token) {
        set({ hydrated: true });
        return;
      }
      set({ token });
      const { user, profile } = await api.me();
      set({ user, profile, hydrated: true });
    } catch {
      await AsyncStorage.removeItem('nemo_token');
      set({ token: null, user: null, profile: null, hydrated: true });
    }
  },

  signup: async (email, password, name) => {
    const { token, user } = await api.signup({
      email: email.trim().toLowerCase(),
      password,
      name: name.trim(),
    });
    await AsyncStorage.setItem('nemo_token', token);
    set({ token, user, profile: { onboardingComplete: false, onboardingStep: 0 } });
  },

  login: async (email, password) => {
    const normalized = email.trim().toLowerCase();
    const { token, user } = await api.login({
      email: normalized,
      password,
    });
    await AsyncStorage.setItem('nemo_token', token);
    set({ token, user, profile: null });
    await get().refresh();
  },

  refresh: async () => {
    const { user, profile } = await api.me();
    set({ user, profile });
  },

  setProfile: (profile) => set({ profile }),

  logout: async () => {
    await AsyncStorage.removeItem('nemo_token');
    set({ token: null, user: null, profile: null });
  },
}));
