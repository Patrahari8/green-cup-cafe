import { useCallback, useEffect, useState } from 'react';
import { loadFullMenu, publishMenu, type FullMenu } from '@/services/menuService';

/** Loads the authoritative menu collections; `commit` saves, then republishes the customer menu. */
export function useAdminMenu() {
  const [menu, setMenu] = useState<FullMenu | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const next = await loadFullMenu();
      setMenu(next);
      setError(null);
      return next;
    } catch (failure) {
      setError((failure as Error).message);
      return null;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const commit = useCallback(
    async (write: () => Promise<void>) => {
      await write();
      const next = await reload();
      if (next) await publishMenu(next);
    },
    [reload],
  );

  return { menu, error, reload, commit };
}
