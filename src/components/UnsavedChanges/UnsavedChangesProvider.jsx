import { useState, useMemo } from 'react';

import { UnsavedChangesContext } from './UnsavedChangesContext';

const UnsavedChangesProvider = ({ children }) => {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const cachedValue = useMemo(() => ({ hasUnsavedChanges, setHasUnsavedChanges }), [hasUnsavedChanges]);

  return <UnsavedChangesContext value={cachedValue}>{children}</UnsavedChangesContext>;
};

export default UnsavedChangesProvider;
