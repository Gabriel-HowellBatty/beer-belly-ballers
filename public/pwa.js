(() => {
  'use strict';
  if (location.protocol === 'file:' || new URLSearchParams(location.search).has('preview')) return;
  const strip = document.getElementById('pwa-install');
  const button = document.getElementById('pwa-install-button');
  const help = document.getElementById('pwa-help');
  const offline = document.getElementById('pwa-offline');
  const standalone = matchMedia('(display-mode: standalone)');
  let installEvent = null;
  const installed = () => standalone.matches || navigator.standalone === true;
  const sync = () => {
    strip.hidden = installed();
    if (installed()) { help.hidden = true; button.setAttribute('aria-expanded', 'false'); }
    offline.hidden = navigator.onLine;
  };
  const instructions = () => {
    const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    help.textContent = appleMobile
      ? 'On iPhone or iPad, open this website in Safari, tap Share, then Add to Home Screen. Enable Open as Web App if offered, and tap Add.'
      : 'Open the browser menu and choose Install app or Add to Home screen. On a computer, look for the install icon in the address bar, or the browser’s Apps menu. If no option appears, try Chrome or Edge.';
    help.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installEvent = event; sync();
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null; strip.hidden = true; help.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  });
  button.addEventListener('click', async () => {
    if (!installEvent) {
      if (!help.hidden) { help.hidden = true; button.setAttribute('aria-expanded', 'false'); }
      else instructions();
      return;
    }
    const prompt = installEvent; installEvent = null; button.disabled = true;
    try { await prompt.prompt(); const result = await prompt.userChoice; if (result.outcome === 'accepted') { strip.hidden = true; help.hidden = true; } else sync(); }
    catch { instructions(); }
    finally { button.disabled = false; }
  });
  standalone.addEventListener?.('change', sync);
  window.addEventListener('online', sync);
  window.addEventListener('offline', sync);
  sync();
  const refresh = document.getElementById('pwa-refresh');
  const refreshButton = document.getElementById('pwa-refresh-button');
  const updateStatus = document.getElementById('pwa-update-status');
  const build = doc => doc.querySelector('meta[name="bbb-build"]')?.content || '';
  const signature = doc => JSON.stringify({build: build(doc), title: doc.title,
    scripts: [...doc.querySelectorAll('script')].map(el => [el.getAttribute('src') || '', el.textContent]),
    styles: [...doc.querySelectorAll('style')].map(el => el.textContent)});
  const current = signature(document);
  let registration = null, checking = false, lastCheck = 0;
  refresh.hidden = false;
  const showUpdate = () => {
    updateStatus.textContent = 'New version available'; updateStatus.hidden = false;
    refreshButton.textContent = 'Update app';
    refreshButton.classList.add('primary');
  };
  const checkForUpdate = async () => {
    if (document.visibilityState === 'hidden' || !navigator.onLine || checking || Date.now() - lastCheck < 30000) return;
    checking = true; lastCheck = Date.now();
    try {
      if (registration) registration.update().catch(() => {});
      const url = new URL('/', location.origin);
      url.searchParams.set('_bbb_check', String(Date.now()));
      const response = await fetch(url, {cache: 'no-store', credentials: 'same-origin'});
      if (!response.ok || !(response.headers.get('Content-Type') || '').includes('text/html')) return;
      const latest = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (latest.getElementById('pwa-controls') && signature(latest) !== current) showUpdate();
    } catch (_) { /* Do not interrupt the app if an update check fails. */ }
    finally { checking = false; }
  };
  refreshButton.addEventListener('click', () => {
    if (!navigator.onLine) { updateStatus.textContent = 'Reconnect to refresh the app.'; updateStatus.hidden = false; return; }
    if ((location.hash === '#admin' || document.querySelector('dialog[open]')) && !window.confirm('Refresh the app? Unsaved changes will be lost.')) return;
    const url = new URL(location.href);
    url.searchParams.set('_bbb_reload', String(Date.now()));
    location.replace(url.href);
  });
  document.addEventListener('visibilitychange', checkForUpdate);
  window.addEventListener('pageshow', checkForUpdate);
  window.addEventListener('online', checkForUpdate);
  window.addEventListener('focus', checkForUpdate);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'}).then(reg => {
      registration = reg;
      if (reg.waiting) reg.update().catch(() => {});
    }).catch(error => console.warn('Ballers offline support unavailable:', error));
  }
  setInterval(checkForUpdate,120000);
  checkForUpdate();
})();
