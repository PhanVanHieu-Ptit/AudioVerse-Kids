import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { storageSession } from '@/lib/storage/storageSession';
import {
  downloadError,
  downloadPackage,
  inspectPackage,
} from '@/lib/offline/packages';
import type { ContentPackage } from '@/lib/offline/types';
import { verifyShell } from '@/lib/offline/shell';

export function useContentPackage(pack: ContentPackage) {
  const generation = useStore(storageSession, (state) => state.generation);
  const guest = useStore(storageSession, (state) => state.mode === 'guest');
  const [state, setState] = useState({
    status: 'checking',
    completed: 0,
    bytes: 0,
    error: '',
    previousVersion: false,
  });
  const controller = useRef<AbortController | null>(null);
  const audit = useRef(0);
  useEffect(() => {
    let active = true;
    let checking = false;
    const check = async () => {
      if (controller.current || checking) return;
      checking = true;
      const token = ++audit.current;
      // A background check must not disable the focused download/retry button.
      // Revoke a previous ready claim while auditing; initial checks start busy.
      setState((s) =>
        s.status === 'ready' || s.status === 'shell-missing'
          ? { ...s, status: 'checking' }
          : s,
      );
      try {
        const result = await inspectPackage(pack);
        const shell = result.ready && (await verifyShell());
        if (active && token === audit.current && !controller.current)
          setState({
            ...result,
            status: result.ready
              ? shell
                ? 'ready'
                : 'shell-missing'
              : 'available',
            error: '',
          });
      } catch {
        if (active && token === audit.current)
          setState((s) => ({
            ...s,
            status: 'error',
            error: downloadError(undefined),
          }));
      } finally {
        checking = false;
      }
    };
    void check();
    const visibility = () => {
      if (document.visibilityState === 'visible') void check();
    };
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    window.addEventListener('audioverse:shell-repaired', check);
    navigator.serviceWorker?.addEventListener('controllerchange', check);
    document.addEventListener('visibilitychange', visibility);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void check();
    }, 60000);
    return () => {
      active = false;
      audit.current++;
      controller.current?.abort();
      controller.current = null;
      clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
      window.removeEventListener('audioverse:shell-repaired', check);
      navigator.serviceWorker?.removeEventListener('controllerchange', check);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [pack, generation]);
  const start = () => {
    if (guest || controller.current) return;
    audit.current++;
    const request = new AbortController();
    controller.current = request;
    setState((s) => ({ ...s, status: 'downloading', error: '' }));
    void downloadPackage(pack, request.signal, (p) => {
      if (!request.signal.aborted)
        setState((s) => ({ ...s, completed: p.completed, bytes: p.bytes }));
    })
      .then(async () => {
        request.signal.throwIfAborted();
        const result = await inspectPackage(pack);
        const ready = result.ready && (await verifyShell());
        request.signal.throwIfAborted();
        if (controller.current === request)
          setState((s) => ({
            ...s,
            status: !result.ready
              ? 'available'
              : ready
                ? 'ready'
                : 'shell-missing',
            previousVersion: false,
          }));
      })
      .catch((error: unknown) => {
        if (controller.current === request)
          setState((s) => ({
            ...s,
            status: request.signal.aborted ? 'cancelled' : 'error',
            error: downloadError(error),
          }));
      })
      .finally(() => {
        if (controller.current === request) controller.current = null;
      });
  };
  return {
    ...state,
    status: guest ? 'guest' : state.status,
    total: pack.resources.length,
    totalBytes: pack.bytes,
    start,
    cancel: () => controller.current?.abort(),
  };
}
