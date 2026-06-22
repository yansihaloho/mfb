(function () {'use strict';const PANEL_ID = 'fbahp-root';const existing = document.getElementById(PANEL_ID);if (existing) {const wasHidden = existing.style.display === 'none';existing.style.display = wasHidden ? '' : 'none';try{localStorage.setItem('fbahp_panel_visible', JSON.stringify(!wasHidden));}catch{}return;}
const delay = (ms) => new Promise((r) => setTimeout(r, ms));const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;const jitter = (ms, pct = 0.3) => ms * (1 + (Math.random() * 2 - 1) * pct);const humanDelay = (minSec, maxSec) => delay(rnd(minSec * 1000, maxSec * 1000));const esc = (s) => String(s)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');function ls(key, val) {const k = 'fbahp_' + key;if (val === undefined) {try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
}
try { localStorage.setItem(k, JSON.stringify(val)); } catch {}
}
function ss(key, val) {const k = 'fbahp_q_' + key;if (val === undefined) {try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; }
}
try { sessionStorage.setItem(k, JSON.stringify(val)); } catch {}
}
let _stopped = false;const _log = [];let _stats = { success: 0, skip: 0, error: 0, total: 0 };function addLog(msg, type = 'info') {const entry = { ts: new Date().toLocaleTimeString(), msg: String(msg), type };_log.unshift(entry);if (_log.length > 500) _log.pop();_renderLog();const badge = document.getElementById('fbahp-log-badge');if (badge && document.querySelector('.ftab.active')?.dataset.tab !== 'log') {badge.textContent = _log.length;badge.style.display = 'inline';}
}
function _renderLog() {const box = document.getElementById('fbahp-log-box');if (!box) return;box.innerHTML = _log.slice(0, 200).map((l) =>
`<div class="fll ${l.type}"><span class="flt">[${l.ts}]</span> ${esc(l.msg)}</div>`
).join('') || '<div style="color:#555;padding:4px">Log kosong.</div>';}
function updateStatus(msg, running) {const el = document.getElementById('fbahp-status-text');if (el) el.textContent = String(msg).slice(0, 90);if (running !== undefined) setRunning(running);}
function setRunning(yes) {const dot = document.getElementById('fbahp-dot');if (dot) dot.className = 'fbahp-dot' + (yes ? ' running' : '');_updateStatBar();}
function _updateStatBar() {const el = document.getElementById('fbahp-statbar');if (el) el.textContent = `✅${_stats.success} ⏭️${_stats.skip} ❌${_stats.error} / ${_stats.total}`;}
function resetStats(total = 0) {_stats = { success: 0, skip: 0, error: 0, total };_updateStatBar();}
function incrStat(key) { _stats[key]++; _updateStatBar(); }
async function run(fn) {_stopped = false;setRunning(true);try {await fn();} catch (e) {addLog('❌ Error tidak terduga: ' + e.message, 'error');} finally {setRunning(false);updateStatus('Selesai.');}
}
function waitFor(selectorOrFn, timeout = 10000, scope = document) {return new Promise((resolve, reject) => {const find = typeof selectorOrFn === 'function'? selectorOrFn: () => scope.querySelector(selectorOrFn);const found = find();if (found) return resolve(found);let timer;const obs = new MutationObserver(() => {const el = find();if (el) { clearTimeout(timer); obs.disconnect(); resolve(el); }
});obs.observe(document.body, { childList: true, subtree: true, attributes: true });timer = setTimeout(() => {obs.disconnect();reject(new Error('waitFor timeout: ' + String(selectorOrFn).slice(0, 60)));}, timeout);});}
function findByText(patterns, scopeEl = document, extraSel = '[role="button"],button,a,span') {const pats = Array.isArray(patterns) ? patterns : [patterns];const els = Array.from(scopeEl.querySelectorAll(extraSel));for (const el of els) {const ariaLbl = (el.getAttribute('aria-label') || '').trim();const txt = (el.innerText || el.textContent || '').trim();for (const p of pats) {const match = typeof p === 'string'? (txt === p || ariaLbl === p || ariaLbl.includes(p)): (p.test(txt) || p.test(ariaLbl));if (match) return el;}
}
return null;}
async function waitForBtn(patterns, timeout = 8000, scopeEl = document) {const pats = Array.isArray(patterns) ? patterns : [patterns];return waitFor(() => findByText(pats, scopeEl), timeout);}
function isCaptchaPage(win = window) {const url = win.location.href.toLowerCase();const body = (win.document.body?.innerText || '').toLowerCase();return (url.includes('checkpoint') || url.includes('captcha') || url.includes('login_attempt') ||body.includes('captcha') || body.includes('security check') || body.includes('verify your account') ||body.includes('unusual activity') || body.includes('temporarily blocked') ||body.includes('pemeriksaan keamanan') || body.includes('aktivitas tidak biasa') ||body.includes('diblokir sementara') || win.document.querySelector('[id*="captcha"]') !== null
);}
function isFacebookPage() {return /facebook\.com|fb\.com/i.test(location.hostname);}
async function reactType(el, text, clear = true) {if (!el) return false;el.focus();await delay(150);if (clear) {try { document.execCommand('selectAll', false, null); } catch {}
await delay(50);}
try {const ok = document.execCommand('insertText', false, text);if (ok && (el.textContent || el.value || '').includes(text.slice(0, 10))) {el.dispatchEvent(new Event('input', { bubbles: true }));return true;}
} catch {}
if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {try {const proto = el.tagName === 'INPUT' ? HTMLInputElement : HTMLTextAreaElement;const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set;if (setter) {setter.call(el, text);el.dispatchEvent(new Event('input', { bubbles: true }));el.dispatchEvent(new Event('change', { bubbles: true }));return true;}
} catch {}
}
try {const dt = new DataTransfer();dt.setData('text/plain', text);el.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true
}));await delay(100);el.dispatchEvent(new Event('input', { bubbles: true }));return true;} catch {}
try {if (el.contentEditable === 'true') {if (clear) el.textContent = '';const textNode = document.createTextNode(text);el.appendChild(textNode);const range = document.createRange();range.selectNodeContents(el);range.collapse(false);const sel = window.getSelection();sel.removeAllRanges();sel.addRange(range);el.dispatchEvent(new Event('input', { bubbles: true }));return true;}
} catch {}
return false;}
function pressEnter(el) {const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };el.dispatchEvent(new KeyboardEvent('keydown', opts));el.dispatchEvent(new KeyboardEvent('keypress', opts));el.dispatchEvent(new KeyboardEvent('keyup', opts));}
async function naturalClick(el, win = window) {if (!el) return;try{el.scrollIntoView({ behavior: 'smooth', block: 'center' });}catch{}await delay(rnd(200, 400));['mouseenter','mouseover','mousemove'].forEach((ev) =>
el.dispatchEvent(new win.MouseEvent(ev, { bubbles: true, cancelable: true }))
);await delay(rnd(80, 200));el.dispatchEvent(new win.MouseEvent('mousedown', { bubbles: true, cancelable: true }));await delay(rnd(50, 120));el.dispatchEvent(new win.MouseEvent('mouseup', { bubbles: true, cancelable: true }));el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));el.click?.();}
const DATA = {kota: ['Jakarta','Surabaya','Bandung','Medan','Bekasi','Depok','Tangerang','Semarang','Palembang','Makassar','Malang','Bogor','Denpasar','Yogyakarta','Pekanbaru','Bandar Lampung','Batam','Padang','Samarinda','Balikpapan','Pontianak','Cirebon','Manado','Mataram','Ambon','Jayapura','Kendari','Palu','Tegal','Kediri','Madiun','Jember','Bukittinggi','Bengkulu','Pangkalpinang','Solo','Magelang','Blitar','Batu'],provinsi: ['DKI Jakarta','Jawa Barat','Jawa Tengah','Jawa Timur','Banten','DI Yogyakarta','Bali','Sumatera Utara','Sumatera Selatan','Sumatera Barat','Riau','Kepulauan Riau','Jambi','Lampung','Kalimantan Barat','Kalimantan Timur','Kalimantan Selatan','Kalimantan Tengah','Sulawesi Selatan','Sulawesi Utara','Sulawesi Tengah','Maluku','Papua','Aceh','NTB','NTT','Bangka Belitung'],perusahaan: ['PT Telkom Indonesia','PT PLN (Persero)','PT Pertamina','PT Bank Rakyat Indonesia','PT Bank Negara Indonesia','PT Bank Mandiri','PT Gojek Indonesia','PT Tokopedia','PT Shopee Indonesia','PT Grab','PT Traveloka','PT Bukalapak','PT Unilever Indonesia','PT Indofood Sukses Makmur','PT Astra International','PT Bank Central Asia (BCA)','PT CIMB Niaga','Startup Teknologi','Agency Digital Marketing','CV Karya Mandiri','Wiraswasta Mandiri','Klinik & Rumah Sakit','Sekolah/Lembaga Pendidikan','Hotel & Hospitality','PT Adaro Energy','Kementerian/Lembaga Pemerintah'],universitas: ['Universitas Indonesia (UI)','Institut Teknologi Bandung (ITB)','Universitas Gadjah Mada (UGM)','Universitas Airlangga (UNAIR)','Institut Pertanian Bogor (IPB)','Universitas Diponegoro (UNDIP)','Universitas Brawijaya (UB)','Universitas Padjadjaran (UNPAD)','Universitas Sebelas Maret (UNS)','Universitas Hasanuddin (UNHAS)','Universitas Sumatera Utara (USU)','Universitas Andalas (UNAND)','Universitas Udayana (UNUD)','Universitas Bina Nusantara (BINUS)','Universitas Trisakti','Telkom University','Universitas Negeri Jakarta (UNJ)','Universitas Negeri Yogyakarta (UNY)','Universitas Pelita Harapan (UPH)','Universitas Parahyangan (UNPAR)','Politeknik Negeri Bandung','Institut Teknologi Sepuluh Nopember (ITS)'],pekerjaan: ['Wiraswasta','Pegawai Swasta','Pengusaha','Freelancer','Mahasiswa','Guru','Dosen','Dokter','Perawat','Apoteker','Programmer','Software Engineer','UI/UX Designer','Content Creator','Digital Marketer','Akuntan','Konsultan','Arsitek','Insinyur','Teknisi','Chef','Fotografer','Videografer','Penulis','Jurnalis','Event Organizer','Tour Guide','Personal Trainer','Beautician','HRD Manager'],quotes: ['Jangan biarkan kemarin mengambil terlalu banyak dari hari ini. 🌅','Setiap hari adalah kesempatan baru untuk menjadi lebih baik dari kemarin. 💪','Kesuksesan bukan milik orang yang cepat, tapi milik orang yang tidak pernah berhenti. 🏆','Mimpi bukan yang kamu lihat saat tidur, mimpi adalah yang tidak membiarkan kamu tidur. ✨','Orang yang sukses adalah orang yang bangkit satu kali lebih banyak dari jatuhnya. 🌟','Jangan takut gagal. Takutlah jika kamu tidak pernah mencoba. 🎯','Perubahan dimulai dari diri sendiri, mulailah sekarang. 🔥','Kerja keras mengalahkan bakat ketika bakat tidak mau kerja keras. 💡','Setiap langkah kecil membawamu lebih dekat ke tujuan besar. 👣','Mulailah dari mana kamu berada, gunakan apa yang kamu punya. 🚀','Kegagalan adalah guru terbaik yang pernah ada. Belajarlah darinya. 📖','Senyum adalah cara paling sederhana membuat orang lain bahagia. 😊','Hidup bukan tentang menunggu badai berlalu, tapi belajar menari di tengah hujan. 🌧️','Bersyukurlah atas hal-hal kecil, karena suatu hari kamu akan menyadari betapa besarnya hal-hal itu. 🙏','Jadilah seperti pohon — akar kuat, tetap memberikan keteduhan untuk orang lain. 🌳','Kebaikan kecil yang kamu lakukan hari ini bisa mengubah dunia seseorang. 💛','Indonesia kaya bukan hanya alam, tapi juga semangat dan kebersamaan kita. 🇮🇩','Siapa yang menanam kebaikan akan menuai kebaikan pula. 🌾','Tangan yang memberi selalu lebih bahagia dari tangan yang menerima. 🤝','Jadilah cahaya di tengah kegelapan. 🕯️','Diam itu emas, tapi di waktu yang tepat. 🔇','Bukan seberapa besar masalahmu, tapi seberapa besar dirimu menghadapinya. 🦁','Hidup terlalu singkat untuk diisi dengan penyesalan. Maafkan, lupakan, jalani. 🦋','Waktu paling berharga adalah sekarang. Jangan tunda untuk bahagia. 🌞','Orang bijak belajar dari kesalahan orang lain, orang biasa dari kesalahannya sendiri. 🧠','Tidak ada yang namanya keberuntungan tanpa kerja keras. 🌈','Yang membuat hidupmu berharga adalah orang-orang yang kamu cintai. ❤️','Jangan hitung berapa kali kamu jatuh, hitung berapa kali kamu bangkit. 💪','Kerendahan hati adalah mahkota yang indah di atas kepala orang mulia. 👑','Ilmu tanpa amal seperti pohon tanpa buah. 🌳',],birthday: ['Selamat ulang tahun! 🎂 Semoga panjang umur, sehat selalu, dan segala impianmu tercapai ya!','Happy birthday! 🎉 Semoga hari ini dan seterusnya penuh kebahagiaan dan kesuksesan!','Selamat ulang tahun! 🎈 Semoga umur yang bertambah membawa berkah berlimpah. Tetap semangat!','HBD! 🎂 Semoga selalu diberikan kesehatan, kebahagiaan dan rezeki yang berlimpah. Aamiin!','Selamat ulang tahun ya! 🥳 Semoga semua doa dan harapanmu dikabulkan. Makin sukses!','Happy birthday! 🌟 Semoga panjang umur dan sehat walafiat. Barakallah!','Selamat ulang tahun! 🎁 Semoga hari-harimu selalu berwarna dan penuh senyum!','HBD! 🎊 Makin tua makin bijak makin sukses ya! Semoga bahagia selalu!','Selamat ulang tahun sahabat! 🎂 Semoga selalu dalam lindungan Allah dan dimudahkan rezekinya!','Happy birthday! 🥂 Semoga di tahun ini semua rencanamu berjalan lancar. Tetap sehat!','Selamat ulang tahun! 🌸 Semoga diberi kesehatan, kebahagiaan dan keberkahan hidup. Aamiin!','HBD ya! 🎉 Semoga apa yang kamu cita-citakan segera tercapai. Keep going!','Selamat ulang tahun! 🎂 Semoga Allah selalu melimpahkan rahmat dan kasih sayang-Nya. Aamiin!','Happy birthday! ✨ Semoga hidup kamu selalu dipenuhi dengan hal-hal yang menyenangkan!','Selamat ulang tahun! 🎈 Tambah umur tambah dewasa, semoga makin banyak rezekinya!',],};const pick = (arr) => arr[rnd(0, arr.length - 1)];const quote = () => pick(DATA.quotes);const bdWish = () => pick(DATA.birthday);function greeting() {const h = new Date().getHours();if (h >= 5 && h < 12) return 'Selamat pagi! ☀️';if (h >= 12 && h < 15) return 'Selamat siang! 🌤️';if (h >= 15 && h < 18) return 'Selamat sore! 🌅';return 'Selamat malam! 🌙';}
function randomProfile() {return {currentCity: pick(DATA.kota),hometown: pick(DATA.provinsi),workplace: pick(DATA.perusahaan),workPosition: pick(DATA.pekerjaan),university: pick(DATA.universitas),};}
function detectProfileStatus(win = window) {const bodyText = (win.document.body?.innerText || '').toLowerCase();if (isCaptchaPage(win)) return 'CAPTCHA';const notFoundSigs = ['page not found','halaman tidak ditemukan',"this content isn't available",'konten ini tidak tersedia','halaman ini tidak tersedia'];if (notFoundSigs.some((s) => bodyText.includes(s.toLowerCase()))) return 'NOT_FOUND';const addFriendPatterns = [/^tambahkan teman$/i, /^add friend$/i, /^tambah teman$/i, /^tambahkan sebagai teman$/i];const friendsPatterns = [/^friends$/i, /^teman$/i, /^berteman$/i, /^friend$/i];const followingPatterns = [/^following$/i, /^mengikuti$/i];const pendingPatterns = [/^friend request sent$/i, /^permintaan terkirim$/i, /^pending$/i, /^cancel request$/i, /^batalkan permintaan$/i];const privatePatterns = ['add friend to see','tambahkan teman untuk melihat','private','pribadi'];const candidates = Array.from(win.document.querySelectorAll('div[role="button"], span[role="button"], a[role="button"], button, a'
));for (const el of candidates) {const ariaLabel = (el.getAttribute('aria-label') || '').trim();const text = (el.innerText || el.textContent || '').trim();const combined = [ariaLabel, text];if (combined.some((t) => addFriendPatterns.some((p) => p.test(t)))) return 'ADD_FRIEND';if (combined.some((t) => pendingPatterns.some((p) => p.test(t)))) return 'PENDING';if (combined.some((t) => friendsPatterns.some((p) => p.test(t)))) return 'FRIENDS';if (combined.some((t) => followingPatterns.some((p) => p.test(t)))) return 'FOLLOWING';}
if (privatePatterns.some((s) => bodyText.includes(s))) return 'PRIVATE';return 'UNKNOWN';}
function getFbDtsg() {for (const s of document.querySelectorAll('script')) {try {const txt = s.textContent || '';let m = txt.match(/"token"\s*:\s*"([A-Za-z0-9_\-:]{20,})"/);if (m && !m[1].includes('://')) return m[1];m = txt.match(/DTSGInit[^}]*"token"\s*:\s*"([^"]+)"/);if (m) return m[1];} catch {}}const inp = document.querySelector('input[name="fb_dtsg"]');if (inp?.value) return inp.value;try {for (const v of Object.values(window)) {if (v && typeof v === 'object' && typeof v.fb_dtsg === 'string' && v.fb_dtsg.length > 15) return v.fb_dtsg;}} catch {}return null;}
function extractUIDFromURL(url) {const m1 = url.match(/profile\.php\?id=(\d+)/);if (m1) return m1[1];return null;}
async function extractUIDFromPopup(popup, url) {const fromUrl = extractUIDFromURL(url);if (fromUrl) return fromUrl;try {const html = popup.document.body?.innerHTML || '';let m;m = html.match(/"userID"\s*:\s*"(\d+)"/);if (m) return m[1];m = html.match(/profile_id=(\d+)/);if (m) return m[1];const el = popup.document.querySelector('[data-profileid]');if (el) return el.getAttribute('data-profileid');m = html.match(/"ownerID"\s*:\s*"(\d+)"/);if (m) return m[1];m = html.match(/"id"\s*:\s*"(\d{6,})"/);if (m) return m[1];} catch {}return null;}
async function sendFriendRequestAPI(targetUID, fbDtsg, ownUID) {if (!fbDtsg || !targetUID) return 'no_params';try {const body = new URLSearchParams({to_friend: targetUID, action: 'add_friend', how_found: 'profile_timeline', ref_param: 'none', fb_dtsg: fbDtsg});if (ownUID) body.set('av', ownUID);const res = await fetch('/ajax/add_friend/action/', {method: 'POST', credentials: 'include', headers: {'Content-Type': 'application/x-www-form-urlencoded', 'x-requested-with': 'XMLHttpRequest', 'x-fb-lsd': fbDtsg}, body: body.toString()});if (!res.ok) return 'http_' + res.status;const txt = await res.text();if (txt.includes('1357004')) return 'restricted_1357004';const errM = txt.match(/\b135\d{4}\b/);if (errM) return 'restricted_' + errM[0];if (txt.includes('"success":1') || txt.includes('"status":"ok"') || txt.includes('friendingStatus')) return 'success';if (txt.includes('"error"') || txt.includes('errorCode')) return 'api_error';return 'unknown';} catch (e) {return 'fetch_err';}}
async function verifyFriendRequestResult(popup, maxWait = 4000) {const start = Date.now();const sentPat = [/^friend request sent$/i,/^permintaan terkirim$/i,/^cancel request$/i,/^batalkan permintaan$/i,/^pending$/i,/^menunggu$/i];while (Date.now() - start < maxWait) {try {const btns = Array.from(popup.document.querySelectorAll('[role="button"],button'));for (const b of btns) {const t = (b.innerText || b.textContent || '').trim();if (sentPat.some(p => p.test(t))) return 'success';}const dialogs = Array.from(popup.document.querySelectorAll('[role="dialog"],[role="alertdialog"]'));for (const d of dialogs) {const t = (d.innerText || '').toLowerCase();if (t.includes('1357004') || t.includes('restrict') || t.includes('dibatasi') || t.includes("can't send") || t.includes('tidak dapat')) return 'restricted';}} catch {}await delay(400);}return 'unknown';}
async function clickAddFriend(win = window) {const patterns = [/^tambahkan teman$/i, /^add friend$/i, /^tambah teman$/i, /^tambahkan sebagai teman$/i, /^tambah sebagai teman$/i];const btn = findByText(patterns, win.document,'div[role="button"],span[role="button"],a[role="button"],button');if (!btn) return false;await naturalClick(btn, win);await delay(1200);const confirmDialog = findByText([/^send request$/i, /^send$/i, /^kirim$/i, /^kirim permintaan$/i], win.document, 'button,[role="button"]');if (confirmDialog) {await naturalClick(confirmDialog, win); await delay(800);}return true;}
async function autoAddFriendLoop(targets, delayMin, delayMax) {resetStats(targets.length);addLog(`▶ Auto Add Friend: ${targets.length} target | Delay: ${delayMin}-${delayMax}s`, 'start');updateStatus(`Memulai — ${targets.length} target`, true);const progress = ss('add_progress') || { done: [] };for (let i = 0; i < targets.length; i++) {if (_stopped) { addLog('⛔ Dihentikan oleh user.', 'warn'); break; }
const url = targets[i].trim();if (!url || progress.done.includes(url)) { incrStat('skip'); continue; }
addLog(`→ [${i+1}/${targets.length}] Buka: ${url}`, 'info');updateStatus(`[${i+1}/${targets.length}] Membuka profil di popup...`, true);
// Buka profil di popup — panel utama tidak ikut navigasi, tetap tampil
const popup = window.open(url, 'fbahp_popup', 'width=1100,height=700,menubar=no,toolbar=no,location=yes,status=no,scrollbars=yes');
if (!popup) {addLog('⚠️ Popup diblokir browser! Aktifkan popup untuk facebook.com di address bar, lalu coba lagi.', 'error');updateStatus('⚠️ Izinkan popup Facebook di browser!', false);_stopped = true;break;}
await delay(rnd(4000, 6000));
// Tunggu popup selesai load
let loadWait = 0;try{while (popup.document.readyState !== 'complete' && loadWait < 15000) {await delay(500); loadWait += 500;}}catch(e){}
await delay(rnd(800, 1500));
// Cek CAPTCHA di popup
try{if (isCaptchaPage(popup)) {addLog('🚨 CAPTCHA terdeteksi di popup! Selesaikan manual lalu klik Mulai ulang.', 'error');playAlert();updateStatus('⚠️ CAPTCHA — selesaikan di popup lalu jalankan ulang!', false);_stopped = true;try{if(!popup.closed) popup.close();}catch{}break;}}catch(captchaErr){}
// Deteksi status & aksi di dalam popup (same-origin: facebook.com)
let status = 'UNKNOWN';try{status = detectProfileStatus(popup);}catch(e){addLog('⚠️ Gagal baca popup: ' + e.message, 'warn');}
addLog(` Status: ${status}`, status === 'ADD_FRIEND' ? 'info' : 'skip');switch (status) {case 'ADD_FRIEND': {const _fbDtsg = getFbDtsg();const _ownInfo = getAccountInfo();let _targetUID = null;try{_targetUID = await extractUIDFromPopup(popup, url);}catch{}let _result = 'fallback';if (_targetUID && _fbDtsg) {addLog(` → Mencari ID: ${_targetUID}`, 'info');addLog(` → ID: ${_targetUID} – kirim permintaan...`, 'info');_result = await sendFriendRequestAPI(_targetUID, _fbDtsg, _ownInfo.uid);}if (_result === 'success') {addLog(` ✅ Permintaan berhasil dikirim.`, 'success');incrStat('success');} else if (_result === 'restricted_1357004' || _result.startsWith('restricted_')) {addLog(` 🔒 Dibatasi (${_result.replace('restricted_','')}): Profil ini membatasi permintaan pertemanan. Skip.`, 'skip');incrStat('skip');} else {let ok = false;try{ok = await clickAddFriend(popup);}catch(e){addLog('⚠️ Error klik: '+e.message,'warn');}if (ok) {const vr = await verifyFriendRequestResult(popup);if (vr === 'success') {addLog(` ✅ Permintaan berhasil dikirim.`, 'success');incrStat('success');} else if (vr === 'restricted') {addLog(` 🔒 Dibatasi: Profil ini membatasi permintaan pertemanan. Skip.`, 'skip');incrStat('skip');} else {addLog(` ✅ Permintaan dikirim (menunggu respons FB).`, 'success');incrStat('success');}} else {addLog(` ⚠️ Tombol Add Friend tidak bisa diklik.`, 'warn');incrStat('error');}}
break;}
case 'FRIENDS': addLog(' ↩️ Sudah berteman.', 'skip'); incrStat('skip'); break;case 'PENDING': addLog(' ⏳ Permintaan sudah terkirim sebelumnya.', 'skip'); incrStat('skip'); break;case 'PRIVATE': addLog(' 🔒 Profil privat.', 'skip'); incrStat('skip'); break;case 'NOT_FOUND': addLog(' ❌ Profil tidak ditemukan.', 'error'); incrStat('error'); break;default: addLog(' ⚠️ Status tidak dikenali: ' + status, 'warn'); incrStat('skip'); break;}
// Tutup popup setelah selesai
await delay(1500);try{if(!popup.closed) popup.close();}catch{}
progress.done.push(url);ss('add_progress', progress);updateStatus(`${i+1}/${targets.length} | ✅${_stats.success} ⏭️${_stats.skip} ❌${_stats.error}`, true);if (i < targets.length - 1) {const waitMs = jitter(rnd(delayMin, delayMax) * 1000, 0.2);addLog(` ⏱ Tunggu ${(waitMs/1000).toFixed(0)}s...`, 'info');let elapsed = 0;while (elapsed < waitMs && !_stopped) {await delay(500); elapsed += 500;}
}
}
ss('add_progress', null);addLog(`✅ Auto Add selesai: ✅${_stats.success} ⏭️${_stats.skip} ❌${_stats.error}`, 'success');updateStatus(`Selesai — ✅${_stats.success} ⏭️${_stats.skip} ❌${_stats.error}`, false);}
async function autoConfirmAll(limit) {const confirmPatterns = [/^confirm$/i, /^konfirmasi$/i, /^terima$/i, /^accept$/i, /^confirm request$/i];const allBtns = Array.from(document.querySelectorAll('div[role="button"],button'))
.filter((el) => {const t = (el.innerText || el.textContent || '').trim();const lbl = el.getAttribute('aria-label') || '';return confirmPatterns.some((p) => p.test(t) || p.test(lbl));}).slice(0, limit);addLog(`Konfirmasi: ${allBtns.length} permintaan ditemukan.`, 'info');resetStats(allBtns.length);let n = 0;for (const btn of allBtns) {if (_stopped) break;await naturalClick(btn);n++; incrStat('success');addLog(`✅ Dikonfirmasi #${n}`, 'success');await humanDelay(0.5, 2);}
addLog(`✅ Konfirmasi selesai: ${n} permintaan.`, 'success');updateStatus(`Konfirmasi selesai: ${n}`, false);}
/* ══════════════════════════════════════════════════════════════
FEATURE: BATALKAN PERMINTAAN
══════════════════════════════════════════════════════════════ */
async function cancelPendingRequests(limit){const cancelPats=[/^cancel request$/i,/^batalkan permintaan$/i,/^cancel$/i,/^batalkan$/i,/^undo$/i];const allBtns=Array.from(document.querySelectorAll('div[role="button"],button')).filter(el=>{const t=(el.innerText||el.textContent||'').trim();const lbl=el.getAttribute('aria-label')||'';return cancelPats.some(p=>p.test(t)||p.test(lbl));}).slice(0,limit);addLog(`Batalkan: ${allBtns.length} tombol Cancel ditemukan.`,'info');resetStats(allBtns.length);let n=0;for(const btn of allBtns){if(_stopped)break;await naturalClick(btn);await delay(rnd(500,900));const confirmBtn=findByText([/^confirm$/i,/^batalkan$/i,/^cancel request$/i,/^ya$/i,/^ok$/i],document,'[role="button"],[role="menuitem"],button');if(confirmBtn){await naturalClick(confirmBtn);await delay(500);}n++;incrStat('success');addLog(`✅ Dibatalkan #${n}`,'success');await humanDelay(1,3);}addLog(`✅ Batalkan selesai: ${n}`,'success');updateStatus(`Batalkan selesai: ${n}`,false);}
async function likePosts(count, delayMin, delayMax) {addLog('Scroll halaman untuk load konten...', 'info');await scrollToLoadPosts(3);const articles = Array.from(document.querySelectorAll('div[role="article"], div[data-pagelet*="FeedUnit"], div[data-testid*="story"]'
)).filter((el) => el.getBoundingClientRect().height > 50);const targets = articles.slice(0, Math.min(count, articles.length));addLog(`Like: ${targets.length} postingan siap diproses.`, 'info');resetStats(targets.length);let liked = 0;for (const article of targets) {if (_stopped) break;const likeBtn = _findLikeBtn(article);if (!likeBtn) {addLog(`⚠️ Tombol Like tidak ditemukan di postingan #${liked+1}`, 'warn');incrStat('skip');continue;}
const alreadyLiked = (likeBtn.getAttribute('aria-pressed') === 'true' ||(likeBtn.getAttribute('aria-label') || '').toLowerCase().includes('remove') ||(likeBtn.getAttribute('aria-label') || '').toLowerCase().includes('unlike') ||likeBtn.classList.contains('x1i10hfl')
);if (alreadyLiked) {addLog(`↩️ Postingan #${liked+1} sudah di-like, skip.`, 'skip');incrStat('skip');} else {await naturalClick(likeBtn);liked++; incrStat('success');addLog(`✅ Like #${liked}`, 'success');}
updateStatus(`Like: ${liked}/${targets.length}`, true);await humanDelay(delayMin, delayMax);}
addLog(`👍 Like selesai: ${liked} postingan.`, 'success');updateStatus(`Like selesai: ${liked}`, false);}
/* ══════════════════════════════════════════════════════════════
FEATURE: LIKE POST TERTENTU (BY URL)
══════════════════════════════════════════════════════════════ */
async function likeSpecificPost(url){if(!url){addLog('❌ URL post kosong.','error');return;}const cur=location.href.replace(/\/$/,'');if(!cur.startsWith(url.replace(/\/$/,'').split('?')[0])){addLog(`Like Post: Navigasi ke URL...`,'info');window.location.href=url;await delay(rnd(3500,5500));}addLog('Like Post: mencari tombol Like di halaman...','info');await scrollToLoadPosts(1);await delay(1000);const likeBtn=_findLikeBtn(document);if(!likeBtn){addLog('❌ Tombol Like tidak ditemukan. Pastikan halaman sudah load penuh.','error');return;}const alreadyLiked=(likeBtn.getAttribute('aria-pressed')==='true'||(likeBtn.getAttribute('aria-label')||'').toLowerCase().includes('remove')||(likeBtn.getAttribute('aria-label')||'').toLowerCase().includes('unlike'));if(alreadyLiked){addLog('↩️ Postingan ini sudah di-like sebelumnya.','skip');incrStat('skip');return;}await naturalClick(likeBtn);await delay(800);incrStat('success');addLog('✅ Postingan berhasil di-like!','success');}
function _findLikeBtn(scope) {const ariaSelectors = ['[aria-label="Like"]', '[aria-label="Suka"]','[aria-label="Like: 1 person"]', '[aria-label*="Like this"]',];for (const sel of ariaSelectors) {const el = scope.querySelector(sel + '[role="button"]') || scope.querySelector(sel);if (el) return el;}
const candidates = Array.from(scope.querySelectorAll('[role="button"],button'));for (const el of candidates) {const text = (el.innerText || el.textContent || '').trim().toLowerCase();const lbl = (el.getAttribute('aria-label') || '').toLowerCase();if (text === 'like' || text === 'suka' || lbl === 'like' || lbl === 'suka') return el;}
const reactionBar = scope.querySelector('[data-testid="UFI2ReactionBar/root"], [data-visualcompletion="media-yl"]');if (reactionBar) {const first = reactionBar.querySelector('[role="button"]');if (first) return first;}
return null;}
async function commentPosts(count, templates, delayMin, delayMax) {await scrollToLoadPosts(2);const articles = Array.from(document.querySelectorAll('div[role="article"], div[data-pagelet*="FeedUnit"]'
)).filter((el) => el.getBoundingClientRect().height > 50).slice(0, count);addLog(`Komentar: ${articles.length} postingan target.`, 'info');resetStats(articles.length);let commented = 0;for (const article of articles) {if (_stopped) break;const commentBtn = _findCommentBtn(article);if (commentBtn) {await naturalClick(commentBtn);await delay(rnd(800, 1500));}
let input = null;const inputSelectors = ['div[aria-label*="Write a comment"][contenteditable="true"]','div[aria-label*="Tulis komentar"][contenteditable="true"]','div[aria-label*="Comment"][contenteditable="true"]','div[contenteditable="true"][role="textbox"]','div[contenteditable="true"]',];for (const sel of inputSelectors) {input = article.querySelector(sel) || document.querySelector(sel);if (input) break;}
if (!input) {addLog(`⚠️ Input komentar tidak ditemukan di postingan #${commented+1}`, 'warn');incrStat('skip');continue;}
const text = pick(templates);const typed = await reactType(input, text, false);if (!typed) { incrStat('error'); continue; }
await delay(rnd(300, 600));pressEnter(input);await delay(rnd(500, 1000));const inputNow = (input.textContent || input.value || '').trim();if (inputNow === '' || inputNow !== text) {commented++; incrStat('success');addLog(`✅ Komentar #${commented}: "${text.slice(0, 40)}..."`, 'success');} else {const sendBtn = findByText([/^post$/i, /^bagikan$/i, /^send$/i, /^kirim$/i],article, '[role="button"],button');if (sendBtn) { await naturalClick(sendBtn); commented++; incrStat('success'); }
else { incrStat('error'); addLog(`⚠️ Gagal submit komentar.`, 'warn'); }
}
updateStatus(`Komentar: ${commented}/${articles.length}`, true);await humanDelay(delayMin, delayMax);}
addLog(`💬 Komentar selesai: ${commented}`, 'success');updateStatus(`Komentar selesai: ${commented}`, false);}
function _findCommentBtn(scope) {const patterns = ['[aria-label="Comment"][role="button"]','[aria-label="Komentar"][role="button"]','[aria-label*="Leave a comment"]','[aria-label*="Tulis komentar"]',];for (const sel of patterns) {const el = scope.querySelector(sel);if (el) return el;}
return findByText([/^comment$/i, /^komentar$/i], scope, '[role="button"],button');}
async function autoReplyComments(maxCount, templates) {const pool = templates.length ? templates: ['Terima kasih! 😊','Makasih ya! 🙏','Thanks! 👍','Aamiin! 🤲','Setuju! 💯','Mantap! 🔥','Sama-sama! 😄'];const replyBtns = Array.from(document.querySelectorAll('[aria-label*="Reply" i],[aria-label*="Balas" i],[aria-label*="reply" i]'
)).filter((el) => el.getAttribute('role') === 'button' || el.tagName === 'BUTTON')
.slice(0, maxCount);if (!replyBtns.length) {const textBtns = Array.from(document.querySelectorAll('[role="button"],button'))
.filter((el) => /^reply$|^balas$/i.test((el.textContent || '').trim()))
.slice(0, maxCount);replyBtns.push(...textBtns);}
addLog(`Auto Reply: ${replyBtns.length} tombol Reply ditemukan.`, 'info');resetStats(replyBtns.length);let n = 0;for (const btn of replyBtns) {if (_stopped) break;await naturalClick(btn);await delay(rnd(1000, 1800));let input = null;try {input = await waitFor('div[contenteditable="true"][role="textbox"], div[aria-label*="reply" i][contenteditable="true"]',5000
);} catch { incrStat('error'); continue; }
if (!input) { incrStat('error'); continue; }
const recent = _log.filter(l => l.type === 'success').slice(0, 3).map(l => l.msg);const avail = pool.filter(t => !recent.some(r => r.includes(t)));const reply = avail.length ? pick(avail) : pick(pool);await reactType(input, reply, false);await delay(rnd(400, 800));pressEnter(input);n++; incrStat('success');addLog(`✅ Reply #${n}: "${reply}"`, 'success');updateStatus(`Reply: ${n}/${replyBtns.length}`, true);await humanDelay(2, 5);}
addLog(`↩️ Auto Reply selesai: ${n}`, 'success');updateStatus(`Reply selesai: ${n}`, false);}
async function postStatus(text) {addLog('Post Status: membuka composer...', 'info');const placeholderSelectors = ['[aria-label*="What\'s on your mind"][role="button"]','[aria-label*="Apa yang"][role="button"]','[aria-placeholder*="What\'s on your mind"]','[aria-placeholder*="Apa yang kamu pikirkan"]','[data-testid*="status-attachment-mentions-input"]',];let placeholder = null;for (const sel of placeholderSelectors) {placeholder = document.querySelector(sel);if (placeholder) break;}
if (!placeholder) {placeholder = findByText([/what's on your mind/i, /apa yang.*pikirkan/i, /apa yang.*kamu/i], document,'[role="button"],div,span');}
if (placeholder) {await naturalClick(placeholder);await delay(rnd(1200, 2000));}
// Step 2: Tunggu composer modal/textbox muncul
let composerBox = null;const composerSelectors = ['div[contenteditable="true"][aria-label*="What\'s on your mind"]','div[contenteditable="true"][aria-label*="Apa yang"]','div[contenteditable="true"][aria-placeholder*="What\'s on your mind"]','div[contenteditable="true"][aria-placeholder*="Apa yang"]','div[role="textbox"][contenteditable="true"]',];for (const sel of composerSelectors) {composerBox = document.querySelector(sel);if (composerBox) break;}
if (!composerBox) {try {composerBox = await waitFor(() => {for (const sel of composerSelectors) {const el = document.querySelector(sel);if (el) return el;}
return null;}, 7000);} catch {addLog('❌ Composer box tidak ditemukan. Pastikan di beranda Facebook.', 'error');return false;}
}
// Step 3: Ketik teks
composerBox.focus();await delay(300);const typed = await reactType(composerBox, text, true);if (!typed) { addLog('❌ Gagal mengetik di composer.', 'error'); return false; }
await delay(rnd(800, 1500));// Step 4: Klik tombol Post
const postPatterns = [/^post$/i, /^posting$/i, /^publikasikan$/i, /^share$/i, /^bagikan$/i];let postBtn = null;// Cari di dalam modal dialog dulu
const dialog = document.querySelector('[role="dialog"], [aria-modal="true"]');if (dialog) postBtn = findByText(postPatterns, dialog, '[role="button"],button');if (!postBtn) postBtn = findByText(postPatterns, document, '[role="button"],button');// Filter yang disabled
if (postBtn && postBtn.getAttribute('aria-disabled') === 'true') {addLog('⚠️ Tombol Post masih disabled — teks mungkin belum ter-detect. Mencoba ulang...', 'warn');await delay(800);// Re-trigger input event
composerBox.dispatchEvent(new Event('input', { bubbles: true }));await delay(500);postBtn = findByText(postPatterns, dialog || document, '[role="button"],button');}
if (!postBtn) { addLog('⚠️ Tombol Post tidak ditemukan — teks sudah diketik, klik Post manual.', 'warn'); return false; }
await naturalClick(postBtn);await delay(rnd(1500, 2500));addLog('✅ Status berhasil diposting!', 'success');return true;}
/* ══════════════════════════════════════════════════════════════
FEATURE 7 — CREATE TEXT STORY
══════════════════════════════════════════════════════════════ */
async function createTextStory(text) {addLog('Story: mencari tombol Create Story...', 'info');// Cari tombol Create Story
const storySelectors = ['a[href*="/stories/create"]','[aria-label="Create a story"]','[aria-label="Buat cerita"]','[aria-label*="Create story"]','[aria-label*="Buat story"]',];let storyBtn = null;for (const sel of storySelectors) {storyBtn = document.querySelector(sel);if (storyBtn) break;}
if (!storyBtn) {storyBtn = findByText([/create a story/i, /buat cerita/i, /create story/i], document,'[role="button"],a,div');}
if (!storyBtn) {// Coba dari stories tray (+ button)
storyBtn = document.querySelector('[data-pagelet="Stories"] [role="button"]:first-child, [data-testid="stories_tray"] [role="button"]:first-child');}
if (!storyBtn) { addLog('❌ Tombol Create Story tidak ditemukan. Pastikan di beranda FB.', 'error'); return; }
await naturalClick(storyBtn);await delay(rnd(2000, 3000));// Pilih "Create text story"
const textStoryBtn = findByText([/text story/i, /teks/i, /^Aa$/], document,'[role="button"],button,div,a') || document.querySelector('[data-testid="story_text_sticker"]');if (textStoryBtn) { await naturalClick(textStoryBtn); await delay(rnd(1200, 2000)); }
// Cari input area
let input = null;const inputSels = ['[contenteditable="true"][aria-label*="text" i]','[data-testid="story-text-input"]','[role="textbox"][contenteditable="true"]','[contenteditable="true"]','textarea',];for (const sel of inputSels) {input = document.querySelector(sel);if (input) break;}
if (!input) { addLog('❌ Input story tidak ditemukan.', 'error'); return; }
await reactType(input, text, true);await delay(rnd(800, 1200));// Klik Share/Post story
const shareBtn = findByText([/share to story/i, /bagikan ke cerita/i, /^share$/i, /^bagikan$/i, /^post$/i, /^publish$/i],document, '[role="button"],button'
) || document.querySelector('button[type="submit"]');if (shareBtn) {await naturalClick(shareBtn);await delay(2000);addLog('✅ Story berhasil dibuat!', 'success');} else {addLog('⚠️ Tombol Share Story tidak ditemukan.', 'warn');}
}
/* ══════════════════════════════════════════════════════════════
FEATURE 8 — AUTO SHARE POSTS
══════════════════════════════════════════════════════════════ */
async function shareNewsfeedPosts(count) {await scrollToLoadPosts(2);// Cari tombol Share di postingan
const shareBtns = Array.from(document.querySelectorAll('[aria-label="Send this to friends or post it on your profile."][role="button"],' +
'[aria-label*="Share"][role="button"],' +
'[aria-label*="Bagikan"][role="button"]'
)).filter((el) => el.closest('[role="article"]')).slice(0, count);// Fallback: text-based
if (!shareBtns.length) {const textBased = Array.from(document.querySelectorAll('[role="button"]'))
.filter((el) => /^share$|^bagikan$/i.test((el.innerText || '').trim())&& el.closest('[role="article"]')).slice(0, count);shareBtns.push(...textBased);}
addLog(`Share: ${shareBtns.length} postingan ditemukan.`, 'info');resetStats(shareBtns.length);let shared = 0;for (const btn of shareBtns) {if (_stopped) break;await naturalClick(btn);await delay(rnd(1000, 1800));// Pilih opsi Share — cari di dropdown/menu
let shareNow = null;try {shareNow = await waitFor(() => findByText([/share now/i, /sekarang/i, /share to news feed/i, /bagikan ke beranda/i, /share to your story/i],document, '[role="menuitem"],[role="option"],[role="button"]'
), 4000
);} catch {}
if (!shareNow) {// Direct share (langsung ada tombol Post)
shareNow = findByText([/^post$/i, /^bagikan$/i], document, '[role="button"],button');}
if (shareNow) {await naturalClick(shareNow);await delay(rnd(1500, 2500));shared++; incrStat('success');addLog(`✅ Share #${shared}`, 'success');} else {// Close dialog
const closeBtn = document.querySelector('[aria-label="Close"],[aria-label="Tutup"],[aria-label="Dismiss"]');if (closeBtn) await naturalClick(closeBtn);incrStat('error');addLog(`⚠️ Opsi Share tidak ditemukan.`, 'warn');}
updateStatus(`Share: ${shared}/${shareBtns.length}`, true);await humanDelay(2, 5);}
addLog(`🔄 Share selesai: ${shared}`, 'success');updateStatus(`Share selesai: ${shared}`, false);}
/* ══════════════════════════════════════════════════════════════
FEATURE 9 — AUTO DM / DIRECT MESSAGE
Buka profil → klik tombol Message → ketik di chat panel → kirim
══════════════════════════════════════════════════════════════ */
async function sendDirectMessage(profileUrl, text) {if (profileUrl) {const cur = location.href.replace(/\/$/, '');if (cur !== profileUrl.replace(/\/$/, '')) {addLog(`DM: Navigasi ke profil...`, 'info');window.location.href = profileUrl;await delay(rnd(3500, 5000));}
}
addLog(`DM: Mencari tombol Message...`, 'info');// Tombol Message di profil — multi-strategy
let msgBtn = null;const msgSelectors = ['[aria-label="Message"]','[aria-label="Kirim pesan"]','[aria-label="Pesan"]','[aria-label*="Send a message"]','a[href*="/messages/t/"]',];for (const sel of msgSelectors) {msgBtn = document.querySelector(sel);if (msgBtn) break;}
if (!msgBtn) {msgBtn = findByText([/^message$/i, /^pesan$/i, /^kirim pesan$/i, /^send message$/i],document, '[role="button"],button,a');}
if (!msgBtn) { addLog('❌ Tombol Message tidak ditemukan. Pastikan di halaman profil teman.', 'error'); return; }
await naturalClick(msgBtn);await delay(rnd(2000, 3500));// Tunggu panel chat / messenger muncul
let chatInput = null;const chatInputSels = ['div[contenteditable="true"][role="textbox"][aria-label*="Message"]','div[contenteditable="true"][aria-label*="Pesan"]','div[contenteditable="true"][data-testid*="mwc-compose-input"]','div[contenteditable="true"][aria-label*="message" i]','[data-testid="mwc-compose-input"]','div[role="textbox"][contenteditable="true"]',];try {chatInput = await waitFor(() => {for (const sel of chatInputSels) {const el = document.querySelector(sel);if (el) return el;}
return null;}, 8000);} catch {addLog('❌ Panel chat tidak terbuka atau input tidak ditemukan.', 'error');return;}
if (!chatInput) { addLog('❌ Input pesan tidak ditemukan.', 'error'); return; }
await reactType(chatInput, text, false);await delay(rnd(600, 1000));// Kirim pesan
let sendBtn = null;const sendSelectors = ['[aria-label="Press Enter to send"]','[aria-label="Send"][role="button"]','[aria-label="Kirim"][role="button"]','button[type="submit"]',];for (const sel of sendSelectors) {sendBtn = document.querySelector(sel);if (sendBtn) break;}
if (sendBtn) {await naturalClick(sendBtn);} else {pressEnter(chatInput);}
await delay(1000);addLog(`✅ Pesan terkirim!`, 'success');}
/* ══════════════════════════════════════════════════════════════
FEATURE 10 — AUTO WATCH VIDEO / REELS
══════════════════════════════════════════════════════════════ */
async function watchVideos(count, minSec, maxSec) {const isReels = /\/reels/i.test(location.href);addLog(`Watch: ${count} video | ${minSec}-${maxSec}s | Mode: ${isReels ? 'Reels' : 'Watch'}`, 'info');resetStats(count);let watched = 0;for (let i = 0; i < count; i++) {if (_stopped) break;await delay(1500);// Cari video terdekat dengan center layar
const videos = Array.from(document.querySelectorAll('video')).filter((v) => {const r = v.getBoundingClientRect();return r.width > 50 && r.height > 50 && r.top < window.innerHeight * 1.5;});if (!videos.length) {addLog(`⚠️ Video #${i+1}: tidak ada video terlihat — scroll dan coba lagi`, 'warn');incrStat('skip');window.scrollBy({ top: window.innerHeight, behavior: 'smooth' });await delay(2000);continue;}
// Pilih video paling di tengah
const midY = window.innerHeight / 2;const vid = videos.reduce((a, b) => {const da = Math.abs(a.getBoundingClientRect().top + a.getBoundingClientRect().height / 2 - midY);const db = Math.abs(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2 - midY);return da < db ? a : b;});vid.scrollIntoView({ behavior: 'smooth', block: 'center' });await delay(rnd(500, 1000));// Play video
if (vid.paused) {try { await vid.play(); } catch {}
await delay(300);if (vid.paused) {// Coba klik tombol play
vid.click();await delay(500);const playBtn = vid.closest('[data-testid*="video"]')?.querySelector('[aria-label*="Play" i]');if (playBtn) await naturalClick(playBtn);}
}
// Unmute jika muted
if (vid.muted) {try { vid.muted = false; } catch {}
const muteBtn = document.querySelector('[aria-label*="Unmute" i],[aria-label*="Suarakan" i]');if (muteBtn) await naturalClick(muteBtn);}
const watchMs = rnd(minSec, maxSec) * 1000;addLog(`▶ Video #${i+1}: menonton ${(watchMs/1000).toFixed(0)}s...`, 'info');updateStatus(`Menonton video ${i+1}/${count}...`, true);// Tonton dengan interupsi jika di-stop
let elapsed = 0;while (elapsed < watchMs && !_stopped) {await delay(500); elapsed += 500;// Occasional scroll saat menonton (simulasi manusia)
if (elapsed % 10000 === 0 && Math.random() > 0.5) {window.scrollBy({ top: rnd(-20, 20), behavior: 'smooth' });}
}
if (_stopped) break;watched++; incrStat('success');addLog(`✅ Video #${watched} selesai.`, 'success');// Scroll ke video berikutnya
const scrollAmount = isReels ? window.innerHeight : rnd(350, 550);window.scrollBy({ top: scrollAmount, behavior: 'smooth' });await delay(rnd(1200, 2500));}
addLog(`▶️ Watch selesai: ${watched} video.`, 'success');updateStatus(`Watch selesai: ${watched} video`, false);}
/* ══════════════════════════════════════════════════════════════
FEATURE 11 — AUTO UNFOLLOW
Cari tombol Following → klik → konfirmasi di dropdown
══════════════════════════════════════════════════════════════ */
async function unfollowUsers(limit, delayMin, delayMax) {const followingPatterns = [/^following$/i, /^mengikuti$/i];const allBtns = Array.from(document.querySelectorAll('div[role="button"],span[role="button"],button,[aria-label="Following"],[aria-label="Mengikuti"]'
)).filter((el) => {const t = (el.innerText || el.textContent || '').trim();const lbl = (el.getAttribute('aria-label') || '').trim();return followingPatterns.some((p) => p.test(t) || p.test(lbl));}).slice(0, limit);addLog(`Unfollow: ${allBtns.length} tombol Following ditemukan.`, 'info');resetStats(allBtns.length);let n = 0;for (const btn of allBtns) {if (_stopped) break;await naturalClick(btn);await delay(rnd(600, 1000));// Tunggu dropdown/dialog konfirmasi
let confirmBtn = null;try {confirmBtn = await waitFor(() =>
findByText([/^unfollow$/i, /^berhenti mengikuti$/i, /^confirm$/i, /^konfirmasi$/i],document, '[role="menuitem"],[role="option"],[role="button"],button'
), 4000
);} catch {}
if (confirmBtn) {await naturalClick(confirmBtn);n++; incrStat('success');addLog(`✅ Unfollow #${n}`, 'success');} else {// Coba klik "Unfollow" di dalam menu popup yang mungkin sudah terbuka
const menu = document.querySelector('[role="menu"],[role="listbox"]');if (menu) {const unfBtn = findByText([/unfollow/i, /berhenti/i], menu, '[role="menuitem"],button,[role="option"]');if (unfBtn) { await naturalClick(unfBtn); n++; incrStat('success'); addLog(`✅ Unfollow #${n}`, 'success'); }
else { incrStat('error'); addLog('⚠️ Konfirmasi unfollow tidak ditemukan.', 'warn'); }
} else {incrStat('error');}
}
updateStatus(`Unfollow: ${n}/${allBtns.length}`, true);await humanDelay(delayMin, delayMax);}
addLog(`🔕 Unfollow selesai: ${n}`, 'success');updateStatus(`Unfollow selesai: ${n}`, false);}
/* ══════════════════════════════════════════════════════════════
FEATURE: AUTO FOLLOW USER PROFILES
══════════════════════════════════════════════════════════════ */
async function autoFollowUsers(limit,delayMin,delayMax){const followPats=[/^follow$/i,/^ikuti$/i,/^follow back$/i,/^ikuti balik$/i,/^add friend$/i];const allBtns=Array.from(document.querySelectorAll('div[role="button"],span[role="button"],button')).filter(el=>{const t=(el.innerText||el.textContent||'').trim();const lbl=el.getAttribute('aria-label')||'';return followPats.some(p=>p.test(t)||p.test(lbl));}).slice(0,limit);addLog(`Follow: ${allBtns.length} tombol Follow ditemukan di halaman ini.`,'info');if(!allBtns.length){addLog('⚠️ Tidak ada tombol Follow terlihat. Scroll ke halaman yang berisi daftar pengguna.','warn');return;}resetStats(allBtns.length);let n=0;for(const btn of allBtns){if(_stopped)break;await naturalClick(btn);await delay(rnd(400,800));n++;incrStat('success');addLog(`✅ Follow #${n}`,'success');updateStatus(`Follow: ${n}/${allBtns.length}`,true);await humanDelay(delayMin,delayMax);}addLog(`✅ Follow selesai: ${n}`,'success');updateStatus(`Follow selesai: ${n}`,false);}
/* ══════════════════════════════════════════════════════════════
FEATURE 12 — GROUP ACTIONS
══════════════════════════════════════════════════════════════ */
async function joinGroup() {addLog('Grup: mencari tombol Join...', 'info');await delay(1000);let btn = null;for (const sel of ['[aria-label="Join group"]','[aria-label="Bergabung dengan grup"]','[aria-label*="Join"]']) {btn = document.querySelector(sel); if (btn) break;}
if (!btn) btn = findByText([/^join group$/i, /^bergabung$/i, /^join$/i, /^gabung$/i], document, '[role="button"],button');if (!btn) { addLog('❌ Tombol Join tidak ditemukan atau sudah bergabung.', 'error'); return; }
await naturalClick(btn);await delay(rnd(1500, 2500));// Konfirmasi jika ada dialog
const confirmBtn = findByText([/^join$/i, /^bergabung$/i, /^confirm$/i], document, '[role="button"],button');if (confirmBtn) { await naturalClick(confirmBtn); await delay(1000); }
addLog('✅ Bergabung ke grup berhasil.', 'success');}
async function leaveGroup() {addLog('Grup: mencari tombol Joined/Member...', 'info');await delay(1000);// Klik tombol "Joined" / "Member" / "Anggota"
const joinedBtn = findByText([/^joined$/i, /^anggota$/i, /^sudah bergabung$/i, /^member$/i],document, '[role="button"],button');if (joinedBtn) { await naturalClick(joinedBtn); await delay(rnd(700, 1200)); }
// Cari opsi Leave di dropdown
let leaveBtn = null;try {leaveBtn = await waitFor(() =>
findByText([/leave group/i, /keluar dari grup/i, /tinggalkan grup/i, /^leave$/i],document, '[role="menuitem"],[role="option"],[role="button"]'), 4000
);} catch {}
if (!leaveBtn) { addLog('❌ Opsi Leave Group tidak ditemukan.', 'error'); return; }
await naturalClick(leaveBtn);await delay(1000);// Konfirmasi leave
const confirmBtn = findByText([/^confirm$/i, /^leave$/i, /^ya$/i, /^keluar$/i, /^ok$/i],document, '[role="button"],button');if (confirmBtn) { await naturalClick(confirmBtn); await delay(1000); }
addLog('✅ Keluar dari grup berhasil.', 'success');}
async function postToGroup(text) {addLog('Grup: membuka composer posting...', 'info');await delay(1000);// Klik kotak "Write something"
let postBox = null;const boxSelectors = ['[data-testid="group-composer-entry-point"]','[aria-label*="Write something" i]','[aria-label*="Tulis sesuatu" i]','[aria-placeholder*="Write something" i]','[aria-placeholder*="Tulis sesuatu" i]',];for (const sel of boxSelectors) { postBox = document.querySelector(sel); if (postBox) break; }
if (!postBox) postBox = findByText([/write something/i, /tulis sesuatu/i], document, '[role="button"],div');if (!postBox) { addLog('❌ Kotak posting grup tidak ditemukan. Pastikan di halaman grup.', 'error'); return; }
await naturalClick(postBox);await delay(rnd(1200, 2000));// Cari input yang muncul
let input = null;try {input = await waitFor(() => {const sels = ['div[contenteditable="true"][role="textbox"]','[data-testid="composer-rich-text-editor"]','div[contenteditable="true"][aria-label*="group" i]','div[contenteditable="true"]',];for (const s of sels) { const el = document.querySelector(s); if (el) return el; }
return null;}, 7000);} catch { addLog('❌ Input teks tidak ditemukan.', 'error'); return; }
await reactType(input, text, true);await delay(rnd(800, 1200));// Klik Post
const dialog = document.querySelector('[role="dialog"],[aria-modal="true"]');const postBtn = findByText([/^post$/i, /^bagikan$/i, /^publish$/i], dialog || document, 'button,[role="button"]');if (!postBtn || postBtn.getAttribute('aria-disabled') === 'true') {addLog('⚠️ Tombol Post tidak aktif atau tidak ditemukan.', 'warn'); return;}
await naturalClick(postBtn);await delay(2000);addLog('✅ Posting ke grup berhasil!', 'success');}
/* ══════════════════════════════════════════════════════════════
FEATURE 13 — PAGE ACTIONS
══════════════════════════════════════════════════════════════ */
async function likeFollowPage() {await delay(1000);let btn = null;const selectors = ['[aria-label="Like this Page"][role="button"]','[aria-label="Like Page"][role="button"]','[aria-label="Suka halaman ini"][role="button"]','[aria-label*="Follow"][role="button"]','[aria-label*="Ikuti"][role="button"]',];for (const sel of selectors) { btn = document.querySelector(sel); if (btn) break; }
if (!btn) btn = findByText([/^like$/i, /^suka$/i, /^follow$/i, /^ikuti$/i, /^like page$/i],document, '[role="button"],button');if (!btn) { addLog('❌ Tombol Like/Follow halaman tidak ditemukan atau sudah disukai.', 'error'); return; }
await naturalClick(btn);await delay(1500);addLog('✅ Halaman berhasil disukai/diikuti!', 'success');}
async function postToPage(text) {addLog('Halaman: membuka composer...', 'info');await delay(1000);let postBox = null;const selectors = ['[aria-label*="Write something" i]','[aria-label*="Tulis sesuatu" i]','[aria-placeholder*="Write something" i]','[aria-placeholder*="Tulis" i]',];for (const sel of selectors) {const els = document.querySelectorAll(sel);for (const el of els) {if (/write|tulis/i.test(el.textContent || el.getAttribute('aria-label') || '')) {postBox = el; break;}
}
if (postBox) break;}
if (!postBox) postBox = findByText([/write something/i, /tulis sesuatu/i], document, '[role="button"],div,span');if (!postBox) { addLog('❌ Kotak posting halaman tidak ditemukan.', 'error'); return; }
await naturalClick(postBox);await delay(rnd(1200, 2000));let input = null;try {input = await waitFor('div[contenteditable="true"][role="textbox"], div[contenteditable="true"]', 7000);} catch { addLog('❌ Input teks tidak ditemukan.', 'error'); return; }
await reactType(input, text, true);await delay(rnd(800, 1200));const dialog = document.querySelector('[role="dialog"],[aria-modal="true"]');const postBtn = findByText([/^post$/i, /^bagikan$/i], dialog || document, 'button,[role="button"]');if (!postBtn) { addLog('❌ Tombol Post tidak ditemukan.', 'error'); return; }
await naturalClick(postBtn);await delay(2000);addLog('✅ Posting ke halaman berhasil!', 'success');}
async function inviteFriendsToPage(limit) {addLog('Halaman: mencari tombol Invite Friends...', 'info');await delay(1000);let invBtn = findByText([/invite friends/i, /undang teman/i, /invite/i],document, '[role="button"],button,a');if (!invBtn) { addLog('❌ Tombol Invite Friends tidak ditemukan.', 'error'); return; }
await naturalClick(invBtn);await delay(rnd(2000, 3000));// Klik tombol invite di dalam dialog
let btns = [];try {await waitFor('[role="dialog"]', 5000);btns = Array.from(document.querySelectorAll('[role="dialog"] [aria-label*="Invite" i],[role="dialog"] [aria-label*="Undang" i]'
)).filter((el) => el.tagName === 'BUTTON' || el.getAttribute('role') === 'button').slice(0, limit);} catch {}
let invited = 0;for (const btn of btns) {if (_stopped) break;await naturalClick(btn); invited++;await delay(rnd(400, 800));}
addLog(`✅ Undang ${invited} teman ke halaman.`, 'success');}
/* ══════════════════════════════════════════════════════════════
FEATURE 14 — BIRTHDAY WISHER
══════════════════════════════════════════════════════════════ */
function detectBirthdays() {const keywords = ['birthday', 'ulang tahun', 'hbd', 'berulang tahun'];const bodyText = (document.body?.innerText || '').toLowerCase();const hasBd = keywords.some((k) => bodyText.includes(k));if (!hasBd) return { hasBirthday: false, friends: [] };// Cari link profil teman yang ulang tahun
const friends = [];const links = Array.from(document.querySelectorAll('a[href*="facebook.com"], a[href^="/"]'))
.filter((a) => {const parent = (a.closest('div')?.innerText || '').toLowerCase();return parent.includes('birthday') || parent.includes('ulang tahun');});links.slice(0, 10).forEach((link) => {const name = (link.innerText || link.textContent || '').trim();const href = link.href;if (name && name.length > 1 && name.length < 70 && href.includes('facebook.com')&& !href.includes('events') && !friends.some((f) => f.name === name)) {friends.push({ name, href });}
});return { hasBirthday: true, friends };}
async function sendBirthdayWishes(wish) {const { hasBirthday, friends } = detectBirthdays();if (!hasBirthday) {addLog('ℹ️ Tidak ada notifikasi ulang tahun terdeteksi hari ini.', 'warn');return;}
addLog(`🎂 ${friends.length} teman ulang tahun ditemukan.`, 'info');if (!friends.length) {// Tidak ada link spesifik, post ke timeline sendiri
addLog('Tidak ada link profil ditemukan — kirim ucapan sebagai status.', 'warn');await postStatus(wish);return;}
for (const friend of friends) {if (_stopped) break;addLog(`→ Mengirim ucapan ke: ${friend.name}`, 'info');window.location.href = friend.href;await delay(rnd(3000, 5000));await postStatus(wish);await delay(rnd(2000, 3000));}
addLog(`🎂 Ucapan ulang tahun selesai dikirim!`, 'success');}
/* ══════════════════════════════════════════════════════════════
FEATURE 15 — FILL PROFILE INFO
React-aware field filling dengan multiple selector strategy
══════════════════════════════════════════════════════════════ */
async function fillProfileInfo(profile) {addLog('Profil: mengisi field...', 'info');let filled = 0;const fieldMap = [{key: 'currentCity',sels: ['[placeholder*="City"]','[placeholder*="Kota"]','[placeholder*="Current city"]','input[name*="city"]'],label: /city|kota/i,},{key: 'hometown',sels: ['[placeholder*="Hometown"]','[placeholder*="Kampung"]','[placeholder*="hometown"]','input[name*="hometown"]'],label: /hometown|kampung halaman/i,},{key: 'workplace',sels: ['[placeholder*="Employer"]','[placeholder*="Perusahaan"]','[placeholder*="Company"]','input[name*="employer"]'],label: /employer|perusahaan|company|workplace/i,},{key: 'workPosition',sels: ['[placeholder*="Position"]','[placeholder*="Jabatan"]','[placeholder*="Job title"]','input[name*="position"]'],label: /position|jabatan|title/i,},{key: 'university',sels: ['[placeholder*="School"]','[placeholder*="University"]','[placeholder*="Sekolah"]','input[name*="school"]'],label: /school|university|college|sekolah|universitas/i,},];for (const field of fieldMap) {const value = profile[field.key];if (!value) continue;let el = null;// Try direct selectors
for (const sel of field.sels) {el = document.querySelector(sel);if (el) break;}
// Fallback: find by label
if (!el) {const labels = Array.from(document.querySelectorAll('label,input,textarea'));for (const lab of labels) {const text = lab.placeholder || lab.textContent || lab.getAttribute('aria-label') || '';if (field.label.test(text)) {el = lab.tagName === 'LABEL'? (document.getElementById(lab.htmlFor) || lab.nextElementSibling): lab;break;}
}
}
if (!el) {addLog(`⚠️ Field ${field.key} tidak ditemukan.`, 'warn');continue;}
// Fill menggunakan React-aware setter
el.focus();await delay(200);if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {// React native setter
const proto = el.tagName === 'INPUT' ? HTMLInputElement : HTMLTextAreaElement;const setter = Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set;if (setter) {setter.call(el, value);} else {el.value = value;}
el.dispatchEvent(new Event('input', { bubbles: true }));el.dispatchEvent(new Event('change', { bubbles: true }));// Also try execCommand
document.execCommand('selectAll', false, null);document.execCommand('insertText', false, value);} else if (el.contentEditable === 'true') {await reactType(el, value, true);}
filled++;addLog(`✅ ${field.key}: ${value}`, 'success');await delay(rnd(300, 600));}
if (!filled) {addLog('⚠️ Tidak ada field yang ditemukan. Pastikan di halaman Edit Profil Facebook.', 'warn');} else {addLog(`✅ Profil berhasil diisi: ${filled} field.`, 'success');// Cari tombol Save/Simpan
const saveBtn = findByText([/^save$/i, /^simpan$/i, /^update info$/i], document, 'button,[role="button"]');if (saveBtn) {await delay(500);await naturalClick(saveBtn);addLog('✅ Perubahan profil disimpan.', 'success');}
}
}
/* ══════════════════════════════════════════════════════════════
FEATURE 16 — HUMAN SCROLL
Natural scroll dengan variasi kecepatan dan arah
══════════════════════════════════════════════════════════════ */
async function humanScrollLoop(times) {addLog(`Scroll: ${times}x natural scroll dimulai.`, 'info');let i = 0;while (i < times && !_stopped) {// Variasi: kadang scroll up sedikit (seperti manusia membaca)
const goUp = Math.random() < 0.15 && i > 0;const amount = goUp ? -rnd(50, 150) : rnd(250, 700);const speed = Math.random() < 0.3 ? 'auto' : 'smooth';window.scrollBy({ top: amount, behavior: speed });updateStatus(`Scroll ${i+1}/${times}...`, true);// Waktu baca bervariasi
const readTime = rnd(1000, 3500);await delay(readTime);if (!goUp) i++;}
addLog(`✅ Scroll selesai.`, 'success');updateStatus('Scroll selesai.', false);}
/** Scroll untuk load postingan sebelum Like/Comment */
async function scrollToLoadPosts(times = 3) {for (let i = 0; i < times; i++) {window.scrollBy({ top: rnd(300, 600), behavior: 'smooth' });await delay(rnd(1000, 2000));}
window.scrollTo({ top: 0, behavior: 'smooth' });await delay(800);}
/* ══════════════════════════════════════════════════════════════
ALERT SOUND (CAPTCHA)
══════════════════════════════════════════════════════════════ */
function playAlert() {try {const ctx = new (window.AudioContext || window.webkitAudioContext)();const seq = [880, 440, 880, 440, 660, 440];seq.forEach((freq, i) => {const osc = ctx.createOscillator();const g = ctx.createGain();osc.connect(g); g.connect(ctx.destination);osc.type = 'square';const t = ctx.currentTime + i * 0.28;osc.frequency.setValueAtTime(freq, t);g.gain.setValueAtTime(0.35, t);g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);osc.start(t); osc.stop(t + 0.25);});} catch {}
}
/* ══════════════════════════════════════════════════════════════
ACCOUNT INFO
══════════════════════════════════════════════════════════════ */
function getAccountInfo() {const info = { name: '', avatar: '', uid: '', connected: false };const m = document.cookie.match(/c_user=(\d+)/);if (m) { info.uid = m[1]; info.connected = true; }
// Avatar dari nav
for (const sel of ['[aria-label="Your profile"]','[aria-label="Profil Anda"]','[data-testid="blue_bar_profile_link"]']) {const el = document.querySelector(sel);if (!el) continue;const img = el.querySelector('img');if (img) info.avatar = img.src;const link = el.tagName === 'A' ? el : el.closest('a');if (link?.href) {const idMatch = link.href.match(/profile\.php\?id=(\d+)/);if (idMatch) info.uid = info.uid || idMatch[1];}
info.connected = true;break;}
// Nama dari OG meta
const og = document.querySelector('meta[property="og:title"]');if (og?.content && og.content !== 'Facebook' && og.content.length < 80) info.name = og.content;// Fallback: scan nav spans
if (!info.name) {const nav = document.querySelector('[role="banner"],nav,header');if (nav) {const sp = Array.from(nav.querySelectorAll('span')).find((s) => {const t = (s.innerText || '').trim();return t.length > 2 && t.length < 50 &&!/^\d+$/.test(t) &&!/^(Like|Suka|Comment|Share|Home|Beranda|Watch|Menu|Groups|Marketplace|Friends|Pesan|Notifikasi)$/i.test(t);});if (sp) info.name = sp.innerText.trim();}
}
if (!info.name && info.uid) info.name = 'UID ' + info.uid;return info;}
/* ══════════════════════════════════════════════════════════════
FEATURE: CARI FB ID (BATCH URL → UID)
══════════════════════════════════════════════════════════════ */
async function findFbIdBatch(rawUrls){const urls=rawUrls.filter(Boolean);if(!urls.length){addLog('❌ Tidak ada URL target.','error');return;}resetStats(urls.length);addLog(`Cari FB ID: ${urls.length} URL target...`,'info');const results=[];for(let i=0;i<urls.length;i++){if(_stopped)break;const url=urls[i].trim();addLog(`→ [${i+1}/${urls.length}] ${url.slice(0,60)}`,'info');let uid=extractUIDFromURL(url);if(!uid){const popup=window.open(url,'fbahp_id_popup','width=900,height=600,menubar=no,toolbar=no');if(!popup){addLog('⚠️ Popup diblokir! Aktifkan popup Facebook di browser.','error');_stopped=true;break;}await delay(rnd(3000,5000));let lw=0;try{while(popup.document.readyState!=='complete'&&lw<12000){await delay(500);lw+=500;}}catch{}try{uid=await extractUIDFromPopup(popup,url);}catch{}try{if(!popup.closed)popup.close();}catch{}await delay(500);}if(uid){results.push(`${uid}  ←  ${url}`);incrStat('success');addLog(`✅ FB ID: ${uid}`,'success');}else{results.push(`(tidak ditemukan)  ←  ${url}`);incrStat('error');addLog('⚠️ ID tidak ditemukan untuk URL ini','warn');}if(i<urls.length-1)await humanDelay(3,7);}addLog('═══ HASIL CARI FB ID ═══','start');results.forEach(r=>addLog(r,'success'));addLog(`Selesai: ${_stats.success}/${urls.length} ID ditemukan. Lihat tab Log untuk copy.`,'success');updateStatus(`Selesai: ${_stats.success} ID ditemukan`,false);}
/* ══════════════════════════════════════════════════════════════
UI — CSS (Dark Theme, Facebook-inspired)
══════════════════════════════════════════════════════════════ */
const CSS = `
#fbahp-root {all:initial;position:fixed; top:52px; right:14px;width:400px; max-height:93vh;background:#18191a; color:#e4e6eb;border-radius:14px;box-shadow:0 12px 48px rgba(0,0,0,.80), 0 0 0 1px rgba(255,255,255,.06);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px; z-index:2147483647;display:flex; flex-direction:column; overflow:hidden;}
#fbahp-root *{box-sizing:border-box;margin:0;padding:0;font-family:inherit}
/* Header */
#fbahp-hdr{background:linear-gradient(135deg,#1877f2 0%,#0a5dc2 100%);padding:10px 14px; display:flex; align-items:center;justify-content:space-between; cursor:move; user-select:none; flex-shrink:0;}
.fbahp-logo{font-weight:800;font-size:14px;color:#fff;display:flex;align-items:center;gap:7px}
.fbahp-ver{font-size:10px;background:rgba(255,255,255,.18);color:#fff;padding:2px 7px;border-radius:8px;margin-left:4px}
#fbahp-close{background:none;border:none;color:rgba(255,255,255,.85);font-size:22px;cursor:pointer;line-height:1;padding:0 4px;transition:color .15s}
#fbahp-close:hover{color:#fff}
/* Account bar */
#fbahp-acct{background:#1c1e1f; padding:7px 14px;display:flex;align-items:center;gap:9px;border-bottom:1px solid #2d2e2f; flex-shrink:0;}
#fbahp-ava{width:30px;height:30px;border-radius:50%;object-fit:cover;background:#3a3b3c;flex-shrink:0}
.fbahp-acct-name{font-weight:600;color:#e4e6eb;font-size:12px}
.fbahp-acct-uid{color:#8a8d91;font-size:11px}
/* Status bar */
#fbahp-sbar{padding:5px 14px; background:#1c1e1f;border-bottom:1px solid #2d2e2f;display:flex; align-items:center; gap:6px; flex-shrink:0;}
.fbahp-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;flex-shrink:0;transition:background .3s}
.fbahp-dot.running{background:#facc15;animation:fbahp-pulse .7s ease-in-out infinite}
@keyframes fbahp-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.85)}}
#fbahp-status-text{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#b0b3b8}
#fbahp-statbar{font-size:11px;color:#8a8d91;flex-shrink:0}
#fbahp-stop{background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 9px;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0}
#fbahp-stop:hover{background:#dc2626}
/* Tabs */
#fbahp-tabs{display:flex; background:#242526;border-bottom:1px solid #2d2e2f; overflow-x:auto;scrollbar-width:none; flex-shrink:0;}
#fbahp-tabs::-webkit-scrollbar{display:none}
.ftab{flex-shrink:0; padding:7px 10px; cursor:pointer;color:#8a8d91; font-size:11.5px;border-bottom:2px solid transparent; white-space:nowrap;transition:color .15s,border-color .15s; position:relative;}
.ftab:hover{color:#c2c5cb}
.ftab.active{color:#1877f2;border-bottom-color:#1877f2;font-weight:600}
.fnew{display:inline-block;background:#7c3aed;color:#fff;font-size:9px;font-weight:700;padding:1px 4px;border-radius:3px;margin-left:3px;vertical-align:middle}
/* Body */
#fbahp-body{overflow-y:auto; flex:1; padding:13px 14px;scrollbar-width:thin; scrollbar-color:#3a3b3c #18191a;}
#fbahp-body::-webkit-scrollbar{width:4px}
#fbahp-body::-webkit-scrollbar-thumb{background:#3a3b3c;border-radius:4px}
.fpage{display:none}
.fpage.active{display:block}
/* Form */
.fsec{margin-bottom:13px}
.flbl{display:block;color:#9ca3af;font-size:10.5px;font-weight:600;margin-bottom:5px;text-transform:uppercase;letter-spacing:.5px}
.finput,.ftarea,.fsel{width:100%;background:#2d2e2f;border:1px solid #3a3b3c;border-radius:7px;color:#e4e6eb;padding:7px 10px;font-size:13px;outline:none;transition:border-color .15s;}
.finput:focus,.ftarea:focus{border-color:#1877f2;background:#2d3748}
.ftarea{resize:vertical;min-height:80px;line-height:1.5}
.frow{display:flex;gap:8px}
.frow>div{flex:1;min-width:0}
.fhr{border:none;border-top:1px solid #2d2e2f;margin:11px 0}
.fhint{font-size:11px;color:#6b7280;margin-top:5px;line-height:1.6}
.fhint a{color:#60a5fa}
/* Buttons */
.fbtn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:8px 14px;border-radius:8px;border:none;font-size:13px;font-weight:600;cursor:pointer;transition:opacity .15s,transform .1s;text-decoration:none;}
.fbtn:hover{opacity:.86}
.fbtn:active{transform:scale(.97)}
.fbtn:disabled{opacity:.4;cursor:not-allowed;transform:none}
.fp{background:#1877f2;color:#fff;width:100%;margin-top:7px}
.fd{background:#ef4444;color:#fff}
.fg{background:#16a34a;color:#fff}
.fo{background:#d97706;color:#fff}
.fv{background:#7c3aed;color:#fff}
.fi{background:#0284c7;color:#fff}
.fsm{padding:5px 10px;font-size:12px;width:auto!important;margin-top:0}
.fgrp{display:flex;gap:7px;flex-wrap:wrap;margin-top:7px}
/* Log */
#fbahp-log-box{background:#0d0d0e;border-radius:7px;padding:8px;font-family:'Consolas','Courier New',monospace;font-size:11px;max-height:280px;overflow-y:auto;border:1px solid #2d2e2f;scrollbar-width:thin;}
#fbahp-log-box::-webkit-scrollbar{width:3px}
#fbahp-log-box::-webkit-scrollbar-thumb{background:#3a3b3c;border-radius:3px}
.fll{padding:2px 0;border-bottom:1px solid #151516;line-height:1.55;word-break:break-all}
.fll.success{color:#4ade80}.fll.error{color:#f87171}
.fll.warn{color:#facc15}.fll.skip{color:#94a3b8}
.fll.start{color:#60a5fa}.fll.info{color:#d1d5db}
.flt{color:#4b5563;margin-right:3px}
`;/* ══════════════════════════════════════════════════════════════
UI — HTML
══════════════════════════════════════════════════════════════ */
const HTML = `
<div id="fbahp-hdr">
<div class="fbahp-logo">
🤖 FB Auto Helper Pro
<span class="fbahp-ver">v3.6 Full</span>
</div>
<button id="fbahp-close" title="Tutup panel">×</button>
</div>
<div id="fbahp-acct">
<img id="fbahp-ava" src="" onerror="this.style.display='none'" alt="">
<div>
<div class="fbahp-acct-name" id="fbahp-acct-name">Mendeteksi akun...</div>
<div class="fbahp-acct-uid" id="fbahp-acct-uid"></div>
</div>
</div>
<div id="fbahp-sbar">
<div class="fbahp-dot" id="fbahp-dot"></div>
<span id="fbahp-status-text">Siap.</span>
<span id="fbahp-statbar"></span>
<button id="fbahp-stop" title="Hentikan proses">⛔ Stop</button>
</div>
<div id="fbahp-tabs">
<div class="ftab active" data-tab="add">➕ Add Teman</div>
<div class="ftab" data-tab="confirm">✅ Konfirmasi</div>
<div class="ftab" data-tab="cancel">🚫 Batalkan<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="like">👍 Like</div>
<div class="ftab" data-tab="likeid">🎯 Like Post<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="comment">💬 Komentar</div>
<div class="ftab" data-tab="reply">↩️ Reply</div>
<div class="ftab" data-tab="post">📝 Status</div>
<div class="ftab" data-tab="story">📸 Story<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="share">🔄 Share<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="dm">✉️ DM<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="watch">▶️ Watch<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="unfollow">🔕 Unfollow</div>
<div class="ftab" data-tab="follow">➕ Follow<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="findid">🔍 Cari ID<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="group">👥 Grup</div>
<div class="ftab" data-tab="page">📢 Halaman</div>
<div class="ftab" data-tab="birthday">🎂 Ultah<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="profile">👤 Profil<span class="fnew">NEW</span></div>
<div class="ftab" data-tab="scroll">🖱️ Scroll</div>
<div class="ftab" data-tab="log">📋 Log<span id="fbahp-log-badge" style="display:none;background:#ef4444;color:#fff;font-size:9px;padding:1px 4px;border-radius:8px;margin-left:3px"></span></div>
</div>
<div id="fbahp-body">
<!-- ══ ADD FRIEND ════════════════════════════════════════ -->
<div class="fpage active" data-page="add">
<div class="fsec">
<label class="flbl">📋 Daftar URL Profil Target (1 per baris)</label>
<textarea class="ftarea" id="add-targets" style="min-height:130px"
placeholder="https://www.facebook.com/profile.php?id=100000123456789&#10;https://www.facebook.com/username.example&#10;https://fb.com/another.user"></textarea>
<p class="fhint">Paste URL profil Facebook, satu per baris. Script akan buka tiap profil, cek status hubungan, dan kirim permintaan jika belum berteman. CAPTCHA auto-pause + bunyi peringatan.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Delay Min (detik)</label>
<input class="finput" id="add-dmin" type="number" value="15" min="5" max="300">
</div>
<div>
<label class="flbl">Delay Max (detik)</label>
<input class="finput" id="add-dmax" type="number" value="35" min="5" max="600">
</div>
</div>
<p class="fhint" style="margin-bottom:6px">⚠️ Delay direkomendasikan min 15-30 detik untuk menghindari rate limit Facebook.</p>
<button class="fbtn fp" id="add-btn">▶ Mulai Auto Add Friend</button>
</div>
<!-- ══ KONFIRMASI ═════════════════════════════════════════ -->
<div class="fpage" data-page="confirm">
<div class="fsec">
<p class="fhint">Buka halaman: <strong>facebook.com/friends/requests</strong><br>
Scroll halaman agar semua permintaan ter-load, lalu klik tombol di bawah.</p>
</div>
<div class="fsec">
<label class="flbl">Maks. Konfirmasi</label>
<input class="finput" id="confirm-limit" type="number" value="30" min="1" max="500">
</div>
<button class="fbtn fp" id="confirm-btn">✅ Konfirmasi Semua Permintaan</button>
</div>
<!-- ══ BATALKAN PERMINTAAN ════════════════════════════════ -->
<div class="fpage" data-page="cancel">
<div class="fsec">
<p class="fhint">Buka halaman: <strong>facebook.com/friends/sent</strong> atau halaman yang menampilkan tombol "Cancel Request" / "Batalkan Permintaan".<br>Scroll agar semua permintaan ter-load, lalu klik tombol di bawah.</p>
</div>
<div class="fsec">
<label class="flbl">Maks. Dibatalkan</label>
<input class="finput" id="cancel-limit" type="number" value="20" min="1" max="500">
</div>
<button class="fbtn fd" id="cancel-btn">🚫 Batalkan Semua Permintaan Terkirim</button>
</div>
<!-- ══ LIKE ═══════════════════════════════════════════════ -->
<div class="fpage" data-page="like">
<div class="fsec">
<p class="fhint">Buka beranda FB. Script akan scroll otomatis untuk load konten, lalu like postingan yang muncul. Postingan yang sudah di-like akan diskip.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Jumlah Like</label>
<input class="finput" id="like-count" type="number" value="10" min="1" max="100">
</div>
<div>
<label class="flbl">Delay Min (dtk)</label>
<input class="finput" id="like-dmin" type="number" value="2" min="1" max="30">
</div>
<div>
<label class="flbl">Delay Max (dtk)</label>
<input class="finput" id="like-dmax" type="number" value="6" min="1" max="60">
</div>
</div>
<button class="fbtn fp" id="like-btn">👍 Mulai Auto Like</button>
</div>
<!-- ══ LIKE POST TERTENTU ══════════════════════════════════ -->
<div class="fpage" data-page="likeid">
<div class="fsec">
<p class="fhint">Like satu postingan Facebook berdasarkan URL. Script akan membuka halaman post tersebut dan klik Like.</p>
</div>
<div class="fsec">
<label class="flbl">URL Post Facebook</label>
<input class="finput" id="likeid-url" type="url" placeholder="https://www.facebook.com/permalink.php?story_fbid=...">
</div>
<button class="fbtn fp" id="likeid-btn">🎯 Like Post Ini</button>
</div>
<!-- ══ KOMENTAR ═══════════════════════════════════════════ -->
<div class="fpage" data-page="comment">
<div class="fsec">
<label class="flbl">Template Komentar (1 per baris)</label>
<textarea class="ftarea" id="comment-tpl"
placeholder="Mantap! 👍&#10;Keren banget! 🔥&#10;Setuju banget! 💯&#10;Thanks for sharing! 😊&#10;Inspiratif sekali! ✨&#10;Luar biasa! 🙌"></textarea>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Jumlah Post</label>
<input class="finput" id="comment-count" type="number" value="5" min="1" max="50">
</div>
<div>
<label class="flbl">Delay Min (dtk)</label>
<input class="finput" id="comment-dmin" type="number" value="10" min="3" max="120">
</div>
<div>
<label class="flbl">Delay Max (dtk)</label>
<input class="finput" id="comment-dmax" type="number" value="20" min="3" max="300">
</div>
</div>
<button class="fbtn fp" id="comment-btn">💬 Mulai Auto Komentar</button>
</div>
<!-- ══ REPLY ══════════════════════════════════════════════ -->
<div class="fpage" data-page="reply">
<div class="fsec">
<p class="fhint">Buka postingan yang ada komentarnya. Script akan klik Reply dan balas tiap komentar dengan template acak.</p>
</div>
<div class="fsec">
<label class="flbl">Template Balasan (1 per baris, kosong = default)</label>
<textarea class="ftarea" id="reply-tpl"
placeholder="Terima kasih! 😊&#10;Makasih ya! 🙏&#10;Thanks! 👍&#10;Aamiin! 🤲&#10;Setuju! 💯&#10;Sama-sama! 😄"></textarea>
</div>
<div class="fsec">
<label class="flbl">Maks. Balasan</label>
<input class="finput" id="reply-count" type="number" value="5" min="1" max="50">
</div>
<button class="fbtn fp" id="reply-btn">↩️ Mulai Auto Reply</button>
</div>
<!-- ══ POST STATUS ════════════════════════════════════════ -->
<div class="fpage" data-page="post">
<div class="fsec">
<p class="fhint">Buka beranda FB (facebook.com) agar composer tersedia, lalu isi teks dan klik Post.</p>
</div>
<div class="fsec">
<label class="flbl">Teks Status</label>
<textarea class="ftarea" id="post-text" style="min-height:110px" placeholder="Tulis status Anda di sini..."></textarea>
</div>
<div class="fgrp">
<button class="fbtn fg fsm" id="post-quote-btn">💡 Acak Quote Motivasi</button>
<button class="fbtn fo fsm" id="post-greet-btn">☀️ Sapa + Quote</button>
<button class="fbtn fi fsm" id="post-clear-btn">🗑️ Hapus</button>
</div>
<button class="fbtn fp" id="post-btn">📝 Post Status Sekarang</button>
</div>
<!-- ══ STORY ══════════════════════════════════════════════ -->
<div class="fpage" data-page="story">
<div class="fsec">
<p class="fhint">Buka beranda FB. Script akan klik Create Story → pilih Text Story → isi teks → publish.</p>
</div>
<div class="fsec">
<label class="flbl">Teks Story</label>
<textarea class="ftarea" id="story-text" placeholder="Tulis teks story Anda di sini..."></textarea>
</div>
<div class="fgrp">
<button class="fbtn fg fsm" id="story-quote-btn">💡 Gunakan Quote Acak</button>
<button class="fbtn fo fsm" id="story-greet-btn">☀️ Sapa + Quote</button>
</div>
<button class="fbtn fp" id="story-btn">📸 Buat Text Story</button>
</div>
<!-- ══ SHARE ══════════════════════════════════════════════ -->
<div class="fpage" data-page="share">
<div class="fsec">
<p class="fhint">Buka beranda FB. Script akan cari tombol Share pada postingan yang terlihat dan share ke news feed Anda.</p>
</div>
<div class="fsec">
<label class="flbl">Jumlah Postingan Di-Share</label>
<input class="finput" id="share-count" type="number" value="3" min="1" max="20">
</div>
<button class="fbtn fp" id="share-btn">🔄 Mulai Auto Share</button>
</div>
<!-- ══ DM ══════════════════════════════════════════════════ -->
<div class="fpage" data-page="dm">
<div class="fsec">
<label class="flbl">URL Profil Penerima (opsional — kosong = profil yang sedang terbuka)</label>
<input class="finput" id="dm-url" placeholder="https://www.facebook.com/username">
</div>
<div class="fsec">
<label class="flbl">Isi Pesan</label>
<textarea class="ftarea" id="dm-text" placeholder="Halo! Apa kabar? Saya ingin terhubung dengan Anda. 😊"></textarea>
</div>
<button class="fbtn fp" id="dm-btn">✉️ Kirim Direct Message</button>
<p class="fhint" style="margin-top:7px">Script akan klik tombol Message di profil dan kirim pesan ke Messenger.</p>
</div>
<!-- ══ WATCH ══════════════════════════════════════════════ -->
<div class="fpage" data-page="watch">
<div class="fsec">
<p class="fhint">Buka <strong>facebook.com/watch</strong> atau <strong>facebook.com/reels</strong> terlebih dahulu, lalu klik Mulai.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Jumlah Video</label>
<input class="finput" id="watch-count" type="number" value="5" min="1" max="50">
</div>
<div>
<label class="flbl">Min Tonton (dtk)</label>
<input class="finput" id="watch-min" type="number" value="10" min="3" max="600">
</div>
<div>
<label class="flbl">Max Tonton (dtk)</label>
<input class="finput" id="watch-max" type="number" value="60" min="3" max="1800">
</div>
</div>
<button class="fbtn fp" id="watch-btn">▶️ Mulai Auto Watch Video</button>
</div>
<!-- ══ UNFOLLOW ═══════════════════════════════════════════ -->
<div class="fpage" data-page="unfollow">
<div class="fsec">
<p class="fhint">Buka halaman yang menampilkan tombol "Following" / "Mengikuti" (mis. daftar following). Tombol tersebut harus terlihat di layar.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Maks. Unfollow</label>
<input class="finput" id="unfollow-limit" type="number" value="10" min="1" max="500">
</div>
<div>
<label class="flbl">Delay Min (dtk)</label>
<input class="finput" id="unfollow-dmin" type="number" value="3" min="1" max="60">
</div>
<div>
<label class="flbl">Delay Max (dtk)</label>
<input class="finput" id="unfollow-dmax" type="number" value="8" min="1" max="120">
</div>
</div>
<button class="fbtn fp" id="unfollow-btn">🔕 Mulai Auto Unfollow</button>
</div>
<!-- ══ AUTO FOLLOW ════════════════════════════════════════ -->
<div class="fpage" data-page="follow">
<div class="fsec">
<p class="fhint">Buka halaman yang menampilkan daftar pengguna dengan tombol "Follow" / "Ikuti" (mis. People You May Know, search results). Tombol harus terlihat di layar.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Maks. Follow</label>
<input class="finput" id="follow-limit" type="number" value="10" min="1" max="200">
</div>
<div>
<label class="flbl">Delay Min (dtk)</label>
<input class="finput" id="follow-dmin" type="number" value="2" min="1" max="30">
</div>
<div>
<label class="flbl">Delay Max (dtk)</label>
<input class="finput" id="follow-dmax" type="number" value="6" min="1" max="60">
</div>
</div>
<button class="fbtn fg" id="follow-btn">➕ Mulai Auto Follow</button>
</div>
<!-- ══ CARI FB ID ══════════════════════════════════════════ -->
<div class="fpage" data-page="findid">
<div class="fsec">
<label class="flbl">📋 Daftar URL Profil (1 per baris)</label>
<textarea class="ftarea" id="findid-urls" style="min-height:120px"
placeholder="https://www.facebook.com/username.example&#10;https://www.facebook.com/profile.php?id=100000123456789&#10;https://fb.com/another.user"></textarea>
<p class="fhint">Masukkan URL profil Facebook. Script akan ekstrak FB ID numerik dari setiap URL, lalu tampilkan hasilnya di tab Log.</p>
</div>
<button class="fbtn fi" id="findid-btn">🔍 Cari FB ID Sekarang</button>
</div>
<!-- ══ GRUP ═══════════════════════════════════════════════ -->
<div class="fpage" data-page="group">
<div class="fsec">
<p class="fhint">Buka halaman grup Facebook target terlebih dahulu, lalu pilih aksi di bawah.</p>
</div>
<div class="fgrp">
<button class="fbtn fg fsm" id="group-join">➕ Join Grup</button>
<button class="fbtn fd fsm" id="group-leave">➖ Leave Grup</button>
</div>
<hr class="fhr">
<div class="fsec">
<label class="flbl">Teks Posting ke Grup</label>
<textarea class="ftarea" id="group-post-text" placeholder="Halo semua! Ini postingan otomatis..."></textarea>
</div>
<div class="fgrp">
<button class="fbtn fg fsm" id="group-quote-btn">💡 Acak Quote</button>
</div>
<button class="fbtn fp" id="group-post-btn">📢 Post ke Grup</button>
</div>
<!-- ══ HALAMAN ════════════════════════════════════════════ -->
<div class="fpage" data-page="page">
<div class="fsec">
<p class="fhint">Buka Facebook Page target terlebih dahulu, lalu pilih aksi.</p>
</div>
<button class="fbtn fg" id="page-like-btn" style="margin-bottom:7px">👍 Like / Follow Halaman</button>
<hr class="fhr">
<div class="fsec">
<label class="flbl">Posting ke Halaman</label>
<textarea class="ftarea" id="page-post-text" placeholder="Konten untuk diposting di halaman ini..."></textarea>
</div>
<button class="fbtn fp" id="page-post-btn">📢 Post ke Halaman</button>
<hr class="fhr">
<div class="fsec frow">
<div>
<label class="flbl">Undang Teman (maks.)</label>
<input class="finput" id="page-invite-limit" type="number" value="20" min="1" max="500">
</div>
</div>
<button class="fbtn fv" id="page-invite-btn">👥 Invite Friends ke Halaman</button>
</div>
<!-- ══ BIRTHDAY ═══════════════════════════════════════════ -->
<div class="fpage" data-page="birthday">
<div class="fsec">
<p class="fhint">Buka beranda FB. Script mendeteksi notifikasi ulang tahun dan kirim ucapan ke profil teman yang berulang tahun hari ini.</p>
</div>
<div class="fsec">
<label class="flbl">Template Ucapan (kosong = acak template bawaan)</label>
<textarea class="ftarea" id="bd-text"
placeholder="Selamat ulang tahun! 🎂 Semoga panjang umur dan sehat selalu!"></textarea>
</div>
<div class="fgrp">
<button class="fbtn fg fsm" id="bd-random-btn">🎉 Acak Template</button>
</div>
<button class="fbtn fi" id="bd-detect-btn" style="margin-top:7px;width:100%">🔍 Deteksi Ulang Tahun Hari Ini</button>
<button class="fbtn fp" id="bd-wish-btn" style="margin-top:6px">🎂 Kirim Ucapan Otomatis</button>
</div>
<!-- ══ PROFIL ══════════════════════════════════════════════ -->
<div class="fpage" data-page="profile">
<div class="fsec">
<p class="fhint">Buka halaman <strong>Edit Profil</strong> di Facebook, lalu isi field di bawah atau gunakan data acak Indonesia.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Kota Saat Ini</label>
<input class="finput" id="prof-city" placeholder="Jakarta">
</div>
<div>
<label class="flbl">Kampung Halaman</label>
<input class="finput" id="prof-home" placeholder="Jawa Barat">
</div>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Tempat Kerja</label>
<input class="finput" id="prof-work" placeholder="PT Tokopedia">
</div>
<div>
<label class="flbl">Jabatan</label>
<input class="finput" id="prof-pos" placeholder="Programmer">
</div>
</div>
<div class="fsec">
<label class="flbl">Universitas / Sekolah</label>
<input class="finput" id="prof-uni" placeholder="Universitas Indonesia (UI)">
</div>
<div class="fgrp">
<button class="fbtn fo fsm" id="prof-random-btn">🎲 Generate Data Acak Indonesia</button>
</div>
<button class="fbtn fp" id="prof-fill-btn">👤 Isi Profil Sekarang</button>
</div>
<!-- ══ SCROLL ══════════════════════════════════════════════ -->
<div class="fpage" data-page="scroll">
<div class="fsec">
<p class="fhint">Simulasi scroll human-like. Gunakan ini sebelum Like/Komentar agar lebih banyak konten ter-load di beranda.</p>
</div>
<div class="fsec frow">
<div>
<label class="flbl">Jumlah Scroll</label>
<input class="finput" id="scroll-count" type="number" value="5" min="1" max="100">
</div>
</div>
<button class="fbtn fp" id="scroll-btn">🖱️ Mulai Human Scroll</button>
</div>
<!-- ══ LOG ════════════════════════════════════════════════ -->
<div class="fpage" data-page="log">
<div class="fsec">
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px">
<span class="flbl" style="margin:0">📋 Aktivitas Log</span>
<div style="display:flex;gap:6px">
<button class="fbtn fd fsm" id="log-clear">Hapus</button>
<button class="fbtn fg fsm" id="log-export">⬇️ Export .txt</button>
</div>
</div>
<div id="fbahp-log-box"></div>
</div>
</div>
</div>`;/* ══════════════════════════════════════════════════════════════
INJECT PANEL
══════════════════════════════════════════════════════════════ */
const styleEl = document.createElement('style');styleEl.textContent = CSS;document.head.appendChild(styleEl);const root = document.createElement('div');root.id = PANEL_ID;root.innerHTML = HTML;document.body.appendChild(root);/* ── Account info ──────────────────────────────────────────── */
const acct = getAccountInfo();if (acct.avatar) { document.getElementById('fbahp-ava').src = acct.avatar; }
document.getElementById('fbahp-acct-name').textContent = acct.name || (isFacebookPage() ? 'Akun Facebook' : 'Buka Facebook dulu');document.getElementById('fbahp-acct-uid').textContent = acct.uid ? `UID: ${acct.uid}` : (acct.connected ? 'Connected' : 'Tidak terdeteksi — pastikan sudah login');/* ── Tab navigation ────────────────────────────────────────── */
root.querySelectorAll('.ftab').forEach((tab) => {tab.addEventListener('click', () => {root.querySelectorAll('.ftab').forEach((t) => t.classList.remove('active'));root.querySelectorAll('.fpage').forEach((p) => p.classList.remove('active'));tab.classList.add('active');const page = tab.dataset.tab;root.querySelector(`.fpage[data-page="${page}"]`)?.classList.add('active');ls('panel_tab', page);// Hide log badge when log tab active
if (page === 'log') {const badge = document.getElementById('fbahp-log-badge');if (badge) badge.style.display = 'none';_renderLog();}
});});/* ── Draggable ─────────────────────────────────────────────── */
const hdr = document.getElementById('fbahp-hdr');let dragging = false, ox = 0, oy = 0;hdr.addEventListener('mousedown', (e) => {dragging = true;const r = root.getBoundingClientRect();ox = e.clientX - r.left; oy = e.clientY - r.top;e.preventDefault();});document.addEventListener('mousemove', (e) => {if (!dragging) return;root.style.right = 'auto';root.style.bottom = 'auto';root.style.left = Math.max(0, Math.min(window.innerWidth - root.offsetWidth, e.clientX - ox)) + 'px';root.style.top = Math.max(0, Math.min(window.innerHeight - root.offsetHeight, e.clientY - oy)) + 'px';});document.addEventListener('mouseup', () => { dragging = false; });/* ── Close ─────────────────────────────────────────────────── */
document.getElementById('fbahp-close').addEventListener('click', () => {ls('panel_visible', false);root.remove(); styleEl.remove();});/* ── Stop ──────────────────────────────────────────────────── */
document.getElementById('fbahp-stop').addEventListener('click', () => {_stopped = true; setRunning(false);updateStatus('⛔ Dihentikan oleh user.');addLog('⛔ Stop ditekan — proses dihentikan.', 'warn');});/* ══════════════════════════════════════════════════════════════
BUTTON EVENT HANDLERS
══════════════════════════════════════════════════════════════ */
function parseLines(raw, defaults = []) {const arr = (raw || '').split('\n').map((s) => s.trim()).filter(Boolean);return arr.length ? arr : defaults;}
const $ = (id) => document.getElementById(id);const v = (id) => ($( id)?.value || '').trim();const n = (id) => parseInt($( id)?.value) || 0;// ── Add Friend ───────────────────────────────────────────────
$('add-btn').addEventListener('click', () => {const urls = parseLines(v('add-targets'));if (!urls.length) { addLog('❌ Tidak ada URL target.', 'error'); return; }
const dmin = n('add-dmin') || 15;const dmax = Math.max(dmin, n('add-dmax') || 35);ls('add-targets', v('add-targets')); ls('add-dmin', dmin); ls('add-dmax', dmax);run(() => autoAddFriendLoop(urls, dmin, dmax));});// ── Konfirmasi ───────────────────────────────────────────────
$('confirm-btn').addEventListener('click', () => {run(() => autoConfirmAll(n('confirm-limit') || 30));});// ── Batalkan Permintaan ──────────────────────────────────────
$('cancel-btn').addEventListener('click', () => {run(() => cancelPendingRequests(n('cancel-limit') || 20));});// ── Like ─────────────────────────────────────────────────────
$('like-btn').addEventListener('click', () => {const count = n('like-count') || 10;const dmin = n('like-dmin') || 2;const dmax = Math.max(dmin, n('like-dmax') || 6);run(() => likePosts(count, dmin, dmax));});// ── Like Post Tertentu ───────────────────────────────────────
$('likeid-btn').addEventListener('click', () => {const url = v('likeid-url');if (!url) { addLog('❌ URL post kosong.', 'error'); return; }run(() => likeSpecificPost(url));});// ── Comment ──────────────────────────────────────────────────
$('comment-btn').addEventListener('click', () => {const tpls = parseLines(v('comment-tpl'), ['Mantap! 👍','Keren! 🔥','Setuju! 💯','Inspiratif! ✨']);const count = n('comment-count') || 5;const dmin = n('comment-dmin') || 10;const dmax = Math.max(dmin, n('comment-dmax') || 20);ls('comment-tpl', v('comment-tpl'));run(() => commentPosts(count, tpls, dmin, dmax));});// ── Reply ────────────────────────────────────────────────────
$('reply-btn').addEventListener('click', () => {const tpls = parseLines(v('reply-tpl'), []);const count = n('reply-count') || 5;ls('reply-tpl', v('reply-tpl'));run(() => autoReplyComments(count, tpls));});// ── Post Status ──────────────────────────────────────────────
$('post-btn').addEventListener('click', () => {const text = v('post-text');if (!text) { addLog('❌ Teks status kosong.', 'error'); return; }
run(() => postStatus(text));});$('post-quote-btn').addEventListener('click', () => { $('post-text').value = quote(); });$('post-greet-btn').addEventListener('click', () => { $('post-text').value = greeting() + '\n\n' + quote(); });$('post-clear-btn').addEventListener('click', () => { $('post-text').value = ''; });// ── Story ────────────────────────────────────────────────────
$('story-btn').addEventListener('click', () => {const text = v('story-text');if (!text) { addLog('❌ Teks story kosong.', 'error'); return; }
run(() => createTextStory(text));});$('story-quote-btn').addEventListener('click', () => { $('story-text').value = quote(); });$('story-greet-btn').addEventListener('click', () => { $('story-text').value = greeting() + '\n\n' + quote(); });// ── Share ────────────────────────────────────────────────────
$('share-btn').addEventListener('click', () => {run(() => shareNewsfeedPosts(n('share-count') || 3));});// ── DM ───────────────────────────────────────────────────────
$('dm-btn').addEventListener('click', () => {const url = v('dm-url');const text = v('dm-text');if (!text) { addLog('❌ Pesan kosong.', 'error'); return; }
run(() => sendDirectMessage(url || null, text));});// ── Watch ────────────────────────────────────────────────────
$('watch-btn').addEventListener('click', () => {const count = n('watch-count') || 5;const minS = n('watch-min') || 10;const maxS = Math.max(minS, n('watch-max') || 60);run(() => watchVideos(count, minS, maxS));});// ── Unfollow ─────────────────────────────────────────────────
$('unfollow-btn').addEventListener('click', () => {const limit = n('unfollow-limit') || 10;const dmin = n('unfollow-dmin') || 3;const dmax = Math.max(dmin, n('unfollow-dmax') || 8);run(() => unfollowUsers(limit, dmin, dmax));});// ── Auto Follow ──────────────────────────────────────────────
$('follow-btn').addEventListener('click', () => {const limit = n('follow-limit') || 10;const dmin = n('follow-dmin') || 2;const dmax = Math.max(dmin, n('follow-dmax') || 6);run(() => autoFollowUsers(limit, dmin, dmax));});// ── Cari FB ID ───────────────────────────────────────────────
$('findid-btn').addEventListener('click', () => {const urls = parseLines(v('findid-urls'));if (!urls.length) { addLog('❌ Tidak ada URL target.', 'error'); return; }// Switch ke tab log agar hasil langsung terlihat
root.querySelectorAll('.ftab').forEach(t=>t.classList.remove('active'));root.querySelectorAll('.fpage').forEach(p=>p.classList.remove('active'));root.querySelector('.ftab[data-tab="log"]')?.classList.add('active');root.querySelector('.fpage[data-page="log"]')?.classList.add('active');const badge=document.getElementById('fbahp-log-badge');if(badge)badge.style.display='none';run(() => findFbIdBatch(urls));});// ── Group ────────────────────────────────────────────────────
$('group-join').addEventListener('click', () => run(joinGroup));$('group-leave').addEventListener('click', () => run(leaveGroup));$('group-post-btn').addEventListener('click', () => {const text = v('group-post-text');if (!text) { addLog('❌ Teks posting kosong.', 'error'); return; }
run(() => postToGroup(text));});$('group-quote-btn').addEventListener('click', () => { $('group-post-text').value = quote(); });// ── Page ─────────────────────────────────────────────────────
$('page-like-btn').addEventListener('click', () => run(likeFollowPage));$('page-post-btn').addEventListener('click', () => {const text = v('page-post-text');if (!text) { addLog('❌ Teks posting kosong.', 'error'); return; }
run(() => postToPage(text));});$('page-invite-btn').addEventListener('click', () => {run(() => inviteFriendsToPage(n('page-invite-limit') || 20));});// ── Birthday ─────────────────────────────────────────────────
$('bd-detect-btn').addEventListener('click', () => {const result = detectBirthdays();if (result.hasBirthday) {const names = result.friends.map((f) => f.name).join(', ') || '(tidak ada nama terdeteksi)';addLog(`🎂 Ulang tahun ditemukan! Teman: ${names}`, 'success');updateStatus('Ulang tahun: ' + (result.friends.length ? result.friends[0].name : 'terdeteksi'));} else {addLog('ℹ️ Tidak ada ulang tahun terdeteksi hari ini di halaman ini.', 'warn');updateStatus('Tidak ada ulang tahun hari ini.');}
});$('bd-random-btn').addEventListener('click', () => { $('bd-text').value = bdWish(); });$('bd-wish-btn').addEventListener('click', () => {const raw = v('bd-text');const wish = raw || bdWish();run(() => sendBirthdayWishes(wish));});// ── Profile ──────────────────────────────────────────────────
$('prof-random-btn').addEventListener('click', () => {const p = randomProfile();$('prof-city').value = p.currentCity;$('prof-home').value = p.hometown;$('prof-work').value = p.workplace;$('prof-pos').value = p.workPosition;$('prof-uni').value = p.university;addLog(`Profile data: ${p.currentCity} | ${p.workplace} | ${p.university}`, 'info');});$('prof-fill-btn').addEventListener('click', () => {const profile = {currentCity: v('prof-city'),hometown: v('prof-home'),workplace: v('prof-work'),workPosition: v('prof-pos'),university: v('prof-uni'),};if (!Object.values(profile).some(Boolean)) { addLog('❌ Isi minimal satu field profil.', 'error'); return; }
run(() => fillProfileInfo(profile));});// ── Scroll ───────────────────────────────────────────────────
$('scroll-btn').addEventListener('click', () => {run(() => humanScrollLoop(n('scroll-count') || 5));});// ── Log ──────────────────────────────────────────────────────
$('log-clear').addEventListener('click', () => {_log.length = 0; _renderLog();updateStatus('Log dihapus.');});$('log-export').addEventListener('click', () => {if (!_log.length) { addLog('ℹ️ Log kosong.', 'warn'); return; }
const content = [`FB Auto Helper Pro v3.6 — Log Export`,`Diekspor: ${new Date().toLocaleString()}`,`Akun: ${acct.name || '-'} | UID: ${acct.uid || '-'}`,'═'.repeat(60),..._log.map((l) => `[${l.ts}] [${l.type.toUpperCase().padEnd(7)}] ${l.msg}`),].join('\n');const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob),download: `fbahp-log-${new Date().toISOString().slice(0,10)}.txt`,});document.body.appendChild(a); a.click();document.body.removeChild(a);URL.revokeObjectURL(a.href);addLog('✅ Log berhasil diekspor.', 'success');});/* ══════════════════════════════════════════════════════════════
RESTORE SAVED SETTINGS
══════════════════════════════════════════════════════════════ */
if (ls('add-targets')) $('add-targets').value = ls('add-targets');if (ls('add-dmin')) $('add-dmin').value = ls('add-dmin');if (ls('add-dmax')) $('add-dmax').value = ls('add-dmax');if (ls('comment-tpl')) $('comment-tpl').value = ls('comment-tpl');if (ls('reply-tpl')) $('reply-tpl').value = ls('reply-tpl');
// Restore tab terakhir yang aktif
const savedTab = ls('panel_tab');if (savedTab && savedTab !== 'add') {const savedTabEl = root.querySelector(`.ftab[data-tab="${savedTab}"]`);if (savedTabEl) {root.querySelectorAll('.ftab').forEach((t) => t.classList.remove('active'));root.querySelectorAll('.fpage').forEach((p) => p.classList.remove('active'));savedTabEl.classList.add('active');root.querySelector(`.fpage[data-page="${savedTab}"]`)?.classList.add('active');}}
// Tandai panel terbuka
ls('panel_visible', true);/* ══════════════════════════════════════════════════════════════
INIT
══════════════════════════════════════════════════════════════ */
addLog('═══════════════════════════════', 'start');addLog('FB Auto Helper Pro v3.6 aktif. ✅', 'start');addLog(`Akun: ${acct.name || '(belum terdeteksi)'}${acct.uid ? ' | UID: '+acct.uid : ''}`, 'info');addLog(`URL: ${location.href.slice(0, 55)}`, 'info');addLog('Pilih tab di atas dan klik tombol untuk memulai.', 'info');addLog('═══════════════════════════════', 'start');updateStatus('Siap — Pilih fitur dan klik Mulai.');if (!isFacebookPage()) {addLog('⚠️ PERHATIAN: Script ini hanya berfungsi di halaman Facebook!', 'error');updateStatus('⚠️ Buka Facebook terlebih dahulu!');}
})();