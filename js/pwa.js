/* ================================================================
   NutriPlate Kerala: install on the phone & work offline
   Registers the service worker (sw.js) and shows an "Install app"
   button when the browser allows installing.
   ================================================================ */
'use strict';

const PWA = { prompt: null, standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || !!window.npDesktop };
const IS_IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

(function initPwa() {
  const btn = document.getElementById('installBtn');
  if (btn) {
    btn.title = T('Install NutriPlate on this device', 'NutriPlate ഈ ഫോണിൽ ഇൻസ്റ്റാൾ ചെയ്യുക');
    btn.querySelector('span').textContent = T('Install app', 'ആപ്പ് ആക്കുക');
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    PWA.prompt = e;
    if (btn) btn.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    PWA.prompt = null;
    if (btn) btn.hidden = true;
    toast(T('📲 NutriPlate is installed. Open it from your home screen, even without internet.', '📲 NutriPlate ഇൻസ്റ്റാൾ ചെയ്തു. ഇന്റർനെറ്റ് ഇല്ലാതെയും ഹോം സ്ക്രീനിൽ നിന്ന് തുറക്കാം.'));
  });
  btn?.addEventListener('click', installApp);

  window.addEventListener('offline', () => toast(T('📴 You are offline. NutriPlate keeps working.', '📴 ഇന്റർനെറ്റ് ഇല്ല. NutriPlate തുടർന്നും പ്രവർത്തിക്കും.')));

  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    const first = !navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (!first) return;
      const done = () => toast(T('✅ Saved on this device. NutriPlate now works without internet.', '✅ ഈ ഉപകരണത്തിൽ സേവ് ചെയ്തു. ഇനി ഇന്റർനെറ്റ് ഇല്ലാതെയും NutriPlate പ്രവർത്തിക്കും.'));
      const w = reg.installing || reg.waiting;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'activated') done(); });
    }).catch(() => { /* offline support unavailable */ });
  });
})();

function installApp() {
  if (PWA.prompt) {
    PWA.prompt.prompt();
    PWA.prompt.userChoice.finally(() => { PWA.prompt = null; document.getElementById('installBtn').hidden = true; });
    return;
  }
  setTab('guide');
  requestAnimationFrame(() => document.getElementById('installCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

/** Guide card: how to install on Android / iPhone / computer */
function installCardHtml() {
  const status = PWA.standalone
    ? `<div class="callout">✅ ${T('You are using the installed app.', 'നിങ്ങൾ ഇൻസ്റ്റാൾ ചെയ്ത ആപ്പാണ് ഉപയോഗിക്കുന്നത്.')}</div>`
    : PWA.prompt ? `<button class="btn btn-primary" data-act="install">📲 ${T('Install now', 'ഇപ്പോൾ ഇൻസ്റ്റാൾ ചെയ്യുക')}</button>` : '';
  return `<div class="panel guide-card" id="installCard">
    <h3>📲 ${T('Use it like an app, even offline', 'ആപ്പ് പോലെ ഉപയോഗിക്കാം, ഇന്റർനെറ്റ് ഇല്ലാതെയും')}</h3>
    <p>${T('Add NutriPlate to your home screen. After the first visit it works <b>without internet</b>, and your plans, dishes and diary stay on your phone.',
      'NutriPlate ഹോം സ്ക്രീനിൽ ചേർക്കുക. ഒരിക്കൽ തുറന്നാൽ പിന്നെ <b>ഇന്റർനെറ്റ് ഇല്ലാതെയും</b> പ്രവർത്തിക്കും; നിങ്ങളുടെ പ്ലാനുകളും വിഭവങ്ങളും ഡയറിയും ഫോണിൽത്തന്നെ ഉണ്ടാകും.')}</p>
    <ul>
      <li><b>Android (Chrome)</b>: ${T('tap <b>📲 Install app</b> at the top, or the ⋮ menu → <b>Add to Home screen</b> / <b>Install app</b>.', 'മുകളിലെ <b>📲 ആപ്പ് ആക്കുക</b> അമർത്തുക, അല്ലെങ്കിൽ ⋮ മെനു → <b>Add to Home screen</b> / <b>Install app</b>.')}</li>
      <li><b>iPhone / iPad (Safari)</b>: ${T('tap the Share button <b>⬆️</b> → <b>Add to Home Screen</b> → <b>Add</b>.', 'ഷെയർ ബട്ടൺ <b>⬆️</b> → <b>Add to Home Screen</b> → <b>Add</b>.')}</li>
      <li><b>${T('Computer (Chrome / Edge)', 'കമ്പ്യൂട്ടർ (Chrome / Edge)')}</b>: ${T('click the install icon ⊕ at the right end of the address bar.', 'അഡ്രസ് ബാറിന്റെ വലതുവശത്തെ ഇൻസ്റ്റാൾ ഐക്കൺ ⊕ അമർത്തുക.')}</li>
    </ul>
    ${IS_IOS && !PWA.standalone ? `<div class="callout">🍎 ${T('On iPhone, use <b>Safari</b> to install. Other browsers cannot add it to the home screen.', 'ഐഫോണിൽ <b>Safari</b> ഉപയോഗിച്ച് മാത്രമേ ഇൻസ്റ്റാൾ ചെയ്യാനാകൂ.')}</div>` : ''}
    ${status}
  </div>`;
}

document.addEventListener('click', e => { if (e.target.closest('[data-act="install"]')) installApp(); });

/* Keep sticky panels just below the header, whatever its height on this screen */
(function trackTopbar() {
  const bar = document.querySelector('.topbar');
  if (!bar || !('ResizeObserver' in window)) return;
  new ResizeObserver(() => document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px')).observe(bar);
})();
