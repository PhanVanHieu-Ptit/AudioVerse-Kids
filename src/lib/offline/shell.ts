/** Check the controlling worker's entire required precache, with a bounded wait. */
export function verifyShell(repair = false): Promise<boolean> {
  const worker = navigator.serviceWorker?.controller;
  if (!worker || typeof MessageChannel === 'undefined')
    return Promise.resolve(false);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (ready: boolean) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(ready);
    };
    const timer = setTimeout(() => finish(false), repair ? 120000 : 10000);
    channel.port1.onmessage = (event) => finish(event.data?.ready === true);
    worker.postMessage({ type: 'VERIFY_SHELL', repair }, [channel.port2]);
  });
}
