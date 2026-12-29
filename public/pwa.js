'use strict';

(() => {
  // 1) Sync iOS / browser status bar theme-color with Shelf's light/dark theme
  const themeMeta = document.getElementById('themeColorMeta');
  const THEME_COLORS = {
    light: '#f3f1eb',
    dark: '#111110',
  };

  function syncThemeColor() {
    if (!themeMeta) return;
    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    themeMeta.setAttribute('content', THEME_COLORS[theme]);
  }

  syncThemeColor();
  new MutationObserver(syncThemeColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  // 2) Register service worker for standalone PWA + offline app shell
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // 3) Subtle, dismissible install banner on the public shelf (never on /admin)
  const isAdminPage = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  if (isAdminPage) return;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (isStandalone) return;

  const DISMISS_KEY = 'shelf:pwa-banner-dismissed';
  if (localStorage.getItem(DISMISS_KEY) === '1') return;

  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  let deferredPrompt = null;
  let bannerEl = null;

  function dismissBanner() {
    localStorage.setItem(DISMISS_KEY, '1');
    if (bannerEl) {
      bannerEl.classList.remove('is-visible');
      setTimeout(() => bannerEl && bannerEl.remove(), 240);
      bannerEl = null;
    }
  }

  function showBanner({ mode }) {
    if (bannerEl) return;
    const wrap = document.createElement('aside');
    wrap.className = 'pwa-banner';
    wrap.setAttribute('aria-label', 'Install Shelf app');

    if (mode === 'ios') {
      const steps = isSafari
        ? 'Tap <span class="pwa-share-chip" aria-label="Share"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> Share</span> then <strong>Add to Home Screen</strong>.'
        : 'Open this page in <strong>Safari</strong>, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.';
      wrap.innerHTML = `
        <img class="pwa-banner-icon" src="/icons/apple-touch-icon.png" alt="Shelf" width="38" height="38">
        <div class="pwa-banner-copy">
          <strong>Add Shelf to Home Screen</strong>
          <span>${steps}</span>
        </div>
        <button type="button" class="pwa-banner-close" aria-label="Dismiss install hint">&times;</button>
      `;
    } else {
      wrap.innerHTML = `
        <img class="pwa-banner-icon" src="/icons/icon-192.png" alt="Shelf" width="38" height="38">
        <div class="pwa-banner-copy">
          <strong>Install Shelf</strong>
          <span>Add to your home screen for quick app access.</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm pwa-banner-install">Install</button>
        <button type="button" class="pwa-banner-close" aria-label="Dismiss install prompt">&times;</button>
      `;
    }

    wrap.querySelector('.pwa-banner-close').addEventListener('click', dismissBanner);

    const installBtn = wrap.querySelector('.pwa-banner-install');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch {
          // ignore
        }
        deferredPrompt = null;
        dismissBanner();
      });
    }

    document.body.appendChild(wrap);
    bannerEl = wrap;
    requestAnimationFrame(() => wrap.classList.add('is-visible'));
  }

  if (isIos) {
    window.addEventListener('load', () => {
      setTimeout(() => showBanner({ mode: 'ios' }), 900);
    });
  } else {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showBanner({ mode: 'native' });
    });
  }
})();
