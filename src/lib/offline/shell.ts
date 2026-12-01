const audits = new WeakMap<ServiceWorker, Promise<boolean>>();
const repairs = new WeakMap<ServiceWorker, Promise<boolean>>();

/** Coalesce concurrent audits, without retaining a stale result after completion. */
export function verifyShell(repair = false): Promise<boolean> {
  const worker = navigator.serviceWorker?.controller;
  if (!worker || typeof MessageChannel === 'undefined')
    return Promise.resolve(false);
  const pending = repair ? repairs : audits;
  const existing = pending.get(worker);
  if (existing) return existing;
  const result = requestShell(worker, repair);
  pending.set(worker, result);
  void result.finally(() => pending.delete(worker));
  return result;
}

function requestShell(
  worker: ServiceWorker,
  repair: boolean,
): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    let finished = false;
    const finish = (ready: boolean) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      channel.port1.close();
      resolve(ready);
    };
    const timer = setTimeout(() => finish(false), repair ? 120000 : 10000);
    channel.port1.onmessage = (event) => finish(event.data?.ready === true);
    try {
      worker.postMessage({ type: 'VERIFY_SHELL', repair }, [channel.port2]);
    } catch {
      channel.port2.close();
      finish(false);
    }
  });
}
