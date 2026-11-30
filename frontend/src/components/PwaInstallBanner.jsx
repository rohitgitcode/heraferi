import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import './PwaInstallBanner.css';

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isIos = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    return isIos && !isStandalone && !sessionStorage.getItem('herapheri_pwa_dismissed');
  });

  useEffect(() => {
    // Listen for beforeinstallprompt event on Android/Chrome
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!sessionStorage.getItem('herapheri_pwa_dismissed')) {
        setIsVisible(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsVisible(false);
      }
      setDeferredPrompt(null);
    } else {
      // iOS instruction fallback
      alert('To install HeraPheri Club on your iPhone:\n1. Tap the Share button in Safari.\n2. Tap "Add to Home Screen".');
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem('herapheri_pwa_dismissed', 'true');
  };

  if (!isVisible) return null;

  return (
    <aside className="pwa-banner" role="banner" aria-label="Install App Prompt">
      <div className="pwa-banner-content">
        <div className="pwa-banner-icon">
          <Download size={18} color="var(--accent-brass)" />
        </div>
        <div className="pwa-banner-text">
          <strong className="pwa-banner-title">Install HeraPheri Club</strong>
          <span className="pwa-banner-subtitle">Add to your home screen for full-screen table experience.</span>
        </div>
      </div>

      <div className="pwa-banner-actions">
        <button type="button" className="btn-primary pwa-install-btn" onClick={handleInstallClick}>
          Install App
        </button>
        <button type="button" className="pwa-dismiss-btn" onClick={handleDismiss} aria-label="Dismiss banner">
          <X size={16} />
        </button>
      </div>
    </aside>
  );
}
