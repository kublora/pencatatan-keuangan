const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbySMgCvxhS6CcAzecKZTBphl8GWyzhl62rF4FWhZypuv3vu-ZS_RBKFqLeFq8aCLbHlSQ/exec';

const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const WILAYAH = ['Utara', 'Selatan', 'Timur', 'Barat1', 'Barat2', 'Barat3'];
const S = { token: sessionStorage.getItem('kb_t'), user: JSON.parse(sessionStorage.getItem('kb_u') || 'null'), master: [], desa: [], ex: null };
const $ = id => document.getElementById(id);
const v = id => $(id).value.trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const N = x => `<span class="d-block text-end">${rp(x)}</span>`;
const JABATAN = ['Kepala Desa', 'Sekretaris Desa', 'Bendahara Desa', 'Kaur Keuangan', 'Operator Desa', 'Admin Kabupaten', 'KU Kelompok', 'KU Desa', 'KU Daerah', 'Staf Kabupaten', 'Viewer'];
const jabSel = cur => sel('uj', 'Jabatan', [...new Set([...(cur && !JABATAN.includes(cur) ? [cur] : []), ...JABATAN])], cur || 'Operator Desa');
const per = (b, t) => b ? BLN[b - 1] + ' ' + t : 'Tahun ' + t;
const now = () => ({ b: new Date().getMonth() + 1, t: new Date().getFullYear() });
const optBln = (s, all) => (all ? '<option value="0">Semua bulan</option>' : '') + BLN.map((b, i) => `<option value="${i + 1}" ${i + 1 == s ? 'selected' : ''}>${b}</option>`).join('');
const optThn = s => { const y = new Date().getFullYear(); let o = ''; for (let i = y - 3; i <= y + 1; i++) o += `<option ${i == s ? 'selected' : ''}>${i}</option>`; return o; };
const fld = (id, l, val = '', type = 'text') => `<div class="mb-2"><label class="form-label small mb-1">${l}</label><input id="${id}" type="${type}" class="form-control" value="${esc(val)}"></div>`;
const sel = (id, l, opts, cur) => `<div class="mb-2"><label class="form-label small mb-1">${l}</label><select id="${id}" class="form-select">${opts.map(o => `<option ${o == cur ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
const tbl = (h, r, foot = '') => `<div class="table-responsive"><table class="table table-sm table-striped align-middle bg-white"><thead class="table-light"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${r.length ? r.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${h.length}" class="text-center text-muted py-3">Belum ada data</td></tr>`}</tbody>${foot}</table></div>`;
const cards = d => `<div class="row g-3 mb-3"><div class="col-md-6"><div class="card border-primary"><div class="card-body py-3"><div class="text-muted small">Total Nominal</div><div class="fs-4 fw-bold text-primary">${rp(d.total)}</div></div></div></div><div class="col-md-6"><div class="card"><div class="card-body py-3"><div class="text-muted small">Jumlah Nilai Terisi</div><div class="fs-4 fw-bold">${Number(d.jumlah_transaksi || 0).toLocaleString('id-ID')}</div></div></div></div></div>`;
const badge = t => t.diedit ? `<span class="badge bg-warning text-dark" title="${esc(t.edit_message)} — ${esc(t.edited_by)}, ${esc(t.edited_at)}" onclick="alert(this.title)">Diedit</span>` : '';
const exBtns = '<button class="btn btn-outline-danger" onclick="exportPdf()">PDF Matriks</button><button class="btn btn-outline-success" onclick="exportXls()">Excel Matriks</button>';
const detailBtns = '<button class="btn btn-sm btn-outline-danger" onclick="exportPdf(\'detail\')">PDF Detail</button><button class="btn btn-sm btn-outline-success" onclick="exportXls(\'detail\')">Excel Detail</button>';
const rn = r => r.nama_rincian + (r.sifat === 'pengurang' ? ' (−)' : '');
const userSigner = () => ({ nama: S.user.nama_lengkap, jabatan: S.user.role === 'admin_kabupaten' ? 'KU Daerah' : S.user.role === 'operator_desa' ? 'KU Desa' : S.user.jabatan, ttd_data: '' });
const nmGroup = t => t.nama_kelompok || 'Belum dikelompokkan (data lama)';
// Matriks yang sama digunakan Admin, Viewer, dan Operator. Filter opsional
// mempertahankan nilai aktual (termasuk 0 yang memang diinput) serta total.
const filteredGroupMatrix = (d, id = '') => {
  const kelompok = id ? d.kelompok.filter(k => String(k.kelompok_id) === String(id)) : [...d.kelompok];
  const per_kelompok = {};
  kelompok.forEach(k => { per_kelompok[k.kelompok_id] = Number(d.ringkasan.per_kelompok[k.kelompok_id] || 0); });
  const rows = d.rows.map(r => ({ ...r, total: kelompok.reduce((sum, k) => sum + Number(r.values[k.kelompok_id] || 0), 0) }));
  const total = kelompok.reduce((sum, k) => sum + per_kelompok[k.kelompok_id], 0);
  return { ...d, kelompok, rows, ringkasan: { per_kelompok, total } };
};
const groupChoices = (groups, current) => '<option value="">Semua kelompok (matriks lengkap)</option>' +
  groups.map(k => `<option value="${esc(k.kelompok_id)}" ${String(k.kelompok_id) === String(current) ? 'selected' : ''}>${esc(k.nama_kelompok)}</option>`).join('');
const hasMatrixValue = (r, id) => Object.prototype.hasOwnProperty.call(r.values || {}, id);
const matrixExport = (d, title, f, fn, signer) => ({
  title, sub: per(f.b, f.t), head: ['Nama Rincian', ...d.kelompok.map(k => k.nama_kelompok), 'Total'],
  body: d.rows.map(r => [rn(r), ...d.kelompok.map(k => hasMatrixValue(r, k.kelompok_id) ? Number(r.values[k.kelompok_id]) : ''), r.total]),
  foot: [['Grand Total', ...d.kelompok.map(k => d.ringkasan.per_kelompok[k.kelompok_id] || 0), d.ringkasan.total]],
  signer, fn
});
const groupMatrixTable = d => {
  if (!d.kelompok.length) return '<div class="alert alert-info">Belum ada kelompok untuk wilayah ini. Admin perlu menambahkan kelompok di Master Kelompok.</div>';
  const head = ['Nama Rincian', ...d.kelompok.map(g => esc(g.nama_kelompok)), 'Total'];
  const body = d.rows.map(r => [esc(rn(r)), ...d.kelompok.map(g => hasMatrixValue(r, g.kelompok_id) ? N(r.values[g.kelompok_id]) : '<span class="d-block text-end text-muted">—</span>'), N(r.total)]);
  const foot = ['Grand Total', ...d.kelompok.map(g => N(d.ringkasan.per_kelompok[g.kelompok_id] || 0)), N(d.ringkasan.total)];
  return tbl(head, body, `<tfoot class="fw-bold table-light"><tr>${foot.map(c => `<td>${c}</td>`).join('')}</tr></tfoot>`);
};
const run = f => f().catch(e => toast(e.message, 'danger'));
const bind = (ids, fn) => ids.forEach(i => $(i) && ($(i).onchange = fn));

// ---------- infrastruktur ----------
let busy = 0;
const spin = d => { busy += d; $('spin').classList.toggle('d-none', busy <= 0); };

async function api(action, payload = {}) {
  spin(1);
  try {
    if (GAS_WEB_APP_URL.indexOf('/exec') < 0) throw new Error('GAS_WEB_APP_URL di app.js belum diisi dengan URL Web App (berakhiran /exec).');
    const r = await fetch(GAS_WEB_APP_URL, { method: 'POST', body: JSON.stringify({ action, token: S.token, payload }) });
    const txt = await r.text(); let j;
    try { j = JSON.parse(txt); } catch (x) { throw new Error('Server mengembalikan halaman HTML, bukan JSON. Periksa URL /exec dan akses Web App (harus Anyone).'); }
    if (!j.ok) {
      if (['SESSION_EXPIRED', 'UNAUTHENTICATED'].includes(j.code) && action !== 'login') logout(true);
      throw new Error(j.message);
    }
    return j.data;
  } catch (e) {
    if (e instanceof TypeError) throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.');
    throw e;
  } finally { spin(-1); }
}

function toast(m, t = 'success') {
  const d = document.createElement('div');
  d.className = 'alert alert-' + t + ' shadow-sm py-2';
  d.textContent = m;
  $('toasts').append(d);
  setTimeout(() => d.remove(), 4500);
}

async function lockBtn(b, txt, fn, busyTxt = 'Menyimpan...') {
  if (b.disabled) return; // anti double submit
  b.disabled = true; b.textContent = busyTxt;
  try { await fn(); } catch (e) { toast(e.message, 'danger'); } finally { b.disabled = false; b.textContent = txt; }
}

const MD = () => bootstrap.Modal.getOrCreateInstance($('modal'));
function modal(title, body, okText, onOk) {
  $('mTitle').textContent = title;
  $('mBody').innerHTML = body + '<div id="mErr" class="text-danger small mt-2"></div>';
  $('mFoot').innerHTML = '<button class="btn btn-light" data-bs-dismiss="modal">Batal</button>' + (onOk ? `<button class="btn btn-primary" id="mOk">${okText}</button>` : '');
  if (onOk) $('mOk').onclick = () => lockBtn($('mOk'), okText, async () => {
    try { await onOk(); MD().hide(); } catch (e) { $('mErr').textContent = e.message; }
  });
  MD().show();
}

// auto-format ribuan: tampil 1.500.000, nilai dikirim angka murni
document.addEventListener('input', e => {
  if (e.target.classList.contains('money')) {
    const d = e.target.value.replace(/\D/g, '');
    e.target.value = d ? Number(d).toLocaleString('id-ID') : '';
    if (e.target.closest('#entryMatrix')) updateMatrixTotals();
  }
});

// ---------- login & navigasi ----------
$('loginForm').onsubmit = e => {
  e.preventDefault();
  lockBtn($('loginBtn'), 'Masuk', async () => {
    try {
      const d = await api('login', { username: $('lu').value, password: $('lp').value });
      S.token = d.token; S.user = d.user;
      sessionStorage.setItem('kb_t', d.token); sessionStorage.setItem('kb_u', JSON.stringify(d.user));
      $('lp').value = ''; $('lerr').textContent = ''; start();
    } catch (x) { $('lerr').textContent = x.message; }
  }, 'Memeriksa...');
};

function logout(silent) {
  if (!silent && S.token) api('logout').catch(() => {});
  S.token = null; S.user = null; S.master = []; S.desa = []; S.exDetail = S.ex = null; S.df = S.ef = S.rf = S.fm = S.gf = S.lp = S.sf = S.kf = null;
  sessionStorage.clear(); clearInterval(S.clk); start();
  if (silent) toast('Sesi berakhir, silakan login kembali', 'warning');
}
$('logoutBtn').onclick = () => logout();

function start() {
  $('login').classList.toggle('d-none', !!S.user);
  $('app').classList.toggle('d-none', !S.user);
  if (!S.user) return;
  $('who').textContent = S.user.nama_lengkap + (S.user.nama_desa ? ' · ' + S.user.nama_desa : '');
  const r = S.user.role;
  const tabs = r === 'operator_kelompok' ? ['Laporan', 'Laporan Koreksi', 'Dashboard'] : r === 'operator_desa' ? ['Dashboard', 'Rekap', 'Status Laporan', 'Laporan Koreksi']
    : r === 'admin_kabupaten' ? ['Dashboard', 'Rekap', 'Status Laporan', 'Laporan', 'Laporan Koreksi', 'Master Rincian', 'Master Kelompok', 'Manajemen Akun'] : ['Dashboard', 'Rekap', 'Status Laporan', 'Laporan Koreksi'];
  const IC = { Dashboard: '📊', Laporan: '📝', 'Laporan Koreksi': '🖨️', 'Status Laporan': '✅', Rekap: '📑', 'Master Rincian': '🗂️', 'Master Kelompok': '🧩', 'Manajemen Akun': '👥' };
  $('tabs').innerHTML = tabs.map(t => `<li class="nav-item"><a class="nav-link" href="#" data-t="${t}" title="${t}"><span class="ic">${IC[t]}</span><span class="tx">${t}</span></a></li>`).join('');
  go(tabs[0]);
}
$('tabs').onclick = e => { const a = e.target.closest('[data-t]'); if (a) { e.preventDefault(); go(a.dataset.t); } };

function go(t) {
  clearInterval(S.clk); $('ttl').textContent = t; document.body.classList.remove('open');
  document.querySelectorAll('#tabs .nav-link').forEach(a => a.classList.toggle('active', a.dataset.t === t));
  run({ Dashboard: vDash, Laporan: vLaporan, 'Laporan Koreksi': vKoreksi, 'Status Laporan': vStatus, Rekap: vRekap, 'Master Rincian': vMaster, 'Master Kelompok': vGroups, 'Manajemen Akun': vUsers }[t]);
}

// ---------- 1. Dashboard ----------
async function vDash() {
  const op = S.user.role.startsWith('operator'), n = now(), f = S.df || (S.df = { b: n.b, t: n.t, r: '', d: '' });
  if (!op && !S.master.length) S.master = (await api('getMasterRincian')).rincian;
  const d = await api('getDashboard', { bulan: f.b, tahun: f.t, rincian_id: f.r, nama_desa: f.d });
  if (!op) S.desa = [...WILAYAH];
  $('view').innerHTML = `<div class="row g-2 mb-3">
    <div class="col-6 col-md-2"><select id="fb" class="form-select">${optBln(f.b, 1)}</select></div>
    <div class="col-6 col-md-2"><select id="ft" class="form-select">${optThn(f.t)}</select></div>
    ${op ? '' : `<div class="col-6 col-md-4"><select id="fr" class="form-select"><option value="">Semua rincian</option>${S.master.map(m => `<option value="${esc(m.rincian_id)}" ${m.rincian_id == f.r ? 'selected' : ''}>${esc(m.nama_rincian)}</option>`).join('')}</select></div>
    <div class="col-6 col-md-4"><select id="fd" class="form-select"><option value="">Semua wilayah</option>${S.desa.map(x => `<option ${x == f.d ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`}
  </div><p class="small text-muted mb-2">Hanya laporan yang sudah <b>dikirim</b> yang dihitung.</p>${cards(d)}
  <div class="row g-3"><div class="col-lg-${op ? 12 : 6}"><h6>Per Rincian</h6>${tbl(['Rincian', 'Total Nominal'], d.per_rincian.map(r => [esc(rn(r)), N(r.total)]))}</div>
  ${op ? '' : `<div class="col-lg-6"><h6>Per Wilayah <small class="text-muted">(${d.jumlah_wilayah_melapor} dari 6 wilayah melapor)</small></h6>${tbl(['Wilayah', 'Total Nominal'], d.per_desa.map(x => [esc(x.nama_desa), N(x.total)]))}</div>`}</div>
  ${d.per_kelompok && d.per_kelompok.length ? `<h6 class="mt-4">Rekap per Kelompok</h6>${tbl(['Wilayah', 'Kelompok', 'Total Nominal'], d.per_kelompok.map(g => [esc(g.nama_desa), esc(g.nama_kelompok), N(g.total)]))}` : ''}`;
  bind(['fb', 'ft', 'fr', 'fd'], () => { f.b = +$('fb').value; f.t = +$('ft').value; if ($('fr')) f.r = $('fr').value; if ($('fd')) f.d = $('fd').value; run(vDash); });
}

// ---------- 2. Laporan Bulanan (Operator & Admin): input + koreksi satu kesatuan ----------
async function vLaporan() {
  const adm = S.user.role === 'admin_kabupaten', n = now(), f = S.lp || (S.lp = { b: n.b, t: n.t, d: '', k: '' });
  let picker = '';
  if (adm) {
    if (!f.d) f.d = WILAYAH[0];
    const gs = (await api('getMasterKelompok', { nama_desa: f.d })).kelompok.filter(g => g.status === 'aktif');
    if (!gs.some(g => String(g.kelompok_id) === String(f.k))) f.k = gs[0] ? gs[0].kelompok_id : '';
    picker = `<div class="col-6 col-md-3"><label class="form-label small mb-1" for="lw">Wilayah</label><select id="lw" class="form-select">${WILAYAH.map(x => `<option ${x === f.d ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="col-6 col-md-3"><label class="form-label small mb-1" for="lk">Kelompok</label><select id="lk" class="form-select">${gs.map(g => `<option value="${esc(g.kelompok_id)}" ${String(g.kelompok_id) === String(f.k) ? 'selected' : ''}>${esc(g.nama_kelompok)}</option>`).join('')}</select></div>`;
  }
  const head = `<div class="row g-2 mb-3 align-items-end">
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="lb">Bulan</label><select id="lb" class="form-select">${optBln(f.b)}</select></div>
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="lt">Tahun</label><select id="lt" class="form-select">${optThn(f.t)}</select></div>${picker}</div>`;
  const rebind = () => bind(['lb', 'lt', 'lw', 'lk'], () => {
    f.b = +$('lb').value; f.t = +$('lt').value;
    if ($('lw') && $('lw').value !== f.d) { f.d = $('lw').value; f.k = ''; } else if ($('lk')) f.k = $('lk').value;
    run(vLaporan);
  });
  if (adm && !f.k) { $('view').innerHTML = head + '<div class="alert alert-warning">Belum ada kelompok aktif di wilayah ini.</div>'; return rebind(); }

  const d = await api('getLaporanBulan', { bulan: f.b, tahun: f.t, kelompok_id: f.k });
  const st = d.status, label = per(f.b, f.t), edit = d.boleh_simpan, audit = d.perlu_alasan, sg = d.penandatangan, canSend = st !== 'terkirim';
  const cell = {}; d.cells.forEach(c => cell[c.rincian_id] = c);
  const names = {}; d.rincian.forEach(m => names[m.rincian_id] = rn(m));
  const total = d.rincian.reduce((a, m) => a + (m.sifat === 'pengurang' ? -1 : 1) * (cell[m.rincian_id] ? cell[m.rincian_id].nominal : 0), 0);
  const BADGE = { kosong: ['secondary', 'Belum diisi'], draft: ['warning text-dark', 'Draft — belum dikirim'], terkirim: ['success', 'Terkirim 🔒'], dibuka: ['info text-dark', 'Dibuka untuk koreksi'] }[st];
  const banner = st === 'terkirim'
    ? (adm ? `<div class="alert alert-success py-2">Laporan sudah <b>dikirim</b> (${esc(d.kirim_at)}). Sebagai Admin Anda dapat mengoreksi; alasan perubahan wajib diisi.</div>`
      : `<div class="alert alert-success py-2">Laporan sudah <b>dikirim</b> (${esc(d.kirim_at)}) dan <b>terkunci</b>. Untuk mengubahnya, minta <b>kode akses</b> ke Admin lalu masukkan di bagian bawah.</div>`)
    : st === 'dibuka' ? '<div class="alert alert-info py-2">Laporan dibuka untuk koreksi. Ubah nilai → <b>Simpan Perubahan</b> (beri alasan) → <b>Kirim Ulang</b>.</div>'
    : '<div class="alert alert-warning py-2">Laporan masih <b>draft</b> (belum dikirim dan belum dihitung di rekap). Anda boleh menyimpan dan melanjutkan nanti. Setelah <b>Kirim</b>, laporan terkunci.</div>';
  const rows = d.rincian.map(m => {
    const c = cell[m.rincian_id];
    const inp = `<input class="form-control form-control-sm text-end money matrix-input" inputmode="numeric" placeholder="—" aria-label="${esc(m.nama_rincian)}" data-rincian="${esc(m.rincian_id)}" data-sifat="${esc(m.sifat)}" data-kelompok="${esc(d.kelompok.kelompok_id)}" ${d.cells.length ? `data-orig="${c ? c.nominal : ''}"` : ''} value="${c ? Number(c.nominal).toLocaleString('id-ID') : ''}">`;
    return `<tr class="${m.sifat === 'pengurang' ? 'row-minus' : ''}"><th class="fw-normal">${esc(rn(m))}</th><td style="min-width:180px">${edit ? inp : `<span class="d-block text-end ${c ? '' : 'text-muted'}">${c ? rp(c.nominal) : '—'}</span>`}</td></tr>`;
  }).join('');
  const reasons = ['Salah ketik / salah hitung', 'Data terlambat / baru dilengkapi', 'Revisi dari kelompok', 'Lainnya (jelaskan di catatan)'];
  const unlock = !edit ? `<div class="card mt-3"><div class="card-body"><h6>Perlu mengubah laporan?</h6><p class="small text-muted mb-2">Minta <b>kode akses</b> (6 angka) ke Admin, lalu masukkan di sini.</p>
    <div class="input-group" style="max-width:340px"><input id="kd" class="form-control" inputmode="numeric" maxlength="6" placeholder="Kode akses"><button class="btn btn-primary" id="kdBtn">Buka</button></div></div></div>` : '';
  $('view').innerHTML = `${head}
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><h5 class="mb-0">Laporan ${label} — ${esc(d.kelompok.nama_kelompok)} <small class="text-muted">(Wilayah ${esc(d.kelompok.nama_desa)})</small></h5>
      <span><span class="badge bg-${BADGE[0]} fs-6">${BADGE[1]}</span> <button class="btn btn-sm btn-outline-secondary ms-1" onclick="toKoreksi()">🖨️ Cetak Laporan Koreksi</button></span></div>
    ${banner}
    ${edit ? `<p class="small text-muted">Isi angka pada kotak yang sesuai. Kotak kosong (—) berarti tidak ada data; isi <b>0</b> bila memang Rp 0.${d.rincian.some(m => m.sifat === 'pengurang') ? ' Baris bertanda <b>(−)</b> adalah pengurang: dikurangkan dari total.' : ''}${d.cells.length ? ' Kotak yang berubah berwarna kuning.' : ''}</p>` : ''}
    <div class="table-responsive" style="max-width:640px"><table class="table table-bordered table-sm align-middle bg-white" id="entryMatrix">
      <thead class="table-light"><tr><th>Rincian</th><th class="text-end">Nilai (Rp)</th></tr></thead><tbody>${rows}</tbody>
      <tfoot class="table-light fw-bold"><tr><th>Total Bersih</th><td class="text-end" id="matrixGrand" data-group-total="${esc(d.kelompok.kelompok_id)}">${rp(total)}</td></tr></tfoot></table></div>
    ${edit && audit ? `<h6 class="mt-3">Alasan perubahan</h6><div class="row g-2" style="max-width:640px"><div class="col-md-6">${sel('rs', 'Alasan *', reasons, reasons[0])}</div><div class="col-md-6">${fld('rn', 'Catatan (wajib bila memilih Lainnya)')}</div></div>` : ''}
    ${edit ? `<div class="mt-3 d-flex flex-wrap gap-2"><button class="btn btn-outline-primary btn-lg" id="sv">💾 ${audit ? 'Simpan Perubahan' : 'Simpan Draft'}</button>${canSend ? `<button class="btn btn-primary btn-lg" id="sd">📤 ${st === 'dibuka' ? 'Kirim Ulang' : 'Kirim Laporan'}</button>` : ''}</div>` : ''}
    ${sg && sg.nama ? `<p class="mt-3 mb-0 small">Penandatangan: <b>${esc(sg.nama)}</b> (${esc(sg.jabatan)})</p>` : ''}${unlock}`;
  rebind();
  if (!edit) {
    $('kdBtn').onclick = () => lockBtn($('kdBtn'), 'Buka', async () => {
      await api('masukkanKodeAkses', { bulan: f.b, tahun: f.t, kode: v('kd') }); toast('Laporan dibuka. Silakan koreksi lalu kirim ulang.'); return vLaporan();
    }, 'Memeriksa...');
    return;
  }
  updateMatrixTotals();
  const inputs = () => [...document.querySelectorAll('#entryMatrix .matrix-input')], digits = i => i.value.replace(/\D/g, '');
  const changes = () => inputs().filter(i => (i.dataset.orig || '') !== digits(i));
  const reasonText = () => {
    if (v('rs').startsWith('Lainnya') && !v('rn')) throw new Error('Isi catatan bila memilih alasan Lainnya.');
    return v('rs') + (v('rn') ? ' — ' + v('rn') : '');
  };
  const save = async reason => (await api('saveLaporanBulan', { bulan: f.b, tahun: f.t, kelompok_id: f.k, version: d.version, edit_message: reason || '',
    items: inputs().map(i => ({ rincian_id: i.dataset.rincian, nominal: digits(i) })).filter(x => x.nominal !== '') })).version;
  $('sv').onclick = () => lockBtn($('sv'), audit ? 'Simpan Perubahan' : 'Simpan Draft', async () => {
    const ch = changes(); if (!ch.length) throw new Error('Belum ada perubahan untuk disimpan.');
    if (!audit) { await save(); toast('Draft tersimpan'); return vLaporan(); }
    const reason = reasonText();
    const line = i => `<li><b>${esc(names[i.dataset.rincian])}</b>: ${i.dataset.orig ? rp(i.dataset.orig) : 'kosong'} → ${digits(i) === '' ? '<span class="text-danger">dihapus</span>' : rp(digits(i))}</li>`;
    modal('Konfirmasi Perubahan', `<p>${ch.length} nilai akan diubah:</p><ul class="small">${ch.slice(0, 25).map(line).join('')}</ul><p class="small mb-0">Alasan: ${esc(reason)}</p>`, 'Ya, Simpan', async () => {
      await save(reason); toast('Perubahan tersimpan'); run(vLaporan);
    });
  });
  if (canSend) $('sd').onclick = () => lockBtn($('sd'), st === 'dibuka' ? 'Kirim Ulang' : 'Kirim Laporan', async () => {
    let ver = d.version;
    if (changes().length) {
      if (audit) throw new Error('Simpan perubahan terlebih dahulu (tombol Simpan Perubahan), baru kirim ulang.');
      ver = await save();
    }
    let getSig;
    modal(st === 'dibuka' ? 'Kirim Ulang Laporan' : 'Kirim Laporan',
      `<p class="small">Setelah dikirim, laporan <b>terkunci</b> dan mulai dihitung di rekap. Perubahan berikutnya butuh kode akses dari Admin.</p>` +
      fld('sn', 'Nama Penandatangan *', sg && sg.nama ? sg.nama : S.user.nama_lengkap) + fld('sj', 'Jabatan *', sg && sg.jabatan ? sg.jabatan : 'KU Kelompok') +
      '<label class="form-label small mb-1">Tanda tangan digital (opsional)</label><div><canvas id="sig" width="300" height="120" class="sig"></canvas></div><button type="button" id="sigClr" class="btn btn-sm btn-outline-secondary mt-1">Hapus tanda tangan</button>',
      'Ya, Kirim', async () => {
        await api('kirimLaporan', { bulan: f.b, tahun: f.t, kelompok_id: f.k, version: ver, nama_penandatangan: v('sn'), jabatan_penandatangan: v('sj'), ttd_data: getSig() });
        toast('Laporan berhasil dikirim'); run(vLaporan);
      });
    getSig = sigPad();
  });
}
function toKoreksi() { S.kf = { b: S.lp.b, t: S.lp.t, d: S.lp.d || S.user.nama_desa || WILAYAH[0], k: S.lp.k || S.user.kelompok_id || '' }; go('Laporan Koreksi'); }

function sigPad() {
  const c = $('sig'), x = c.getContext('2d'); let on = false, dirty = false;
  x.lineWidth = 2; x.lineCap = 'round';
  const p = e => { const r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * c.width / r.width, (t.clientY - r.top) * c.height / r.height]; };
  const st = e => { e.preventDefault(); on = true; x.beginPath(); x.moveTo(...p(e)); };
  const mv = e => { if (!on) return; e.preventDefault(); x.lineTo(...p(e)); x.stroke(); dirty = true; };
  const en = () => on = false;
  c.addEventListener('mousedown', st); c.addEventListener('mousemove', mv); addEventListener('mouseup', en);
  c.addEventListener('touchstart', st, { passive: false }); c.addEventListener('touchmove', mv, { passive: false }); c.addEventListener('touchend', en);
  $('sigClr').onclick = () => { x.clearRect(0, 0, c.width, c.height); dirty = false; };
  return () => dirty ? c.toDataURL('image/png') : '';
}

const lastEditLabel = (b, t) => { const x = new Date(t, b + 1, 1); return BLN[x.getMonth()] + ' ' + x.getFullYear(); };
const reportMatrix = (d, cell) => {
  const kelompok = d.kelompok.map(k => ({ kelompok_id: k.kelompok_id, nama_kelompok: k.nama_kelompok }));
  const rows = d.rincian.map(m => {
    const values = {}; let total = 0;
    kelompok.forEach(k => { const c = cell[k.kelompok_id + ':' + m.rincian_id]; if (c) { values[k.kelompok_id] = c.nominal; total += c.nominal; } });
    return { rincian_id: m.rincian_id, nama_rincian: m.nama_rincian, sifat: m.sifat, values, total };
  });
  const sg = r => r.sifat === 'pengurang' ? -1 : 1, per_kelompok = {};
  kelompok.forEach(k => per_kelompok[k.kelompok_id] = rows.reduce((a, r) => a + sg(r) * (r.values[k.kelompok_id] || 0), 0));
  return { kelompok, rows, ringkasan: { per_kelompok, total: kelompok.reduce((a, k) => a + per_kelompok[k.kelompok_id], 0) } };
};

function updateMatrixTotals() {
  const table = $('entryMatrix');
  if (!table || !table.querySelector('.matrix-input')) return;
  const num = i => Number(i.value.replace(/\D/g, '') || 0), sg = i => i.dataset.sifat === 'pengurang' ? -1 : 1;
  table.querySelectorAll('.matrix-input').forEach(i => i.classList.toggle('cell-changed', i.dataset.orig !== undefined && i.dataset.orig !== i.value.replace(/\D/g, '')));
  table.querySelectorAll('tbody tr').forEach(tr => {
    let sum = 0; tr.querySelectorAll('.matrix-input').forEach(i => sum += num(i));
    const rt = tr.querySelector('[data-row-total]'); if (rt) rt.textContent = rp(sum);
  });
  let grand = 0;
  table.querySelectorAll('[data-group-total]').forEach(td => {
    let sum = 0; table.querySelectorAll('.matrix-input').forEach(i => { if (i.dataset.kelompok === td.dataset.groupTotal) sum += sg(i) * num(i); });
    td.textContent = rp(sum); grand += sum;
  });
  $('matrixGrand').textContent = rp(grand);
}

// ---------- Status Laporan (Admin / KU Desa / Viewer) ----------
const STAT = { kosong: ['secondary', 'Belum diisi'], draft: ['warning text-dark', 'Draft'], terkirim: ['success', 'Terkirim 🔒'], dibuka: ['info text-dark', 'Dibuka (koreksi)'] };
async function vStatus() {
  const adm = S.user.role === 'admin_kabupaten', desa = S.user.role === 'operator_desa', n = now(), f = S.sf || (S.sf = { b: n.b, t: n.t, d: '' });
  const d = await api('getStatusLaporan', { bulan: f.b, tahun: f.t, nama_desa: f.d });
  S.sfList = d.list;
  const sent = d.list.filter(x => x.status === 'terkirim' || x.status === 'dibuka').length;
  $('view').innerHTML = `<div class="row g-2 mb-3 align-items-end">
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="fb">Bulan</label><select id="fb" class="form-select">${optBln(f.b)}</select></div>
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="ft">Tahun</label><select id="ft" class="form-select">${optThn(f.t)}</select></div>
    ${desa ? '' : `<div class="col-6 col-md-3"><label class="form-label small mb-1" for="fd">Wilayah</label><select id="fd" class="form-select"><option value="">Semua wilayah</option>${WILAYAH.map(x => `<option ${x === f.d ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`}</div>
    <div class="alert alert-light border py-2"><b>${sent}</b> dari <b>${d.list.length}</b> kelompok sudah mengirim laporan ${per(f.b, f.t)}.</div>
    ${tbl(['Wilayah', 'Kelompok', 'Status', 'Nilai Terisi', 'Dikirim', ...(adm ? ['Aksi'] : [])], d.list.map((x, i) => [esc(x.nama_desa), esc(x.nama_kelompok),
      `<span class="badge bg-${STAT[x.status][0]}">${STAT[x.status][1]}</span>${x.kode_aktif ? ' <span class="badge bg-dark" title="Ada kode akses aktif">🔑</span>' : ''}`, x.jumlah_nilai, esc(x.kirim_at || '—'),
      ...(adm ? [`<button class="btn btn-sm btn-outline-primary" onclick="editStatus(${i})">Lihat / Edit</button> ${x.status === 'terkirim' ? `<button class="btn btn-sm btn-outline-warning" onclick="kodeAkses(${i}).catch(e => toast(e.message, 'danger'))">🔑 Kode Akses</button>` : ''}`] : [])]))}`;
  bind(['fb', 'ft', 'fd'], () => { f.b = +$('fb').value; f.t = +$('ft').value; if ($('fd')) f.d = $('fd').value; run(vStatus); });
}
function editStatus(i) { const x = S.sfList[i]; S.lp = { b: S.sf.b, t: S.sf.t, d: x.nama_desa, k: x.kelompok_id }; go('Laporan'); }
async function kodeAkses(i) {
  const x = S.sfList[i], r = await api('buatKodeAkses', { bulan: S.sf.b, tahun: S.sf.t, kelompok_id: x.kelompok_id });
  modal('Kode Akses — ' + x.nama_kelompok, `<div class="text-center"><div class="display-4 fw-bold" style="letter-spacing:.2em">${r.kode}</div>
    <p class="mt-2 mb-0">Berikan kode ini ke operator kelompok. Berlaku <b>${r.berlaku_jam} jam</b> dan hanya <b>sekali pakai</b>. Kode baru membuat kode lama tidak berlaku.</p></div>`);
  run(vStatus);
}

// ---------- Laporan Koreksi: cetak blangko dari data Entry ----------
const koreksiCalc = (rincian, lap) => {
  const masuk = rincian.filter(m => m.sifat !== 'pengurang'), keluar = rincian.filter(m => m.sifat === 'pengurang');
  const val = m => Number(lap.cells[m.rincian_id] || 0), has = m => lap.cells[m.rincian_id] !== undefined;
  const jm = masuk.reduce((a, m) => a + val(m), 0), jk = keluar.reduce((a, m) => a + val(m), 0);
  return { masuk, keluar, val, has, jm, jk, saldo: jm - jk };
};
async function vKoreksi() {
  const role = S.user.role, kel = role === 'operator_kelompok', n = now(), f = S.kf || (S.kf = { b: n.b, t: n.t, d: '', k: '' });
  let pick = '';
  if (!kel) {
    if (role === 'operator_desa') f.d = S.user.nama_desa; else if (!f.d) f.d = WILAYAH[0];
    const gs = (await api('getMasterKelompok', { nama_desa: f.d })).kelompok.filter(g => g.status === 'aktif');
    if (!gs.some(g => String(g.kelompok_id) === String(f.k))) f.k = '';
    pick = `${role === 'operator_desa' ? '' : `<div class="col-6 col-md-3"><label class="form-label small mb-1" for="kw">Wilayah</label><select id="kw" class="form-select">${WILAYAH.map(x => `<option ${x === f.d ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`}
      <div class="col-6 col-md-3"><label class="form-label small mb-1" for="kk">Kelompok</label><select id="kk" class="form-select"><option value="">Semua kelompok</option>${gs.map(g => `<option value="${esc(g.kelompok_id)}" ${String(g.kelompok_id) === String(f.k) ? 'selected' : ''}>${esc(g.nama_kelompok)}</option>`).join('')}</select></div>`;
  }
  const d = await api('getLaporanKoreksi', { bulan: f.b, tahun: f.t, nama_desa: f.d, kelompok_id: f.k });
  S.kor = d;
  let body;
  if (!d.laporan.length) body = '<div class="alert alert-info">Belum ada kelompok.</div>';
  else if (d.laporan.length === 1) {
    const lap = d.laporan[0], c = koreksiCalc(d.rincian, lap), m = Math.max(c.masuk.length, c.keluar.length);
    const sh = (x, a) => x ? (c.has(x) ? rp(c.val(x)) : '<span class="text-muted">—</span>') : '';
    body = `<h6>${esc(lap.nama_kelompok)} — Wilayah ${esc(lap.nama_desa)} <span class="badge bg-${STAT[lap.status][0]}">${STAT[lap.status][1]}</span></h6>
      <div class="table-responsive"><table class="table table-bordered table-sm bg-white"><thead class="table-light"><tr><th>Uraian Pemasukan</th><th class="text-end">Jumlah</th><th>Uraian Pengeluaran</th><th class="text-end">Jumlah</th></tr></thead><tbody>
      <tr><td class="text-muted">Saldo bulan ${esc(f.b === 1 ? BLN[11] : BLN[f.b - 2])}</td><td></td><td></td><td></td></tr>
      ${Array.from({ length: m }, (_, i) => `<tr><td>${c.masuk[i] ? esc(c.masuk[i].nama_rincian) : ''}</td><td class="text-end">${sh(c.masuk[i])}</td><td>${c.keluar[i] ? esc(c.keluar[i].nama_rincian) : ''}</td><td class="text-end">${sh(c.keluar[i])}</td></tr>`).join('')}
      </tbody><tfoot class="table-light fw-bold"><tr><td>Jumlah pemasukan</td><td class="text-end">${rp(c.jm)}</td><td>Jumlah pengeluaran</td><td class="text-end">${rp(c.jk)}</td></tr><tr><td colspan="2"></td><td>Saldo</td><td class="text-end">${rp(c.saldo)}</td></tr></tfoot></table></div>`;
  } else {
    body = tbl(['Wilayah', 'Kelompok', 'Status', 'Pemasukan', 'Pengeluaran', 'Saldo'], d.laporan.map(l => { const c = koreksiCalc(d.rincian, l); return [esc(l.nama_desa), esc(l.nama_kelompok), `<span class="badge bg-${STAT[l.status][0]}">${STAT[l.status][1]}</span>`, N(c.jm), N(c.jk), N(c.saldo)]; }));
  }
  $('view').innerHTML = `<div class="row g-2 mb-3 align-items-end">
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="kb">Bulan</label><select id="kb" class="form-select">${optBln(f.b)}</select></div>
    <div class="col-6 col-md-2"><label class="form-label small mb-1" for="kt">Tahun</label><select id="kt" class="form-select">${optThn(f.t)}</select></div>${pick}
    <div class="col d-flex flex-wrap gap-2 justify-content-md-end"><button class="btn btn-outline-danger" onclick="cetakKoreksi('pdf')">PDF Blangko${d.laporan.length > 1 ? ' (semua, 1 halaman/kelompok)' : ''}</button><button class="btn btn-outline-success" onclick="cetakKoreksi('xls')">Excel</button></div></div>
    <p class="small text-muted">Blangko pencatatan dan pengoreksian bulanan. Isi diambil dari data Entry: rincian penambah masuk kolom <b>Pemasukan</b>, rincian pengurang (mis. Transport) masuk kolom <b>Pengeluaran</b>. Semua item dicetak, termasuk yang belum diisi. Kolom Tanggal dan Saldo bulan lalu dikosongkan untuk diisi tangan.</p>${body}`;
  bind(['kb', 'kt', 'kw', 'kk'], () => {
    f.b = +$('kb').value; f.t = +$('kt').value;
    if ($('kw') && $('kw').value !== f.d) { f.d = $('kw').value; f.k = ''; } else if ($('kk')) f.k = $('kk').value;
    run(vKoreksi);
  });
}
function cetakKoreksi(kind) {
  const d = S.kor, f = S.kf; if (!d || !d.laporan.length) return toast('Belum ada data untuk dicetak', 'warning');
  const fn = `Blangko_${d.laporan.length === 1 ? d.laporan[0].nama_kelompok.replace(/[^\w-]+/g, '_') : (f.d || 'Semua')}_${f.t}-${f.b}`;
  kind === 'pdf' ? koreksiPdf(d.rincian, d.laporan, f, fn) : koreksiXls(d.rincian, d.laporan, f, fn);
}
function koreksiPdf(rincian, laporan, f, fn) {
  const d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = d.internal.pageSize.getWidth(), prev = f.b === 1 ? BLN[11] : BLN[f.b - 2];
  laporan.forEach((lap, idx) => {
    if (idx) d.addPage();
    const c = koreksiCalc(rincian, lap), n = Math.max(c.masuk.length, c.keluar.length), fm = x => Number(x).toLocaleString('id-ID');
    const sh = x => x && c.has(x) ? fm(c.val(x)) : '';
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text('DAERAH BLORA', W / 2, 12, { align: 'center' });
    d.setFontSize(11); d.text(`LAPORAN KEUANGAN KELOMPOK ${lap.nama_kelompok.toUpperCase()} — DESA ${lap.nama_desa.toUpperCase()}`, W / 2, 18, { align: 'center' });
    d.setFont('helvetica', 'normal'); d.setFontSize(10);
    d.text(`BULAN ${BLN[f.b - 1].toUpperCase()} ${f.t}` + (lap.status === 'draft' ? '   (DRAFT — belum dikirim)' : lap.status === 'kosong' ? '   (belum diisi)' : ''), W / 2, 24, { align: 'center' });
    const body = [['', '', `Saldo bulan ${prev}`, '', '', '', '', '']];
    for (let i = 0; i < n + 3; i++) { const a = c.masuk[i], b = c.keluar[i]; body.push([a ? i + 1 : '', '', a ? a.nama_rincian : '', sh(a), b ? i + 1 : '', '', b ? b.nama_rincian : '', sh(b)]); }
    d.autoTable({ startY: 28, theme: 'grid', head: [['No', 'Tanggal', 'Uraian Pemasukan', 'Jumlah (Rp)', 'No', 'Tanggal', 'Uraian Pengeluaran', 'Jumlah (Rp)']], body,
      foot: [['', '', 'Jumlah pemasukan', fm(c.jm), '', '', 'Jumlah pengeluaran', fm(c.jk)], ['', '', '', '', '', '', 'Saldo', fm(c.saldo)]],
      styles: { fontSize: 8, cellPadding: 1.2, lineColor: [120, 120, 120], lineWidth: .1, textColor: 20 }, headStyles: { fillColor: [21, 83, 50] },
      footStyles: { fillColor: [235, 235, 235], textColor: 0, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 20 }, 3: { cellWidth: 30, halign: 'right' }, 4: { cellWidth: 9, halign: 'center' }, 5: { cellWidth: 20 }, 7: { cellWidth: 30, halign: 'right' } } });
    drawSign(d, W, d.lastAutoTable.finalY + 10, lap.penandatangan || {});
  });
  d.save(fn + '.pdf');
}
function koreksiXls(rincian, laporan, f, fn) {
  const wb = XLSX.utils.book_new(), used = new Set(), prev = f.b === 1 ? BLN[11] : BLN[f.b - 2];
  laporan.forEach(lap => {
    const c = koreksiCalc(rincian, lap), n = Math.max(c.masuk.length, c.keluar.length), sh = x => x && c.has(x) ? c.val(x) : '';
    const aoa = [['DAERAH BLORA'], [`LAPORAN KEUANGAN KELOMPOK ${lap.nama_kelompok.toUpperCase()} — DESA ${lap.nama_desa.toUpperCase()}`], [`BULAN ${BLN[f.b - 1].toUpperCase()} ${f.t}`], [],
      ['No', 'Tanggal', 'Uraian Pemasukan', 'Jumlah (Rp)', 'No', 'Tanggal', 'Uraian Pengeluaran', 'Jumlah (Rp)'], ['', '', `Saldo bulan ${prev}`, '', '', '', '', '']];
    for (let i = 0; i < n + 3; i++) { const a = c.masuk[i], b = c.keluar[i]; aoa.push([a ? i + 1 : '', '', a ? a.nama_rincian : '', sh(a), b ? i + 1 : '', '', b ? b.nama_rincian : '', sh(b)]); }
    aoa.push(['', '', 'Jumlah pemasukan', c.jm, '', '', 'Jumlah pengeluaran', c.jk], ['', '', '', '', '', '', 'Saldo', c.saldo]);
    let nm = lap.nama_kelompok.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) || 'Kelompok', i = 1; while (used.has(nm)) nm = nm.slice(0, 26) + ' ' + (++i); used.add(nm);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), nm);
  });
  XLSX.writeFile(wb, fn + '.xlsx');
}

// ---------- 3. Rekap (Admin & Viewer) ----------
async function vRekap() {
  const n = now(), f = S.rf || (S.rf = { m: 'mx', b: n.b, t: n.t, d: '', g: '' });
  const adm = S.user.role === 'admin_kabupaten', desaU = S.user.role === 'operator_desa';
  if (adm && !S.master.length) S.master = (await api('getMasterRincian')).rincian;
  S.exDetail = null;
  let mx = null, groupOptions = '';
  if (desaU) { f.m = 'ds'; S.desa = [S.user.nama_desa]; }
  else if (f.m === 'mx' || !S.desa.length) { mx = await api('getRekapMatriks', { bulan: f.b, tahun: f.t }); S.desa = mx.desa; }
  if (!S.desa.includes(f.d)) { f.d = S.desa[0] || ''; f.g = ''; }
  let inner = '<div class="text-muted">Belum ada wilayah.</div>';
  if (f.m === 'mx') {
    const D = mx.desa, R = mx.ringkasan;
    const grand = ['Grand Total', ...D.map(x => R.per_desa[x] || 0), R.total];
    const head = ['Nama Rincian', ...D, 'Total'];
    S.ex = { title: 'Rekap Penerimaan se-Daerah Blora', sub: per(f.b, f.t), head,
      body: mx.rows.map(r => [rn(r), ...D.map(x => r.values[x] || 0), r.total]), foot: [grand],
      signer: userSigner(), fn: `Rekap_${f.t}-${f.b}` };
    inner = `<h6>Rekap Penerimaan se-Daerah Blora</h6>` + tbl(head.map(esc), mx.rows.map(r => [esc(rn(r)), ...D.map(x => N(r.values[x] || 0)), N(r.total)]),
      `<tfoot class="fw-bold"><tr>${grand.map((c, i) => `<td>${i ? N(c) : c}</td>`).join('')}</tr></tfoot>`);
  } else if (f.d) {
    const [p, g] = await Promise.all([
      api('getRekapPerDesa', { nama_desa: f.d, bulan: f.b, tahun: f.t }),
      api('getRekapKelompok', { nama_desa: f.d, bulan: f.b, tahun: f.t })
    ]);
    if (!g.kelompok.some(k => String(k.kelompok_id) === String(f.g))) f.g = '';
    groupOptions = groupChoices(g.kelompok, f.g);
    const chosen = g.kelompok.find(k => String(k.kelompok_id) === String(f.g));
    const focus = filteredGroupMatrix(g, f.g);
    const rows = f.g ? p.transaksi.filter(t => String(t.kelompok_id || '__lama__') === String(f.g)) : p.transaksi;
    const full = [];
    focus.kelompok.forEach(k => focus.rows.forEach(r => full.push([per(f.b, f.t), k.nama_kelompok, rn(r), Number(r.values[k.kelompok_id] || 0)])));
    const title = chosen ? `Kelompok ${chosen.nama_kelompok} — Wilayah ${f.d}` : `Seluruh Kelompok — Wilayah ${f.d}`;
    S.pd = p.transaksi; // Simpan daftar lengkap untuk validasi Edit Admin.
    S.rekapGroups = g.kelompok.filter(x => x.kelompok_id !== '__lama__');
    S.ex = matrixExport(focus, 'Matriks ' + title, f,
      `Matriks_${f.d}_${f.g || 'Semua'}_${f.t}-${f.b}`, userSigner());
    S.exDetail = {
      title: 'Laporan Detail ' + title, sub: per(f.b, f.t),
      head: ['Periode', 'Kelompok', 'Rincian', 'Nominal'],
      body: full,
      foot: [['', '', 'Grand Total', focus.ringkasan.total]], signer: userSigner(),
      fn: `Detail_${f.d}_${f.g || 'Semua'}_${f.t}-${f.b}`
    };
    inner = `<h6>Rincian per Kelompok — ${esc(f.d)}</h6>
      <p class="small text-muted">Baris = indikator/rincian; kolom = nama kelompok di wilayah ${esc(f.d)}. Tanda — menunjukkan belum ada nilai yang diinput.</p>
      ${groupMatrixTable(focus)}
      <div class="d-flex justify-content-between align-items-center mt-4 mb-2"><h6 class="mb-0">Detail Semua Item <small class="text-muted">(yang belum diisi tampil Rp 0)</small></h6><div class="d-flex flex-wrap gap-2">${detailBtns}</div></div>
      ${tbl(['Periode', 'Kelompok', 'Rincian', 'Nominal'],
        full.map(x => [esc(x[0]), esc(x[1]), esc(x[2]), N(x[3])]),
        `<tfoot class="fw-bold"><tr><td colspan="3" class="text-end">Grand Total</td><td>${N(focus.ringkasan.total)}</td></tr></tfoot>`)}`;
  }
  $('view').innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3 align-items-end">
    ${desaU ? '' : `<div class="btn-group"><button class="btn btn-${f.m === 'mx' ? 'primary' : 'outline-primary'}" onclick="S.rf.m='mx';run(vRekap)">Matriks Gabungan</button><button class="btn btn-${f.m === 'ds' ? 'primary' : 'outline-primary'}" onclick="S.rf.m='ds';run(vRekap)">Per Wilayah</button></div>`}
    <div><label class="form-label small mb-1" for="fb">Bulan</label><select id="fb" class="form-select">${optBln(f.b, 1)}</select></div>
    <div><label class="form-label small mb-1" for="ft">Tahun</label><select id="ft" class="form-select">${optThn(f.t)}</select></div>
    ${f.m === 'ds' ? `<div><label class="form-label small mb-1" for="fd">Wilayah</label><select id="fd" class="form-select">${S.desa.map(x => `<option ${x == f.d ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
    <div><label class="form-label small mb-1" for="fg">Lihat kelompok</label><select id="fg" class="form-select">${groupOptions}</select></div>` : ''}
    <span class="ms-auto d-flex flex-wrap gap-2">${adm && f.m === 'ds' ? '<button class="btn btn-primary" onclick="editLaporanAdmin()">✏️ Edit Laporan</button>' : ''}${exBtns}</span></div><p class="small text-muted">Rekap hanya menghitung laporan kelompok yang sudah <b>dikirim</b>. Cek kelengkapan di menu Status Laporan.</p>${inner}`;
  bind(['fb', 'ft', 'fd', 'fg'], () => {
    f.b = +$('fb').value; f.t = +$('ft').value;
    if ($('fd')) {
      const nextRegion = $('fd').value;
      if (nextRegion !== f.d) { f.d = nextRegion; f.g = ''; }
      else if ($('fg')) f.g = $('fg').value;
    }
    run(vRekap);
  });
}

function editLaporanAdmin() { S.lp = { b: S.rf.b, t: S.rf.t, d: S.rf.d, k: S.rf.g }; go('Laporan'); }

// ---------- 4. Master Rincian (Admin) ----------
async function vMaster() {
  S.master = (await api('getMasterRincian')).rincian;
  $('view').innerHTML = `<div class="d-flex justify-content-between mb-3"><h5 class="mb-0">Master Rincian</h5><button class="btn btn-primary" onclick="masterForm()">+ Tambah Rincian</button></div>
    <p class="small text-muted">Kode rincian bersifat netral (R001, R002, ...), tanpa jenis pemasukan atau pengeluaran. Rincian bersifat <b>Pengurang</b> (misalnya Transport) dikurangkan dari total kelompok; sisanya dijumlahkan.</p>
    ${tbl(['Urutan', 'Kode', 'Nama Rincian', 'Sifat', 'Status', 'Aksi'], S.master.map(m => [m.urutan, esc(m.kode_rincian), esc(m.nama_rincian), m.sifat === 'pengurang' ? '<span class="badge bg-danger">Pengurang (−)</span>' : '<span class="badge bg-light text-dark border">Penambah</span>', `<span class="badge bg-${m.status === 'aktif' ? 'primary' : 'secondary'}">${esc(m.status)}</span>`, `<button class="btn btn-sm btn-outline-primary" onclick="masterForm('${esc(m.rincian_id)}')">Edit</button>`]))}`;
}

function masterForm(id) {
  const m = S.master.find(x => x.rincian_id === id) || { urutan: '', kode_rincian: '', nama_rincian: '', status: 'aktif', sifat: 'tambah' };
  modal(id ? 'Edit Rincian' : 'Tambah Rincian',
    fld('mu', 'Urutan (kosongkan = paling akhir)', m.urutan, 'number') + fld('mk', 'Kode (kosongkan = otomatis, contoh R001)', m.kode_rincian) + fld('mn', 'Nama Rincian *', m.nama_rincian) + sel('mf', 'Sifat (tambah = dijumlahkan, pengurang = dikurangkan dari total kelompok)', ['tambah', 'pengurang'], m.sifat || 'tambah') + sel('ms', 'Status', ['aktif', 'nonaktif'], m.status),
    'Simpan', async () => {
      await api('saveMasterRincian', { mode: id ? 'edit' : 'add', rincian_id: id, urutan: v('mu'), kode_rincian: v('mk'), nama_rincian: v('mn'), sifat: v('mf'), status: v('ms') });
      toast('Rincian tersimpan'); run(vMaster);
    });
}

// ---------- 5. Master Kelompok (Admin Kabupaten) ----------
async function vGroups() {
  const wilayah = S.gf || (S.gf = 'Utara');
  const g = await api('getMasterKelompok', { nama_desa: wilayah });
  S.groups = g.kelompok;
  $('view').innerHTML = `<div class="d-flex flex-wrap gap-2 justify-content-between mb-3 align-items-center">
    <div><h5 class="mb-1">Master Kelompok</h5><small class="text-muted">Kelompok berada di bawah satu wilayah operator. Jumlah tiap wilayah boleh berbeda.</small></div>
    <div class="d-flex gap-2"><select id="gw" class="form-select">${WILAYAH.map(x => `<option ${x === wilayah ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="btn btn-primary text-nowrap" onclick="groupForm()">+ Tambah Kelompok</button></div>
  </div>
  ${tbl(['Urutan', 'Kode', 'Nama Kelompok', 'Status', 'Aksi'], S.groups.map(g => [g.urutan, esc(g.kode_kelompok), esc(g.nama_kelompok), `<span class="badge bg-${g.status === 'aktif' ? 'primary' : 'secondary'}">${esc(g.status)}</span>`, `<div class="d-flex gap-1"><button class="btn btn-sm btn-outline-primary" onclick="groupForm('${esc(g.kelompok_id)}')">Edit</button><button class="btn btn-sm btn-outline-danger" onclick="deleteGroup('${esc(g.kelompok_id)}')">Hapus</button></div>`]))}
  <p class="small text-muted">Tidak perlu membuat kelompok dengan jumlah sama di setiap wilayah. Kelompok nonaktif tetap ditampilkan pada riwayat lama, tetapi tidak muncul untuk entri baru.</p>`;
  $('gw').onchange = () => { S.gf = $('gw').value; run(vGroups); };
}
function groupForm(id) {
  const g = S.groups.find(x => x.kelompok_id === id);
  const wilayah = S.gf || 'Utara';
  modal(g ? `Edit Kelompok — ${wilayah}` : `Tambah Kelompok — ${wilayah}`,
    `<p class="small text-muted">Wilayah: <b>${esc(wilayah)}</b></p>` +
    fld('gno', 'Urutan (kosongkan = paling akhir)', g ? g.urutan : '', 'number') +
    fld('gcode', 'Kode Kelompok (kosongkan = otomatis)', g ? g.kode_kelompok : '') +
    fld('gname', 'Nama Kelompok *', g ? g.nama_kelompok : '') +
    sel('gstatus', 'Status', ['aktif', 'nonaktif'], g ? g.status : 'aktif'),
    'Simpan', async () => {
      await api('saveMasterKelompok', { mode: g ? 'edit' : 'add', kelompok_id: id, nama_desa: wilayah,
        urutan: v('gno'), kode_kelompok: v('gcode'), nama_kelompok: v('gname'), status: v('gstatus') });
      toast('Kelompok berhasil disimpan'); await vGroups();
    });
}


// Hapus fisik hanya diperbolehkan untuk kelompok yang belum dipakai transaksi.
// Kelompok yang pernah digunakan harus dinonaktifkan melalui Edit.
function deleteGroup(id) {
  const group = (S.groups || []).find(x => x.kelompok_id === id);
  if (!group) { toast('Kelompok tidak ditemukan. Muat ulang halaman.', 'warning'); return; }
  modal('Hapus Kelompok',
    `<p>Hapus kelompok <b>${esc(group.nama_kelompok)}</b> dari wilayah <b>${esc(group.nama_desa)}</b>?</p>` +
    '<p class="small text-muted mb-0">Kelompok yang sudah memiliki riwayat transaksi tidak dapat dihapus permanen. Gunakan status Nonaktif pada menu Edit untuk menyembunyikannya dari entri baru.</p>',
    'Ya, Hapus', async () => {
      const result = await api('deleteMasterKelompok', {kelompok_id: id});
      toast(result.message || 'Kelompok berhasil dihapus');
      await vGroups();
    });
}

// ---------- 5. Manajemen Akun (Admin) ----------
const ROLE = { admin_kabupaten: 'Admin', operator_desa: 'KU Desa', operator_kelompok: 'KU Kelompok', viewer: 'Viewer' };
async function vUsers() {
  const [u, g] = await Promise.all([api('getUsers'), api('getMasterKelompok')]);
  S.users = u.users; const gm = {}; g.kelompok.forEach(k => gm[k.kelompok_id] = k.nama_kelompok);
  $('view').innerHTML = `<div class="d-flex flex-wrap justify-content-between gap-2 mb-3"><h5 class="mb-0">Manajemen Akun</h5><span class="d-flex gap-2"><button class="btn btn-outline-primary" onclick="genUsers()">⚙️ Buat Akun Semua Kelompok</button><button class="btn btn-primary" onclick="userForm()">+ Tambah Viewer</button></span></div>
    <p class="small text-muted">Akun KU Desa (6 wilayah) melihat rekap wilayahnya. Akun KU Kelompok (satu per kelompok) mengisi laporannya sendiri. Admin dapat mengubah nama, jabatan, status, dan mereset kata sandi. Kata sandi tersimpan sebagai teks biasa di sheet <b>Users</b> (kolom <code>password</code>); akun lama yang masih berisi kode panjang menjadi terbaca setelah di-<i>reset</i>.</p>
    ${tbl(['Username', 'Nama Lengkap', 'Jabatan', 'Wilayah', 'Kelompok', 'Role', 'Status', 'Aksi'], S.users.map(x => [esc(x.username), esc(x.nama_lengkap), esc(x.jabatan), esc(x.nama_desa), esc(gm[x.kelompok_id] || ''), esc(ROLE[x.role] || x.role), `<span class="badge bg-${x.status === 'aktif' ? 'primary' : 'secondary'}">${esc(x.status)}</span>`,
      `<button class="btn btn-sm btn-outline-primary" onclick="userForm('${esc(x.user_id)}')">Edit</button> <button class="btn btn-sm btn-outline-warning" onclick="resetPw('${esc(x.user_id)}')">Reset Password</button>`]))}`;
}
function genUsers() {
  modal('Buat Akun Semua Kelompok', '<p>Sistem membuat satu akun untuk setiap kelompok aktif yang <b>belum punya akun</b> (username dari kode kelompok, kata sandi acak). Daftar username dan kata sandi diunduh otomatis sebagai Excel dan hanya ditampilkan <b>sekali</b>.</p>', 'Buat Akun', async () => {
    const r = await api('generateAkunKelompok');
    if (!r.dibuat.length) { toast('Semua kelompok aktif sudah punya akun', 'warning'); return; }
    const ws = XLSX.utils.aoa_to_sheet([['Wilayah', 'Kelompok', 'Username', 'Password'], ...r.dibuat.map(x => [x.nama_desa, x.nama_kelompok, x.username, x.password])]), wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Akun Kelompok'); XLSX.writeFile(wb, 'Akun_Kelompok.xlsx');
    toast(r.dibuat.length + ' akun dibuat. File Excel berisi kata sandi sudah diunduh.');
    run(vUsers);
  });
}

function userForm(id) {
  const u = id ? S.users.find(x => x.user_id === id) : null;
  const fixed = !!(u && (u.role === 'operator_desa' || u.role === 'operator_kelompok'));
  modal(u ? 'Edit Akun — ' + u.username : 'Tambah Viewer',
    fld('uu', 'Username *', u ? u.username : '') + (fixed ? '<div class="form-text mb-2">Username akun operator bersifat tetap dan tidak dapat diubah.</div>' : '') +
    (u ? '' : fld('up', 'Password awal * (min. 8 karakter)', '', 'password')) +
    fld('un', 'Nama Lengkap *', u ? u.nama_lengkap : '') + jabSel(u ? u.jabatan : 'Viewer') +
    (fixed ? fld('ud', 'Wilayah (tetap)', u.nama_desa) : '') +
    (u ? sel('us', 'Status', ['aktif', 'nonaktif'], u.status) : '<div class="small text-muted">Akun baru dibuat sebagai Viewer (hanya baca).</div>'),
    'Simpan', async () => {
      const p = { mode: u ? 'edit' : 'add', user_id: id, nama_lengkap: v('un'), jabatan: v('uj'), nama_desa: fixed ? u.nama_desa : '' };
      p.username = fixed ? u.username : v('uu');
      if (u) p.status = v('us'); else { p.password = $('up').value; p.role = 'viewer'; }
      await api('saveUser', p); toast('Akun tersimpan'); run(vUsers);
    });
  if (fixed) { $('uu').readOnly = true; $('ud').readOnly = true; }
}

function resetPw(id) {
  const u = S.users.find(x => x.user_id === id);
  modal('Reset Password — ' + u.username, fld('rp', 'Password baru (min. 8 karakter)', '', 'text'), 'Reset Password', async () => {
    await api('resetUserPassword', { user_id: id, new_password: $('rp').value }); toast('Password berhasil direset');
  });
}

// ---------- Ekspor ----------
function exportXls(which = 'matrix') {
  const e = which === 'detail' ? S.exDetail : S.ex; if (!e) return toast('Belum ada data untuk diekspor', 'warning');
  const ws = XLSX.utils.aoa_to_sheet([['DAERAH BLORA'], [e.title], [e.sub], [], e.head, ...e.body, ...(e.foot || [])]), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan'); XLSX.writeFile(wb, e.fn + '.xlsx');
}

// Pengesahan: kiri Pembina 994, tengah Penerima KIDA Blora, kanan penandatangan (KU Kelompok / KU Desa / KU Daerah).
function drawSign(d, W, y, s) {
  if (y > d.internal.pageSize.getHeight() - 45) { d.addPage(); y = 20; }
  const cw = (W - 28) / 3, cx = [14 + cw / 2, 14 + cw * 1.5, 14 + cw * 2.5];
  const jab = s.jabatan === 'Admin Kabupaten' ? 'KU Daerah' : (s.jabatan || '');
  d.setFont('helvetica', 'normal'); d.setFontSize(10);
  d.text('Blora, ' + new Date().toLocaleDateString('id-ID', { dateStyle: 'long' }), cx[2], y, { align: 'center' });
  d.text('Pembina 994', cx[0], y + 5, { align: 'center' });
  d.text('Penerima KIDA Blora', cx[1], y + 5, { align: 'center' });
  d.text(jab, cx[2], y + 5, { align: 'center' });
  if (s.ttd_data) d.addImage(s.ttd_data, 'PNG', cx[2] - 20, y + 7, 40, 16);
  d.text('(..............................)', cx[0], y + 30, { align: 'center' });
  d.text('(..............................)', cx[1], y + 30, { align: 'center' });
  d.setFont('helvetica', 'bold'); d.text(s.nama || '', cx[2], y + 30, { align: 'center' });
}

function exportPdf(which = 'matrix') {
  const e = which === 'detail' ? S.exDetail : S.ex; if (!e) return toast('Belum ada data untuk diekspor', 'warning');
  const d = new window.jspdf.jsPDF({ orientation: e.head.length > 5 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' }), W = d.internal.pageSize.getWidth();
  const f = r => r.map(c => typeof c === 'number' ? c.toLocaleString('id-ID') : c), cs = {};
  ((e.body && e.body[0]) || (e.foot && e.foot[0]) || []).forEach((c, i) => { if (typeof c === 'number') cs[i] = { halign: 'right' }; });
  d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text('DAERAH BLORA', W / 2, 14, { align: 'center' });
  d.setFontSize(11); d.text(e.title.toUpperCase(), W / 2, 20, { align: 'center' });
  d.setFont('helvetica', 'normal'); d.setFontSize(10); d.text('Periode: ' + e.sub, W / 2, 26, { align: 'center' });
  d.setLineWidth(.6); d.line(14, 29, W - 14, 29);
  d.autoTable({ startY: 33, head: [e.head], body: e.body.map(f), foot: e.foot.map(f), styles: { fontSize: 8.5 }, headStyles: { fillColor: [21, 83, 50] }, footStyles: { fillColor: [230, 230, 230], textColor: 0 }, columnStyles: cs, horizontalPageBreak: true, horizontalPageBreakRepeat: 0 });
  drawSign(d, W, d.lastAutoTable.finalY + 12, e.signer || {});
  d.save(e.fn + '.pdf');
}

$('burger').onclick = () => document.body.classList.toggle(innerWidth < 992 ? 'open' : 'collapsed');
$('scrim').onclick = () => document.body.classList.remove('open');

start();
