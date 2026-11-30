import { createStore } from 'zustand/vanilla';

export interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const installState = createStore(() => ({
  event: null as InstallEvent | null,
  installed: false,
}));

/** Capture the one-shot browser event before the user navigates to Settings. */
export function captureInstallPrompt() {
  installState.setState({
    installed:
      window.matchMedia?.('(display-mode: standalone)').matches ?? false,
  });
  const available = (event: Event) => {
    event.preventDefault();
    installState.setState({ event: event as InstallEvent });
  };
  const installed = () =>
    installState.setState({ installed: true, event: null });
  window.addEventListener('beforeinstallprompt', available);
  window.addEventListener('appinstalled', installed);
  return () => {
    window.removeEventListener('beforeinstallprompt', available);
    window.removeEventListener('appinstalled', installed);
  };
}
