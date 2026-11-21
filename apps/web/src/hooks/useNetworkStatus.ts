'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  isBrowserOnline,
  getPendingSyncCount,
  flushOfflineSyncQueue,
} from '@/lib/offline/offlineSyncEngine';

export interface NetworkStatus {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  syncNow: () => Promise<void>;
}

export function useNetworkStatus(): NetworkStatus {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const refreshCount = useCallback(async () => {
    const count = await getPendingSyncCount();
    setPendingCount(count);
  }, []);

  const syncNow = useCallback(async () => {
    if (!isBrowserOnline()) return;
    setIsSyncing(true);
    try {
      await flushOfflineSyncQueue();
      await refreshCount();
    } finally {
      setIsSyncing(false);
    }
  }, [refreshCount]);

  useEffect(() => {
    // Initial status
    setIsOnline(isBrowserOnline());
    refreshCount();

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
      refreshCount();
    };

    const handleSyncStatus = () => {
      refreshCount();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('edvoura:sync-status-changed', handleSyncStatus);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('edvoura:sync-status-changed', handleSyncStatus);
    };
  }, [refreshCount, syncNow]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    syncNow,
  };
}
