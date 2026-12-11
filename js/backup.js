/* ================================================================
   NutriPlate Kerala: Backup & restore
   Everything NutriPlate saves lives only in this browser (localStorage).
   A backup is one small .json file with every 'np_' key: profile,
   family, plans, saved dishes, diary, health readings, reminders.
   On phones the Share sheet sends it to Google Drive, WhatsApp or
   e-mail; on computers it is downloaded. Restore reads the file back.
   ================================================================ */
'use strict';

const BK_SKIP = new Set(['np_rem_done', 'np_lastbackup']);
const bkKeys = () => Object.keys(localStorage).filter(k => k.startsWith('np_') && !BK_SKIP.has(k));

function backupBlob() {
  const data = {};
  bkKeys().forEach(k => { try { data[k] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); } });
  const file = { app: 'NutriPlate Kerala', v: 1, saved: new Date().toISOString(), data };
  return new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
}

/** What the backup holds, in words */
function backupSummary(data) {
  const fam = data.np_family?.members?.length || 1;
  const days = Object.values(data.np_diary || {}).reduce((t, p) => t + Object.keys(p).length, 0);
  const reads = Object.values(data.np_readings || {}).reduce((t, l) => t + l.length, 0);
  const dishes = Array.isArray(data.np_saved) ? data.np_saved.length : Object.keys(data.np_saved || {}).length;
  return [
    T(`${fam} ${fam > 1 ? 'people' : 'person'}`, `${fam} പേർ`),
    data.np_plan ? T('weekly plan', 'ആഴ്ചത്തെ പ്ലാൻ') : null,
    data.np_famplan ? T('family menu', 'കുടുംബ മെനു') : null,
    dishes ? T(`${dishes} saved ${dishes > 1 ? 'dishes' : 'dish'}`, `${dishes} സേവ് ചെയ്ത വിഭവങ്ങൾ`) : null,
    days ? T(`${days} diary ${days > 1 ? 'days' : 'day'}`, `${days} ഡയറി ദിവസങ്ങൾ`) : null,
    reads ? T(`${reads} health ${reads > 1 ? 'readings' : 'reading'}`, `${reads} ആരോഗ്യ അളവുകൾ`) : null,
  ].filter(Boolean).join(' · ');
}

async function doBackup() {
  const blob = backupBlob();
  const name = `nutriplate-backup-${todayIso()}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  let done = false;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'NutriPlate backup' }); done = true; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  if (!done) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  localStorage.setItem('np_lastbackup', JSON.stringify(Date.now()));
  toast(done ? T('Backup shared', 'ബാക്കപ്പ് ഷെയർ ചെയ്തു') : T('Backup file saved. Upload it to Google Drive to keep it safe.', 'ബാക്കപ്പ് ഫയൽ സേവ് ചെയ്തു. സുരക്ഷിതമായി സൂക്ഷിക്കാൻ ഗൂഗിൾ ഡ്രൈവിലേക്ക് അപ്‌ലോഡ് ചെയ്യുക.'));
  if (state.tab === 'guide') render();
}

async function doRestore(file) {
  let obj;
  try { obj = JSON.parse(await file.text()); } catch { return toast(T('This is not a NutriPlate backup file', 'ഇത് NutriPlate ബാക്കപ്പ് ഫയൽ അല്ല')); }
  if (!obj || obj.app !== 'NutriPlate Kerala' || typeof obj.data !== 'object') return toast(T('This is not a NutriPlate backup file', 'ഇത് NutriPlate ബാക്കപ്പ് ഫയൽ അല്ല'));
  const keys = Object.keys(obj.data).filter(k => k.startsWith('np_') && !BK_SKIP.has(k));
  const when = new Date(obj.saved).toLocaleString(ML_ON ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  if (!confirm(T(`Restore the backup from ${when}?\n\n${backupSummary(obj.data)}\n\nThis replaces everything NutriPlate has saved on this device now.`,
    `${when}-ലെ ബാക്കപ്പ് പുനഃസ്ഥാപിക്കണോ?\n\n${backupSummary(obj.data)}\n\nഈ ഉപകരണത്തിൽ ഇപ്പോൾ NutriPlate സേവ് ചെയ്തിട്ടുള്ളതെല്ലാം മാറ്റിസ്ഥാപിക്കും.`))) return;
  bkKeys().forEach(k => localStorage.removeItem(k));
  keys.forEach(k => localStorage.setItem(k, JSON.stringify(obj.data[k])));
  sessionStorage.setItem('np_restored', '1');
  location.reload();
}

function backupCardHtml() {
  const last = store.get('np_lastbackup', 0);
  const days = last ? Math.floor((Date.now() - last) / 864e5) : null;
  const cur = {}; bkKeys().forEach(k => { cur[k] = store.get(k, null); });
  return `<div class="panel guide-card" id="backupCard">
    <h2>💾 ${T('Backup & restore', 'ബാക്കപ്പും പുനഃസ്ഥാപനവും')}</h2>
    <p>${T('Your profile, family, plans, dishes, diary and health readings are saved <b>only on this device</b>. Clearing the browser or changing phones would lose them. Keep a backup in Google Drive.', 'നിങ്ങളുടെ പ്രൊഫൈൽ, കുടുംബം, പ്ലാനുകൾ, വിഭവങ്ങൾ, ഡയറി, ആരോഗ്യ അളവുകൾ എന്നിവ <b>ഈ ഉപകരണത്തിൽ മാത്രമാണ്</b> സേവ് ചെയ്തിരിക്കുന്നത്. ബ്രൗസർ ക്ലിയർ ചെയ്താലോ ഫോൺ മാറിയാലോ നഷ്ടപ്പെടും. ഗൂഗിൾ ഡ്രൈവിൽ ഒരു ബാക്കപ്പ് സൂക്ഷിക്കുക.')}</p>
    <p class="hint">${T('Now saved', 'ഇപ്പോൾ സേവ് ചെയ്തത്')}: ${esc(backupSummary(cur))}<br>
      ${days == null ? T('⚠️ No backup made yet.', '⚠️ ഇതുവരെ ബാക്കപ്പ് എടുത്തിട്ടില്ല.') : days > 30 ? T(`⚠️ Last backup ${days} days ago.`, `⚠️ അവസാന ബാക്കപ്പ് ${days} ദിവസം മുമ്പ്.`) : T(`✅ Last backup ${days ? days + ' days ago' : 'today'}.`, `✅ അവസാന ബാക്കപ്പ് ${days ? days + ' ദിവസം മുമ്പ്' : 'ഇന്ന്'}.`)}</p>
    <div class="rem-btns">
      <button class="btn btn-primary" data-bk="save">💾 ${T('Back up now', 'ഇപ്പോൾ ബാക്കപ്പ് ചെയ്യുക')}</button>
      <label class="btn btn-ghost bk-pick">📂 ${T('Restore from a file', 'ഫയലിൽ നിന്ന് പുനഃസ്ഥാപിക്കുക')}<input type="file" accept=".json,application/json" data-bk-file hidden></label>
    </div>
    <ul class="bk-how">
      <li>📱 <b>${T('Phone', 'ഫോൺ')}</b>: ${T('tap <b>Back up now</b> → choose <b>Drive</b> → Upload. To restore on a new phone, download the file from Drive and tap <b>Restore from a file</b>.', '<b>ഇപ്പോൾ ബാക്കപ്പ് ചെയ്യുക</b> → <b>Drive</b> തിരഞ്ഞെടുക്കുക → Upload. പുതിയ ഫോണിൽ, ഡ്രൈവിൽ നിന്ന് ഫയൽ ഡൗൺലോഡ് ചെയ്ത് <b>ഫയലിൽ നിന്ന് പുനഃസ്ഥാപിക്കുക</b> അമർത്തുക.')}</li>
      <li>💻 <b>${T('Computer', 'കമ്പ്യൂട്ടർ')}</b>: ${T('the file is downloaded; drag it into drive.google.com.', 'ഫയൽ ഡൗൺലോഡ് ആകും; drive.google.com-ലേക്ക് വലിച്ചിടുക.')}</li>
      <li>👨‍👩‍👧 ${T('The same file moves the whole family\'s data to another phone.', 'ഇതേ ഫയൽ കൊണ്ട് കുടുംബത്തിന്റെ മുഴുവൻ വിവരങ്ങളും മറ്റൊരു ഫോണിലേക്ക് മാറ്റാം.')}</li>
    </ul>
  </div>`;
}

document.addEventListener('click', e => { if (e.target.closest('[data-bk="save"]')) doBackup(); });
document.addEventListener('change', e => {
  const i = e.target.closest('[data-bk-file]');
  if (i?.files?.[0]) { doRestore(i.files[0]); i.value = ''; }
});
if (sessionStorage.getItem('np_restored')) {
  sessionStorage.removeItem('np_restored');
  window.addEventListener('load', () => setTimeout(() => toast(T('Backup restored', 'ബാക്കപ്പ് പുനഃസ്ഥാപിച്ചു')), 400));
}
