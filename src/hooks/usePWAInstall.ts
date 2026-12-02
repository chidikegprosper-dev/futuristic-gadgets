import { useEffect, useState } from 'react';
import { trackAppInstall } from '@/lib/installTracking';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('protech-pwa-installed');
    if (stored === 'true') setIsInstalled(true);

    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    if (standalone) {
      setIsInstalled(true);
      void trackAppInstall('native');
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setIsInstalled(true);
      localStorage.setItem('protech-pwa-installed', 'true');
      setDeferredPrompt(null);
      void trackAppInstall('native');
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      localStorage.setItem('protech-pwa-installed', 'true');
      await trackAppInstall('button');
    }
    setDeferredPrompt(null);
  };

  return { canInstall: Boolean(deferredPrompt) && !isInstalled, isInstalled, promptInstall };
}
