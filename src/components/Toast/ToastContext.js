import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (context === null) {
    throw new Error('useToast 必須在 ToastProvider 裡面使用');
  }
  return context;
}
