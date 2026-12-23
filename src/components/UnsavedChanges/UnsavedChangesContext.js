import { createContext, useContext } from 'react';

export const UnsavedChangesContext = createContext(null);

export function useUnsavedChanges() {
  const context = useContext(UnsavedChangesContext);
  if (context === null) {
    throw new Error('useUnsavedChanges 必須在 UnsavedChangesProvider 裡面使用');
  }
  return context;
}
