import { create } from 'zustand';

interface ToastState {
  message: string | null;
  tone: 'success' | 'error';
  show: (message: string, tone?: 'success' | 'error') => void;
}

let hideTimer: number | undefined;

export const useToast = create<ToastState>((set) => ({
  message: null,
  tone: 'success',
  show: (message, tone = 'success') => {
    window.clearTimeout(hideTimer);
    set({ message, tone });
    hideTimer = window.setTimeout(() => set({ message: null }), 3200);
  },
}));
