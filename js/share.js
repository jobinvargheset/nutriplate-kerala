/* ================================================================
   NutriPlate Kerala: Share on WhatsApp
   A day's menu or the week's shopping list as a WhatsApp message,
   or the day's menu as a picture card (shared directly on phones
   that allow it, otherwise saved as a PNG to attach).
   Works for the personal plan ('me') and the family menu ('fam').
   ================================================================ */
'use strict';

const shareSt = { kind: 'me', day: 0 };

function sharePlan(kind) {
  if (kind === 'fam') {
    const plan = store.get('np_famplan', null);
    if (!plan) return null;
    const members = famEaters(famData().members);
    const pm = plan.fam.members.filter(x => members.some(m => m.id === x.id));
    return { plan, pm, prefs: plan.prefs };
  }
  return state.plan ? { plan: state.plan, pm: null, prefs: state.plan.prefs } : null;
}
const mealRows = sp => (typeof mealsFor === 'function' ? mealsFor(sp.prefs) : PLAN_MEALS);
const shortName = f => f.name.split(' (')[0];
const gTxt = g => g >= 1000 ? `${(g / 1000).toFixed(1)} ${T('kg', 'കിലോ')}` : `${Math.round(g)} ${G}`;

/** One meal: dish name, kcal (personal) and the extras the planner added */
function mealInfo(sp, d, mk) {
  const s = sp.plan.days[d][mk];
  if (!s) return null;
  const r = RECIPE[s.rid];
  const items = slotItems(s, sp.prefs);
  const kcal = items.reduce((t, i) => t + FOOD[i.id].n.kcal * i.g / 100, 0);
  // family portions differ per person, so the family message lists extras without grams
  const adds = s.adds.map(a => sp.pm ? shortName(FOOD[a.id]) : `${shortName(FOOD[a.id])} ${gTxt(a.g)}`);
  return { r, kcal, adds, fav: s.fav, fixed: s.fixed };
}

function menuText(sp, d) {
  const who = sp.pm ? T(`Family menu (${sp.pm.length} people)`, `കുടുംബ മെനു (${sp.pm.length} പേർ)`) : (state.person.name ? state.person.name : personLabel(state.person, false));
  const lines = [`🥗 *NutriPlate Kerala*: ${DAYS[d]}`, `_${who}_`, ''];
  mealRows(sp).forEach(m => {
    const x = mealInfo(sp, d, m.k);
    if (!x) return;
    lines.push(`${m.icon} *${m.name}*: ${x.r.name}${x.fav ? ' ⭐' : ''}${sp.pm ? '' : ` (~${fmt(x.kcal)} kcal)`}`);
    if (x.adds.length) lines.push(`   ➕ ${x.adds.join(', ')}`);
  });
  lines.push('', T('💧 8 glasses of water · less salt, less sugar', '💧 8 ഗ്ലാസ് വെള്ളം · ഉപ്പും പഞ്ചസാരയും കുറയ്ക്കുക'));
  return lines.join('\n');
}

function shopText(sp) {
  const { byGroup } = sp.pm ? famShopping(sp.plan, sp.pm) : planShopping(sp.plan);
  const lines = [`🛒 *${T('Weekly shopping list', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക')}*`, sp.pm ? `_${T(`Family of ${sp.pm.length}`, `${sp.pm.length} പേരുടെ കുടുംബം`)}_` : ''];
  let total = 0;
  Object.keys(GROUPS).filter(g => byGroup[g]).forEach(g => {
    lines.push('', `${GROUPS[g].icon} *${GROUPS[g].name}*`);
    byGroup[g].sort((a, b) => b[1] - a[1]).forEach(([f, gr]) => {
      total += typeof costOf === 'function' ? costOf(f.id, gr) : 0;
      lines.push(`▫️ ${shortName(f)}: ${gTxt(gr)}`);
    });
  });
  if (total) lines.push('', T(`💰 About ${inr(total)} for the week`, `💰 ആഴ്ചയ്ക്ക് ഏകദേശം ${inr(total)}`));
  return lines.filter((l, i) => l || i !== 1).join('\n');
}

/* ---------- picture card ---------- */
async function menuImage(sp, d) {
  const W = 1080, font = getComputedStyle(document.body).fontFamily;
  const rows = mealRows(sp).map(m => ({ m, x: mealInfo(sp, d, m.k) })).filter(r => r.x);
  const H = 360 + rows.length * 190 + 130;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // background & header
  g.fillStyle = '#f5f7f2'; g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, 300);
  grad.addColorStop(0, '#16865a'); grad.addColorStop(1, '#0f9d6c');
  g.fillStyle = grad; g.fillRect(0, 0, W, 290);
  g.fillStyle = '#fff';
  g.font = `800 40px ${font}`; g.fillText('🥗 NutriPlate Kerala', 64, 92);
  g.font = `800 64px ${font}`; g.fillText(DAYS[d], 64, 180);
  const who = sp.pm ? T(`Family menu · ${sp.pm.length} people`, `കുടുംബ മെനു · ${sp.pm.length} പേർ`) : (state.person.name ? `${state.person.name} · ` : '') + personLabel(state.person, false);
  g.font = `600 32px ${font}`; g.globalAlpha = 0.9; g.fillText(who, 64, 240); g.globalAlpha = 1;
  // meals
  let y = 330;
  const wrap = (text, x, maxW, lineH, maxLines) => {
    const words = text.split(' '); let line = '', n = 0;
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lineH; line = w; if (++n >= maxLines - 1) break; }
      else line = t;
    }
    if (line) { g.fillText(line, x, y); }
  };
  for (const { m, x } of rows) {
    g.fillStyle = '#fff'; round(48, y, W - 96, 166, 28); g.fill();
    g.strokeStyle = '#e3ebe5'; g.lineWidth = 2; g.stroke();
    g.font = `60px ${getComputedStyle(document.body).getPropertyValue('--emoji') || 'sans-serif'}`; g.fillText(x.r.emoji, 80, y + 100);
    g.fillStyle = '#16865a'; g.font = `800 26px ${font}`; g.fillText(`${m.icon} ${m.name}`.toUpperCase(), 180, y + 50);
    if (!sp.pm) { g.fillStyle = '#6b7a72'; g.font = `700 26px ${font}`; g.textAlign = 'right'; g.fillText(`${fmt(x.kcal)} kcal`, W - 84, y + 50); g.textAlign = 'left'; }
    g.fillStyle = '#16211b'; g.font = `800 38px ${font}`;
    const y0 = y; y += 100; wrap(x.r.name + (x.fav ? ' ⭐' : ''), 180, W - 290, 44, 2); y = y0;
    if (x.adds.length) { g.fillStyle = '#4b5a52'; g.font = `600 24px ${font}`; const t = '+ ' + x.adds.join(', '); g.fillText(t.length > 60 ? t.slice(0, 58) + '…' : t, 180, y + 146); }
    y += 190;
  }
  g.fillStyle = '#4b5a52'; g.font = `600 28px ${font}`;
  g.fillText(T('💧 8 glasses of water · less salt, less sugar', '💧 8 ഗ്ലാസ് വെള്ളം · ഉപ്പും പഞ്ചസാരയും കുറയ്ക്കുക'), 64, y + 30);
  g.fillStyle = '#16865a'; g.font = `700 24px ${font}`;
  g.fillText(T('Balanced Kerala plate · planned with NutriPlate', 'സമീകൃത കേരള ഭക്ഷണം · NutriPlate പ്ലാൻ'), 64, y + 76);
  return new Promise(res => c.toBlob(res, 'image/png'));
}

/* ---------- dialog ---------- */
function openShare(kind) {
  const sp = sharePlan(kind);
  if (!sp) return toast(T('Create a plan first', 'ആദ്യം ഒരു പ്ലാൻ തയ്യാറാക്കുക'));
  shareSt.kind = kind;
  shareSt.day = (new Date().getDay() + 6) % 7;
  renderShare();
}
function renderShare() {
  const sp = sharePlan(shareSt.kind);
  const m = $('#modal');
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  m.innerHTML = `<div class="modal-card share-dlg" role="dialog" aria-modal="true" aria-label="${T('Share', 'ഷെയർ')}">
    <button class="modal-close" data-act="close" aria-label="${T('Close', 'അടയ്ക്കുക')}">✕</button>
    <h2>📤 ${T('Share on WhatsApp', 'വാട്സ്ആപ്പിൽ ഷെയർ ചെയ്യുക')}</h2>
    <p class="hint">${T('Send the day\'s menu to whoever cooks, or the shopping list to whoever buys.', 'പാചകം ചെയ്യുന്നയാൾക്ക് ദിവസത്തെ മെനുവും, വാങ്ങുന്നയാൾക്ക് സാധനപ്പട്ടികയും അയയ്ക്കുക.')}</p>
    <h4 class="sh-h">🍽️ ${T('Menu for', 'മെനു:')}</h4>
    <div class="seg seg-days sh-days">${DAYS_SHORT.map((d, i) => `<button data-sh-day="${i}" class="${shareSt.day === i ? 'active' : ''}">${d}</button>`).join('')}</div>
    <pre class="sh-prev">${esc(menuText(sp, shareSt.day))}</pre>
    <div class="sh-btns">
      <button class="btn btn-wa" data-sh="menu-wa">💬 ${T('Send menu', 'മെനു അയയ്ക്കുക')}</button>
      <button class="btn btn-ghost" data-sh="menu-img">🖼️ ${T('As a picture', 'ചിത്രമായി')}</button>
      <button class="btn btn-ghost" data-sh="menu-copy">📋 ${T('Copy', 'കോപ്പി')}</button>
    </div>
    <h4 class="sh-h">🛒 ${T('Shopping list for the week', 'ആഴ്ചത്തെ സാധനപ്പട്ടിക')}</h4>
    <div class="sh-btns">
      <button class="btn btn-wa" data-sh="shop-wa">💬 ${T('Send shopping list', 'സാധനപ്പട്ടിക അയയ്ക്കുക')}</button>
      <button class="btn btn-ghost" data-sh="shop-copy">📋 ${T('Copy', 'കോപ്പി')}</button>
    </div>
  </div>`;
}
const openWhatsApp = text => window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(T('Copied. Paste it in any chat.', 'കോപ്പി ചെയ്തു. ഏത് ചാറ്റിലും പേസ്റ്റ് ചെയ്യാം.')); }
  catch { toast(T('Could not copy on this browser', 'ഈ ബ്രൗസറിൽ കോപ്പി ചെയ്യാനായില്ല')); }
}

document.addEventListener('click', async e => {
  const open = e.target.closest('[data-share]');
  if (open) return openShare(open.dataset.share);
  const day = e.target.closest('[data-sh-day]');
  if (day) { shareSt.day = +day.dataset.shDay; return renderShare(); }
  const b = e.target.closest('[data-sh]');
  if (!b) return;
  const sp = sharePlan(shareSt.kind);
  if (!sp) return;
  const act = b.dataset.sh;
  if (act === 'menu-wa') return openWhatsApp(menuText(sp, shareSt.day));
  if (act === 'shop-wa') return openWhatsApp(shopText(sp));
  if (act === 'menu-copy') return copyText(menuText(sp, shareSt.day));
  if (act === 'shop-copy') return copyText(shopText(sp));
  if (act === 'menu-img') {
    const blob = await menuImage(sp, shareSt.day);
    const name = `nutriplate-${DAYS_SHORT[shareSt.day]}.png`.replace(/\s/g, '');
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'NutriPlate', text: `${T('Menu', 'മെനു')}: ${DAYS[shareSt.day]}` }); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(T('Picture saved. Attach it in WhatsApp.', 'ചിത്രം സേവ് ചെയ്തു. വാട്സ്ആപ്പിൽ അറ്റാച്ച് ചെയ്യുക.'));
  }
});
