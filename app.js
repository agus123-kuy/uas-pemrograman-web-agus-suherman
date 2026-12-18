// Logika utama aplikasi BayarKita (Vanilla JS ES6+)
const STORAGE_KEY_HISTORY = 'bayarkita_transactions_v1';
const STORAGE_KEY_SALDO = 'bayarkita_saldo_v1';
const STORAGE_KEY_SPP = 'bayarkita_spp_status_v1';
const STORAGE_KEY_THEME = 'bayarkita_theme_v1';

const state = {
  saldo: Number(localStorage.getItem(STORAGE_KEY_SALDO)) || 5000000,
  hideSaldo: false,
  transactions: JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORY) || '[]'),
  paidSppCodes: JSON.parse(localStorage.getItem(STORAGE_KEY_SPP) || '[]'),
  currentBillCat: 'pln',
  activeBillResult: null,
  selectedMethod: null,
  sppMode: 'nim',
  activeSppNim: null,
  selectedSppCodes: new Set(),
  selectedProvider: null,
  topupTab: 'pulsa',
  selectedTopupItem: null,
  qrisTimer: null,
  lastReceipt: null
};

const formatRp = (num) => 'Rp' + Number(num || 0).toLocaleString('id-ID');
const genTxId = () => 'BK' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
const genVA = (bank = 'BCA') => {
  const prefix = { BCA: '3901', BNI: '8808', Mandiri: '8950' }[bank] || '3901';
  return prefix + Math.floor(1000000000 + Math.random() * 9000000000);
};
const genTellerCode = () => 'TLR-' + Math.floor(100000 + Math.random() * 900000);

function saveState() {
  localStorage.setItem(STORAGE_KEY_SALDO, String(state.saldo));
  localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.transactions));
  localStorage.setItem(STORAGE_KEY_SPP, JSON.stringify(state.paidSppCodes));
  updateSaldoUI();
  updateHistoryBadge();
  renderRecentTransactions();
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-slate-800 text-white dark:bg-slate-700'
  };
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    info: 'fa-circle-info'
  };
  const el = document.createElement('div');
  el.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2.5 pointer-events-auto transition-all duration-300`;
  el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-sm"></i><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

function showLoading(text = 'Memproses pembayaran...') {
  document.getElementById('loading-text').textContent = text;
  document.getElementById('loading-overlay').classList.remove('hidden');
}

function hideLoading() {
  document.getElementById('loading-overlay').classList.add('hidden');
}

// Theme Dark / Light
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME);
  if (saved === 'dark') document.documentElement.classList.add('dark');
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
  });
}

// SPA Navigation
function navigateTo(view) {
  document.querySelectorAll('.spa-section').forEach((sec) => sec.classList.add('hidden'));
  const target = document.getElementById(`view-${view}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-tab-desktop, .nav-tab-mobile').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === view);
  });

  if (view === 'riwayat') renderHistoryTable();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateSaldoUI() {
  const el = document.getElementById('display-saldo');
  el.textContent = state.hideSaldo ? 'Rp••••••••' : formatRp(state.saldo);
}

function updateHistoryBadge() {
  const badge = document.getElementById('badge-history');
  if (state.transactions.length > 0) {
    badge.textContent = state.transactions.length;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function renderRecentTransactions() {
  const wrap = document.getElementById('recent-transactions');
  if (!state.transactions.length) {
    wrap.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">Belum ada transaksi. Coba bayar tagihan atau isi pulsa!</p>`;
    return;
  }
  wrap.innerHTML = state.transactions.slice(0, 3).map((tx) => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
      <div class="min-w-0 pr-2">
        <p class="font-semibold text-xs truncate">${tx.title}</p>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">${tx.date} • ${tx.method}</p>
      </div>
      <div class="text-right shrink-0">
        <p class="font-bold text-xs text-brand-700 dark:text-brand-400">${formatRp(tx.total)}</p>
        <button type="button" onclick="openReceiptById('${tx.id}')" class="text-[10px] text-slate-500 underline hover:text-brand-600">Lihat struk</button>
      </div>
    </div>
  `).join('');
}

// Reusable Payment Method Selector (VA, QRIS with countdown, Teller)
function buildPaymentMethodsHTML(scope) {
  return `
    <div>
      <p class="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Pilih Metode Pembayaran</p>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button type="button" data-pay-method="VA" data-pay-scope="${scope}" class="pay-method-btn p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-left hover:border-brand-500 transition">
          <div class="flex items-center gap-2 text-xs font-bold"><i class="fa-solid fa-building-columns text-brand-600"></i> Virtual Account</div>
          <p class="text-[10px] text-slate-500 mt-0.5">BCA / BNI / Mandiri</p>
        </button>
        <button type="button" data-pay-method="QRIS" data-pay-scope="${scope}" class="pay-method-btn p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-left hover:border-brand-500 transition">
          <div class="flex items-center gap-2 text-xs font-bold"><i class="fa-solid fa-qrcode text-emerald-600"></i> QRIS</div>
          <p class="text-[10px] text-slate-500 mt-0.5">Scan QR &amp; Timer 5 menit</p>
        </button>
        <button type="button" data-pay-method="Teller" data-pay-scope="${scope}" class="pay-method-btn p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-left hover:border-brand-500 transition">
          <div class="flex items-center gap-2 text-xs font-bold"><i class="fa-solid fa-store text-amber-600"></i> Teller / Kasir</div>
          <p class="text-[10px] text-slate-500 mt-0.5">Kode bayar tunai</p>
        </button>
      </div>
    </div>
    <div id="method-detail-${scope}" class="hidden rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-2"></div>
    <button type="button" id="btn-pay-${scope}" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-sm">
      <i class="fa-solid fa-shield-halved"></i> Bayar Sekarang
    </button>
  `;
}

function attachPaymentHandlers(scope, getAmountAndPayload) {
  const container = document.getElementById(
    scope === 'bill' ? 'bill-payment-section' : scope === 'spp' ? 'spp-checkout-bar' : 'pulsa-payment-section'
  );
  if (!container) return;

  const detailBox = document.getElementById(`method-detail-${scope}`);
  state.selectedMethod = null;
  if (state.qrisTimer) clearInterval(state.qrisTimer);

  container.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const method = btn.dataset.payMethod;
      state.selectedMethod = method;
      container.querySelectorAll('.pay-method-btn').forEach((b) => {
        b.classList.remove('border-brand-600', 'bg-brand-50', 'dark:bg-brand-900/20', 'ring-1', 'ring-brand-500');
      });
      btn.classList.add('border-brand-600', 'bg-brand-50', 'dark:bg-brand-900/20', 'ring-1', 'ring-brand-500');

      if (state.qrisTimer) clearInterval(state.qrisTimer);
      detailBox.classList.remove('hidden');

      if (method === 'VA') {
        const vaNum = genVA('BCA');
        detailBox.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold">Virtual Account BCA (Simulasi)</span>
            <select id="va-bank-${scope}" class="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px]">
              <option value="BCA">BCA</option>
              <option value="BNI">BNI</option>
              <option value="Mandiri">Mandiri</option>
            </select>
          </div>
          <p id="va-num-${scope}" class="font-mono text-base font-extrabold text-brand-700 dark:text-brand-400 tracking-wider">${vaNum}</p>
          <p class="text-[11px] text-slate-500">Salin nomor VA di atas ke m-Banking / ATM, lalu klik <strong>Bayar Sekarang</strong> untuk menyelesaikan simulasi.</p>
        `;
        document.getElementById(`va-bank-${scope}`).addEventListener('change', (e) => {
          document.getElementById(`va-num-${scope}`).textContent = genVA(e.target.value);
        });
      } else if (method === 'QRIS') {
        let remaining = 300;
        detailBox.innerHTML = `
          <div class="flex flex-col sm:flex-row items-center gap-4">
            <div id="qris-canvas-${scope}" class="bg-white p-2 rounded-xl border border-slate-200 shrink-0"></div>
            <div class="space-y-1 text-center sm:text-left">
              <p class="font-bold">Scan QRIS BayarKita</p>
              <p class="text-[11px] text-slate-500">Gunakan e-Wallet atau m-Banking yang mendukung QRIS.</p>
              <p class="text-xs font-semibold text-rose-600">Batas waktu: <span id="qris-timer-${scope}" class="font-mono">05:00</span></p>
            </div>
          </div>
        `;
        const qrisTarget = document.getElementById(`qris-canvas-${scope}`);
        if (window.QRCode) {
          new QRCode(qrisTarget, { text: `BAYARKITA-SIM-${Date.now()}`, width: 96, height: 96 });
        } else {
          qrisTarget.innerHTML = `<div class="w-24 h-24 bg-slate-200 flex items-center justify-center text-[10px]">QRIS</div>`;
        }
        state.qrisTimer = setInterval(() => {
          remaining--;
          const tEl = document.getElementById(`qris-timer-${scope}`);
          if (!tEl || remaining <= 0) {
            clearInterval(state.qrisTimer);
            if (tEl) tEl.textContent = 'Kedaluwarsa';
            return;
          }
          const m = String(Math.floor(remaining / 60)).padStart(2, '0');
          const s = String(remaining % 60).padStart(2, '0');
          tEl.textContent = `${m}:${s}`;
        }, 1000);
      } else {
        const code = genTellerCode();
        detailBox.innerHTML = `
          <p class="font-bold">Kode Pembayaran Teller / Kasir</p>
          <p class="font-mono text-base font-extrabold text-amber-700 dark:text-amber-400 tracking-wider">${code}</p>
          <ul class="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            ${tellerLocations.map((loc) => `<li>${loc}</li>`).join('')}
          </ul>
        `;
      }
    });
  });

  document.getElementById(`btn-pay-${scope}`).addEventListener('click', () => {
    if (!state.selectedMethod) {
      showToast('Pilih metode pembayaran terlebih dahulu!', 'error');
      return;
    }
    const payload = getAmountAndPayload();
    if (!payload) return;
    if (payload.total <= 0) {
      showToast('Total pembayaran tidak valid.', 'error');
      return;
    }
    if (state.saldo < payload.total) {
      showToast('Saldo simulasi tidak mencukupi. Klik Top-Up di Beranda!', 'error');
      return;
    }

    showLoading('Memproses pembayaran...');
    setTimeout(() => {
      hideLoading();
      if (state.qrisTimer) clearInterval(state.qrisTimer);

      state.saldo -= payload.total;
      if (payload.onSuccess) payload.onSuccess();

      const tx = {
        id: genTxId(),
        date: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
        category: payload.category,
        title: payload.title,
        customer: payload.customer,
        refNumber: payload.refNumber,
        details: payload.details,
        method: state.selectedMethod,
        total: payload.total,
        status: 'BERHASIL'
      };
      state.transactions.unshift(tx);
      saveState();
      showToast('Pembayaran berhasil!', 'success');
      openReceipt(tx);
    }, 1000);
  });
}

// ---------- BAGIAN 2: TAGIHAN UMUM ----------
const billCatMeta = {
  pln: { label: 'Nomor Pelanggan PLN (12 digit angka)', placeholder: '123456789012', samples: ['123456789012', '123456789013', '123456789014'], title: 'Listrik PLN', cat: 'PLN' },
  pdam: { label: 'Nomor Pelanggan PDAM (10 digit angka)', placeholder: '8800112233', samples: ['8800112233', '8800112234', '8800112235'], title: 'PDAM', cat: 'PDAM' },
  internet: { label: 'Nomor Pelanggan Internet (10 digit angka)', placeholder: '1212000991', samples: ['1212000991', '1212000992', '1212000993'], title: 'Internet', cat: 'Internet' },
  seminar: { label: 'Kode Referensi Seminar (alphanumeric min. 8 karakter)', placeholder: 'SEM2026AI', samples: ['SEM2026AI', 'EVT2026UX', 'SEM2026DEV'], title: 'Seminar / Event', cat: 'Seminar' }
};

function selectBillCategory(cat) {
  state.currentBillCat = cat;
  const meta = billCatMeta[cat];
  document.querySelectorAll('.bill-cat-btn').forEach((btn) => {
    const active = btn.dataset.billCat === cat;
    btn.classList.toggle('bg-brand-600', active);
    btn.classList.toggle('text-white', active);
    btn.classList.toggle('border-brand-600', active);
    btn.classList.toggle('border-slate-200', !active);
    btn.classList.toggle('dark:border-slate-700', !active);
  });
  document.getElementById('label-bill-number').textContent = meta.label;
  document.getElementById('input-bill-number').placeholder = `Contoh: ${meta.placeholder}`;
  document.getElementById('input-bill-number').value = '';
  document.getElementById('error-bill-number').classList.add('hidden');
  document.getElementById('bill-result-container').classList.add('hidden');
  document.getElementById('hint-bill-samples').innerHTML =
    'Contoh dummy: ' + meta.samples.map((s) => `<button type="button" class="text-brand-600 font-semibold underline mr-2" onclick="document.getElementById('input-bill-number').value='${s}'">${s}</button>`).join('');
}

function initBillFeature() {
  selectBillCategory('pln');
  document.querySelectorAll('.bill-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectBillCategory(btn.dataset.billCat));
  });

  document.getElementById('form-cek-tagihan').addEventListener('submit', (e) => {
    e.preventDefault();
    const cat = state.currentBillCat;
    const raw = document.getElementById('input-bill-number').value.trim().toUpperCase();
    const errEl = document.getElementById('error-bill-number');

    const isValid = cat === 'seminar' ? /^[A-Z0-9]{8,14}$/.test(raw) : /^\d{8,12}$/.test(raw);
    if (!isValid) {
      errEl.textContent = cat === 'seminar'
        ? 'Masukkan kode alphanumeric 8–14 karakter.'
        : 'Masukkan nomor pelanggan berupa angka 8–12 digit.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');

    showLoading('Mengecek tagihan...');
    setTimeout(() => {
      hideLoading();
      const data = billData[cat][raw];
      if (!data) {
        showToast('Nomor pelanggan tidak ditemukan di data simulasi.', 'error');
        document.getElementById('bill-result-container').classList.add('hidden');
        return;
      }
      const total = data.baseAmount + data.penalty;
      document.getElementById('bill-result-container').classList.remove('hidden');
      document.getElementById('bill-detail-content').innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-400 text-[10px] font-bold">${billCatMeta[cat].title}</span>
            <h2 class="font-bold text-base mt-1">${data.name}</h2>
            <p class="text-xs text-slate-500">${data.address}</p>
          </div>
          <span class="text-xs font-mono text-slate-500">${raw}</span>
        </div>
        <div class="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5 text-xs">
          <div class="flex justify-between"><span>Periode / Event</span><span class="font-semibold">${data.event || data.period}</span></div>
          <div class="flex justify-between"><span>Jatuh Tempo</span><span class="font-semibold">${data.dueDate}</span></div>
          <div class="flex justify-between"><span>Tagihan Pokok</span><span>${formatRp(data.baseAmount)}</span></div>
          <div class="flex justify-between"><span>Denda</span><span class="${data.penalty > 0 ? 'text-rose-600 font-semibold' : ''}">${formatRp(data.penalty)}</span></div>
          <div class="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-extrabold">
            <span>Total Bayar</span><span class="text-brand-700 dark:text-brand-400">${formatRp(total)}</span>
          </div>
        </div>
      `;
      document.getElementById('bill-payment-section').innerHTML = buildPaymentMethodsHTML('bill');
      attachPaymentHandlers('bill', () => ({
        category: billCatMeta[cat].cat,
        title: `${billCatMeta[cat].title} - ${data.name}`,
        customer: data.name,
        refNumber: raw,
        details: `Periode: ${data.event || data.period} | Pokok: ${formatRp(data.baseAmount)} | Denda: ${formatRp(data.penalty)}`,
        total
      }));
    }, 800);
  });
}

// ---------- BAGIAN 3: BIAYA KULIAH / SPP ----------
function setSppMode(mode) {
  state.sppMode = mode;
  document.querySelectorAll('.spp-mode-btn').forEach((btn) => {
    const active = btn.dataset.sppMode === mode;
    btn.classList.toggle('bg-white', active);
    btn.classList.toggle('dark:bg-slate-900', active);
    btn.classList.toggle('shadow-sm', active);
    btn.classList.toggle('text-brand-700', active);
    btn.classList.toggle('dark:text-brand-400', active);
  });
  document.getElementById('form-cek-nim').classList.toggle('hidden', mode !== 'nim');
  document.getElementById('form-cek-kode').classList.toggle('hidden', mode !== 'kode');
  document.getElementById('spp-result-container').classList.add('hidden');
}

function renderSppList(nim) {
  const mhs = sppData[nim];
  state.activeSppNim = nim;
  state.selectedSppCodes.clear();

  document.getElementById('spp-result-container').classList.remove('hidden');
  document.getElementById('spp-student-info').innerHTML = `
    <div class="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 flex flex-wrap justify-between gap-2">
      <div>
        <p class="font-bold text-sm text-brand-900 dark:text-brand-200">${mhs.name}</p>
        <p class="text-xs text-brand-700 dark:text-brand-400">NIM: ${nim} • ${mhs.prodi}</p>
      </div>
      <span class="self-start px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-[11px] font-bold text-brand-700 dark:text-brand-400">${mhs.semester}</span>
    </div>
  `;

  document.getElementById('spp-list-wrapper').innerHTML = `
    <table class="w-full text-left border-collapse text-xs min-w-[480px]">
      <thead>
        <tr class="border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase">
          <th class="py-2 pr-2 w-8 text-center">Pilih</th>
          <th class="py-2 pr-2 w-8">No</th>
          <th class="py-2 pr-2">Deskripsi &amp; Kode Tagihan</th>
          <th class="py-2 pr-2 text-right">Jumlah</th>
          <th class="py-2 text-center">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
        ${mhs.items.map((item, idx) => {
          const isPaid = item.status === 'paid' || state.paidSppCodes.includes(item.code);
          return `
            <tr class="${isPaid ? 'opacity-65' : ''}">
              <td class="py-2.5 pr-2 text-center">
                <input type="checkbox" data-spp-code="${item.code}" data-spp-amt="${item.amount}" class="spp-checkbox w-4 h-4 accent-teal-600 rounded" ${isPaid ? 'disabled' : ''} />
              </td>
              <td class="py-2.5 pr-2 font-medium">${idx + 1}</td>
              <td class="py-2.5 pr-2">
                <p class="font-semibold">${item.desc}</p>
                <p class="text-[10px] font-mono text-slate-500">${item.code}</p>
              </td>
              <td class="py-2.5 pr-2 text-right font-semibold">${formatRp(item.amount)}</td>
              <td class="py-2.5 text-center">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
                  ${isPaid ? 'Lunas' : 'Belum Lunas'}
                </span>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;

  updateSppCheckoutBar(mhs, nim);
  document.querySelectorAll('.spp-checkbox').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) state.selectedSppCodes.add(cb.dataset.sppCode);
      else state.selectedSppCodes.delete(cb.dataset.sppCode);
      updateSppTotalDisplay(mhs);
    });
  });
}

function updateSppTotalDisplay(mhs) {
  let total = 0;
  state.selectedSppCodes.forEach((code) => {
    const it = mhs.items.find((x) => x.code === code);
    if (it) total += it.amount;
  });
  const el = document.getElementById('spp-selected-total');
  if (el) el.textContent = formatRp(total);
  const cnt = document.getElementById('spp-selected-count');
  if (cnt) cnt.textContent = `${state.selectedSppCodes.size} item dipilih`;
}

function updateSppCheckoutBar(mhs, nim) {
  const bar = document.getElementById('spp-checkout-bar');
  bar.innerHTML = `
    <div class="flex items-center justify-between bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3">
      <div>
        <p class="text-xs text-slate-500">Total Tagihan Dipilih</p>
        <p id="spp-selected-count" class="text-[11px] font-semibold text-brand-600">0 item dipilih</p>
      </div>
      <p id="spp-selected-total" class="text-lg font-extrabold text-brand-700 dark:text-brand-400">Rp0</p>
    </div>
    ${buildPaymentMethodsHTML('spp')}
  `;
  attachPaymentHandlers('spp', () => {
    if (state.selectedSppCodes.size === 0) {
      showToast('Centang minimal 1 cicilan yang belum lunas!', 'error');
      return null;
    }
    const chosen = mhs.items.filter((x) => state.selectedSppCodes.has(x.code));
    const total = chosen.reduce((sum, x) => sum + x.amount, 0);
    return {
      category: 'SPP',
      title: `SPP / Kuliah (${chosen.length} item) - ${mhs.name}`,
      customer: `${mhs.name} (${nim})`,
      refNumber: [...state.selectedSppCodes].join(', '),
      details: chosen.map((c) => c.desc).join('; '),
      total,
      onSuccess: () => {
        chosen.forEach((c) => {
          if (!state.paidSppCodes.includes(c.code)) state.paidSppCodes.push(c.code);
        });
        renderSppList(nim);
      }
    };
  });
}

function initSppFeature() {
  setSppMode('nim');
  document.querySelectorAll('.spp-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setSppMode(btn.dataset.sppMode));
  });
  document.querySelectorAll('[data-fill-nim]').forEach((btn) => {
    btn.addEventListener('click', () => { document.getElementById('input-nim').value = btn.dataset.fillNim; });
  });
  document.querySelectorAll('[data-fill-kode]').forEach((btn) => {
    btn.addEventListener('click', () => { document.getElementById('input-kode-tagihan').value = btn.dataset.fillKode; });
  });

  document.getElementById('form-cek-nim').addEventListener('submit', (e) => {
    e.preventDefault();
    const nim = document.getElementById('input-nim').value.trim();
    const errEl = document.getElementById('error-nim');
    if (!/^\d{12}$/.test(nim)) {
      errEl.textContent = 'Format NIM tidak valid. Masukkan 12 digit angka.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    showLoading('Mengambil data tagihan semester...');
    setTimeout(() => {
      hideLoading();
      if (!sppData[nim]) {
        showToast('NIM tidak terdaftar pada data simulasi.', 'error');
        document.getElementById('spp-result-container').classList.add('hidden');
        return;
      }
      renderSppList(nim);
    }, 800);
  });

  document.getElementById('form-cek-kode').addEventListener('submit', (e) => {
    e.preventDefault();
    const kode = document.getElementById('input-kode-tagihan').value.trim();
    const errEl = document.getElementById('error-kode-tagihan');
    if (!/^\d{10,16}$/.test(kode)) {
      errEl.textContent = 'Masukkan kode tagihan berupa angka (10–16 digit).';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    showLoading('Mencari kode tagihan...');
    setTimeout(() => {
      hideLoading();
      let foundNim = null, foundItem = null;
      for (const [nim, mhs] of Object.entries(sppData)) {
        const match = mhs.items.find((it) => it.code === kode);
        if (match) { foundNim = nim; foundItem = match; break; }
      }
      if (!foundItem) {
        showToast('Kode tagihan tidak ditemukan.', 'error');
        document.getElementById('spp-result-container').classList.add('hidden');
        return;
      }
      const mhs = sppData[foundNim];
      const isPaid = foundItem.status === 'paid' || state.paidSppCodes.includes(foundItem.code);
      document.getElementById('spp-result-container').classList.remove('hidden');
      document.getElementById('spp-student-info').innerHTML = `
        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
          <p class="font-mono font-bold text-brand-700 dark:text-brand-400">${foundItem.code} | ${foundItem.desc}</p>
          <p>${mhs.name} (${foundNim}) • ${mhs.semester}</p>
          <p class="font-bold text-sm mt-1">${formatRp(foundItem.amount)} — <span class="${isPaid ? 'text-emerald-600' : 'text-amber-600'}">${isPaid ? 'Lunas' : 'Belum Lunas'}</span></p>
        </div>
      `;
      document.getElementById('spp-list-wrapper').innerHTML = '';
      if (isPaid) {
        document.getElementById('spp-checkout-bar').innerHTML = `<p class="text-xs font-semibold text-emerald-600 text-center py-2">Tagihan ini sudah lunas.</p>`;
      } else {
        document.getElementById('spp-checkout-bar').innerHTML = buildPaymentMethodsHTML('spp');
        attachPaymentHandlers('spp', () => ({
          category: 'SPP',
          title: foundItem.desc,
          customer: `${mhs.name} (${foundNim})`,
          refNumber: foundItem.code,
          details: `${foundItem.code} | ${foundItem.desc} | ${mhs.semester}`,
          total: foundItem.amount,
          onSuccess: () => {
            state.paidSppCodes.push(foundItem.code);
            document.getElementById('spp-checkout-bar').innerHTML = `<p class="text-xs font-semibold text-emerald-600 text-center py-2">Pembayaran selesai — status tagihan sekarang Lunas.</p>`;
          }
        }));
      }
    }, 700);
  });
}

// ---------- BAGIAN 4: PULSA & PAKET DATA ----------
function detectProviderByPhone(phone) {
  if (phone.length < 4) return null;
  const pref = phone.slice(0, 4);
  return providers.find((p) => p.prefixes.includes(pref)) || null;
}

function renderProviders() {
  const grid = document.getElementById('provider-grid');
  grid.innerHTML = providers.map((p) => {
    const active = state.selectedProvider === p.id;
    return `
      <button type="button" data-provider-id="${p.id}"
        class="p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 ${active ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/20 ring-1 ring-brand-500' : 'border-slate-200 dark:border-slate-700 hover:border-brand-400'}">
        <span class="w-8 h-8 rounded-full ${p.color} text-white text-[10px] font-extrabold flex items-center justify-center">${p.name.slice(0, 2).toUpperCase()}</span>
        <span class="text-[10px] font-semibold leading-tight">${p.name}</span>
      </button>
    `;
  }).join('');
  grid.querySelectorAll('[data-provider-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedProvider = btn.dataset.providerId;
      renderProviders();
      updatePulsaPreview();
    });
  });
}

function renderPulsaOptions() {
  document.getElementById('pulsa-grid').innerHTML = pulsaNominals.map((item) => {
    const active = state.selectedTopupItem && state.selectedTopupItem.id === `p-${item.nominal}`;
    return `
      <button type="button" data-pulsa-nom="${item.nominal}" data-pulsa-price="${item.price}"
        class="p-3 rounded-xl border text-left transition ${active ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/20 ring-1 ring-brand-500' : 'border-slate-200 dark:border-slate-700 hover:border-brand-400'}">
        <p class="font-extrabold text-sm">${formatRp(item.nominal)}</p>
        <p class="text-[11px] text-slate-500">Harga: ${formatRp(item.price)}</p>
      </button>
    `;
  }).join('');

  document.querySelectorAll('[data-pulsa-nom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('input-custom-pulsa').value = '';
      state.selectedTopupItem = {
        id: `p-${btn.dataset.pulsaNom}`,
        label: `Pulsa ${formatRp(btn.dataset.pulsaNom)}`,
        price: Number(btn.dataset.pulsaPrice)
      };
      renderPulsaOptions();
      updatePulsaPreview();
    });
  });

  document.getElementById('data-grid').innerHTML = dataPackages.map((pkg) => {
    const active = state.selectedTopupItem && state.selectedTopupItem.id === pkg.id;
    return `
      <button type="button" data-pkg-id="${pkg.id}"
        class="p-3 rounded-xl border text-left transition ${active ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/20 ring-1 ring-brand-500' : 'border-slate-200 dark:border-slate-700 hover:border-brand-400'}">
        <p class="font-bold text-xs">${pkg.name}</p>
        <p class="text-[11px] text-slate-500">${pkg.desc}</p>
        <p class="font-extrabold text-sm text-brand-700 dark:text-brand-400 mt-1">${formatRp(pkg.price)}</p>
      </button>
    `;
  }).join('');

  document.querySelectorAll('[data-pkg-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pkg = dataPackages.find((x) => x.id === btn.dataset.pkgId);
      state.selectedTopupItem = { id: pkg.id, label: `Paket ${pkg.name}`, price: pkg.price };
      renderPulsaOptions();
      updatePulsaPreview();
    });
  });
}

function updatePulsaPreview() {
  const phone = document.getElementById('input-phone').value.trim();
  const wrap = document.getElementById('pulsa-preview-container');
  const validPhone = /^08\d{8,11}$/.test(phone);
  const providerObj = providers.find((p) => p.id === state.selectedProvider);

  if (!validPhone || !providerObj || !state.selectedTopupItem) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  document.getElementById('pulsa-preview-content').innerHTML = `
    <h2 class="text-sm font-bold mb-2">Ringkasan Pembelian</h2>
    <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs space-y-1.5">
      <div class="flex justify-between"><span>Nomor Tujuan</span><span class="font-mono font-bold">${phone}</span></div>
      <div class="flex justify-between"><span>Provider</span><span class="font-semibold">${providerObj.name}</span></div>
      <div class="flex justify-between"><span>Produk</span><span class="font-semibold">${state.selectedTopupItem.label}</span></div>
      <div class="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-extrabold">
        <span>Total Harga</span><span class="text-brand-700 dark:text-brand-400">${formatRp(state.selectedTopupItem.price)}</span>
      </div>
    </div>
  `;
  document.getElementById('pulsa-payment-section').innerHTML = buildPaymentMethodsHTML('pulsa');
  attachPaymentHandlers('pulsa', () => ({
    category: 'Pulsa',
    title: `${providerObj.name} — ${state.selectedTopupItem.label}`,
    customer: phone,
    refNumber: phone,
    details: `${providerObj.name} | ${state.selectedTopupItem.label}`,
    total: state.selectedTopupItem.price
  }));
}

function initPulsaFeature() {
  renderProviders();
  renderPulsaOptions();

  document.querySelectorAll('.topup-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.topupTab = btn.dataset.topupTab;
      state.selectedTopupItem = null;
      document.querySelectorAll('.topup-tab-btn').forEach((b) => {
        const active = b.dataset.topupTab === state.topupTab;
        b.classList.toggle('bg-white', active);
        b.classList.toggle('dark:bg-slate-900', active);
        b.classList.toggle('shadow-sm', active);
        b.classList.toggle('text-brand-700', active);
      });
      document.getElementById('pulsa-options-wrap').classList.toggle('hidden', state.topupTab !== 'pulsa');
      document.getElementById('data-options-wrap').classList.toggle('hidden', state.topupTab !== 'data');
      renderPulsaOptions();
      updatePulsaPreview();
    });
  });
  document.querySelector('[data-topup-tab="pulsa"]').click();

  document.getElementById('input-phone').addEventListener('input', (e) => {
    const val = e.target.value.replace(/\D/g, '');
    e.target.value = val;
    const badge = document.getElementById('detected-provider-badge');
    const err = document.getElementById('error-phone');
    const detected = detectProviderByPhone(val);
    if (detected) {
      state.selectedProvider = detected.id;
      badge.textContent = detected.name;
      badge.className = `absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[11px] font-bold ${detected.badge}`;
      badge.classList.remove('hidden');
      renderProviders();
    } else {
      badge.classList.add('hidden');
    }
    if (val.length > 0 && !/^08\d{8,11}$/.test(val)) {
      err.textContent = 'Nomor HP harus diawali 08 dan terdiri dari 10–13 digit angka.';
      err.classList.remove('hidden');
    } else {
      err.classList.add('hidden');
    }
    updatePulsaPreview();
  });

  document.getElementById('input-custom-pulsa').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (val >= 10000 && val <= 1000000) {
      state.selectedTopupItem = { id: 'custom', label: `Pulsa ${formatRp(val)}`, price: val + 1000 };
    } else {
      state.selectedTopupItem = null;
    }
    renderPulsaOptions();
    updatePulsaPreview();
  });
}

// ---------- BAGIAN 5: RIWAYAT ----------
function renderHistoryTable() {
  const search = document.getElementById('filter-search').value.toLowerCase();
  const cat = document.getElementById('filter-category').value;
  const filtered = state.transactions.filter((tx) => {
    const matchCat = cat === 'all' || tx.category === cat;
    const matchText = !search || `${tx.id} ${tx.title} ${tx.refNumber} ${tx.customer}`.toLowerCase().includes(search);
    return matchCat && matchText;
  });

  const tbody = document.getElementById('history-table-body');
  const empty = document.getElementById('history-empty-state');
  if (!filtered.length) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  tbody.innerHTML = filtered.map((tx) => `
    <tr>
      <td class="py-3 pr-3">
        <p class="font-mono font-bold text-[11px]">${tx.id}</p>
        <p class="text-[10px] text-slate-500">${tx.date}</p>
      </td>
      <td class="py-3 pr-3">
        <p class="font-semibold">${tx.title}</p>
        <p class="text-[10px] text-slate-500">${tx.refNumber}</p>
      </td>
      <td class="py-3 pr-3">
        <span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">${tx.method}</span>
      </td>
      <td class="py-3 pr-3 text-right font-bold text-brand-700 dark:text-brand-400">${formatRp(tx.total)}</td>
      <td class="py-3 text-center">
        <button type="button" onclick="openReceiptById('${tx.id}')" class="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 font-semibold text-[10px] hover:bg-brand-100">
          Struk
        </button>
      </td>
    </tr>
  `).join('');
}

// ---------- MODAL STRUK & PDF ----------
function openReceipt(tx) {
  state.lastReceipt = tx;
  document.getElementById('printable-receipt').innerHTML = `
    <div class="text-center pb-4 border-b border-dashed border-slate-300 dark:border-slate-700">
      <div class="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mb-2">
        <i class="fa-solid fa-check"></i>
      </div>
      <h3 class="font-extrabold text-base">Pembayaran Berhasil</h3>
      <p class="text-xs text-slate-500">BayarKita — Bukti Transaksi Simulasi</p>
    </div>
    <div class="py-4 space-y-2 text-xs">
      <div class="flex justify-between gap-2"><span class="text-slate-500">ID Transaksi</span><span class="font-mono font-bold">${tx.id}</span></div>
      <div class="flex justify-between gap-2"><span class="text-slate-500">Waktu</span><span class="font-semibold text-right">${tx.date}</span></div>
      <div class="flex justify-between gap-2"><span class="text-slate-500">Layanan</span><span class="font-semibold text-right">${tx.title}</span></div>
      <div class="flex justify-between gap-2"><span class="text-slate-500">No. Tujuan / Ref</span><span class="font-mono text-right break-all">${tx.refNumber}</span></div>
      <div class="flex justify-between gap-2"><span class="text-slate-500">Metode Bayar</span><span class="font-semibold">${tx.method}</span></div>
      <div class="flex justify-between gap-2"><span class="text-slate-500">Status</span><span class="text-emerald-600 font-bold">${tx.status}</span></div>
      <div class="pt-3 mt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between text-base font-extrabold">
        <span>Total Bayar</span><span class="text-brand-700 dark:text-brand-400">${formatRp(tx.total)}</span>
      </div>
    </div>
  `;
  document.getElementById('receipt-modal').classList.remove('hidden');
}

window.openReceiptById = function (id) {
  const tx = state.transactions.find((t) => t.id === id);
  if (tx) openReceipt(tx);
};

function downloadReceiptPDF() {
  if (!state.lastReceipt || !window.jspdf) {
    showToast('Fitur PDF belum siap, gunakan tombol Cetak Struk.', 'error');
    return;
  }
  const tx = state.lastReceipt;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ format: 'a5' });
  doc.setFontSize(16);
  doc.text('BayarKita - Bukti Pembayaran', 14, 20);
  doc.setFontSize(10);
  doc.text(`ID Transaksi : ${tx.id}`, 14, 34);
  doc.text(`Tanggal      : ${tx.date}`, 14, 42);
  doc.text(`Layanan      : ${tx.title}`, 14, 50);
  doc.text(`Nomor/Ref    : ${tx.refNumber}`, 14, 58);
  doc.text(`Metode       : ${tx.method}`, 14, 66);
  doc.text(`Status       : ${tx.status}`, 14, 74);
  doc.setFontSize(13);
  doc.text(`TOTAL BAYAR  : ${formatRp(tx.total)}`, 14, 90);
  doc.setFontSize(8);
  doc.text('Catatan: Ini adalah bukti transaksi simulasi (bukan uang sungguhan).', 14, 108);
  doc.save(`Struk-${tx.id}.pdf`);
}

// ---------- INIT ----------
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  updateSaldoUI();
  updateHistoryBadge();
  renderRecentTransactions();
  navigateTo('dashboard');

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
  });
  document.querySelectorAll('[data-quick-tagihan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo('tagihan');
      selectBillCategory(btn.dataset.quickTagihan);
    });
  });

  document.getElementById('toggle-saldo').addEventListener('click', () => {
    state.hideSaldo = !state.hideSaldo;
    updateSaldoUI();
  });
  document.getElementById('btn-topup-saldo').addEventListener('click', () => {
    state.saldo += 1000000;
    saveState();
    showToast('Saldo simulasi berhasil ditambah +Rp1.000.000', 'success');
  });

  document.getElementById('filter-search').addEventListener('input', renderHistoryTable);
  document.getElementById('filter-category').addEventListener('change', renderHistoryTable);
  document.getElementById('btn-clear-history').addEventListener('click', () => {
    if (!state.transactions.length) return;
    if (confirm('Hapus semua riwayat transaksi dari localStorage?')) {
      state.transactions = [];
      saveState();
      renderHistoryTable();
      showToast('Riwayat transaksi berhasil dikosongkan.', 'info');
    }
  });

  document.getElementById('close-receipt-modal').addEventListener('click', () => {
    document.getElementById('receipt-modal').classList.add('hidden');
  });
  document.getElementById('btn-print-receipt').addEventListener('click', () => window.print());
  document.getElementById('btn-pdf-receipt').addEventListener('click', downloadReceiptPDF);

  initBillFeature();
  initSppFeature();
  initPulsaFeature();
});
