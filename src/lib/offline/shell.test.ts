import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyShell } from './shell';

afterEach(() => vi.unstubAllGlobals());

describe('shell verification scheduling', () => {
  it('shares an in-flight audit and checks again after completion', async () => {
    const ports: {
      onmessage: ((event: { data: { ready: boolean } }) => void) | null;
      close: ReturnType<typeof vi.fn>;
    }[] = [];
    vi.stubGlobal(
      'MessageChannel',
      class {
        port1 = { onmessage: null, close: vi.fn() };
        port2 = { close: vi.fn() };
        constructor() {
          ports.push(this.port1);
        }
      },
    );
    const worker = { postMessage: vi.fn() };
    vi.stubGlobal('navigator', { serviceWorker: { controller: worker } });
    const first = verifyShell();
    expect(verifyShell()).toBe(first);
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    ports[0]!.onmessage!({ data: { ready: true } });
    expect(await first).toBe(true);
    expect(ports[0]!.close).toHaveBeenCalledOnce();
    const next = verifyShell();
    expect(worker.postMessage).toHaveBeenCalledTimes(2);
    ports[1]!.onmessage!({ data: { ready: false } });
    expect(await next).toBe(false);
  });

  it('resolves false and closes message ports when posting fails', async () => {
    const close = vi.fn();
    vi.stubGlobal(
      'MessageChannel',
      class {
        port1 = { onmessage: null, close };
        port2 = { close };
      },
    );
    vi.stubGlobal('navigator', {
      serviceWorker: {
        controller: {
          postMessage: () => {
            throw new Error('Detached worker');
          },
        },
      },
    });
    expect(await verifyShell()).toBe(false);
    expect(close).toHaveBeenCalledTimes(2);
  });
});
