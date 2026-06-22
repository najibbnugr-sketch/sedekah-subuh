// State Management
let appState = {
    donatur: [],
    transaksi: [],
    sedekah: [],
    ringkasanSaldo: []
};

let paginationState = {
    donatur: { currentPage: 1, itemsPerPage: 10 },
    transaksi: { currentPage: 1, itemsPerPage: 10 },
    sedekah: { currentPage: 1, itemsPerPage: 10 }
};

let deleteTarget = { entity: null, id: null };
let cashflowChart = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    checkAPIConfig();
    setupNavigation();
    setupDeleteConfirmation();
});

function checkAPIConfig() {
    if (!API.url || !API.spreadsheetUrl) {
        document.getElementById('config-api-url').value = API.url || '';
        document.getElementById('config-spreadsheet-url').value = API.spreadsheetUrl || '';
        document.getElementById('modal-config').classList.add('active');
    } else {
        loadAllData();
    }
}

function saveConfig() {
    const url = document.getElementById('config-api-url').value.trim();
    const spreadsheetUrl = document.getElementById('config-spreadsheet-url').value.trim();
    if (url && spreadsheetUrl) {
        API.setURL(url, spreadsheetUrl);
        document.getElementById('modal-config').classList.remove('active');
        loadAllData();
        showToast("Konfigurasi API & Spreadsheet berhasil disimpan!");
    } else {
        showToast("Kedua URL tidak boleh kosong!", "error");
    }
}

// Navigation
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.page-section');
    const pageTitle = document.getElementById('page-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetId = item.getAttribute('data-target');
            if (!targetId) return;

            navItems.forEach(nav => {
                if (nav.getAttribute('data-target')) nav.classList.remove('active');
            });
            sections.forEach(sec => sec.classList.remove('active'));

            item.classList.add('active');
            const targetEl = document.getElementById(targetId);
            if (targetEl) targetEl.classList.add('active');
            
            pageTitle.innerText = item.innerText.trim();

            const sidebar = document.getElementById('app-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            if (sidebar && sidebar.classList.contains('active')) {
                sidebar.classList.remove('active');
                overlay?.classList.remove('active');
            }
        });
    });
}

// Setup Delete Confirmation Modal
function setupDeleteConfirmation() {
    const confirmBtn = document.getElementById('confirm-delete-action-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
            executeDelete();
        });
    }
}

// Data Loading
async function loadAllData() {
    try {
        // Tampilkan loading state pada tabel
        showTableLoading();

        const [donatur, transaksi, sedekah, ringkasanSaldo] = await Promise.all([
            API.getDonatur(),
            API.getTransaksi(),
            API.getSedekah(),
            API.getRingkasanSaldo()
        ]);
        
        appState.donatur = donatur;
        appState.transaksi = transaksi;
        appState.sedekah = sedekah;
        appState.ringkasanSaldo = ringkasanSaldo;

        // Reset pagination pages to 1 on reload
        paginationState.donatur.currentPage = 1;
        paginationState.transaksi.currentPage = 1;
        paginationState.sedekah.currentPage = 1;

        populateDonaturDropdowns();
        renderDonatur();
        renderTransaksi();
        renderSedekah();
        renderDashboard();
        showToast("Data berhasil dimuat dari Google Sheets!");
    } catch (err) {
        console.error("Gagal memuat data:", err);
        showToast("Gagal memuat data. Periksa konfigurasi API Web App Anda.", "error", 8000);
    }
}

function showTableLoading() {
    const tables = ['dashboard-table-body', 'donatur-table-body', 'transaksi-table-body', 'sedekah-table-body'];
    tables.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            const cols = id === 'transaksi-table-body' ? 7 : (id === 'dashboard-table-body' ? 5 : 6);
            el.innerHTML = `<tr><td colspan="${cols}" class="text-center">Memuat data terbaru...</td></tr>`;
        }
    });
}

async function loadDashboard() {
    await loadAllData();
}

// Populate Donatur Dropdowns in Forms
function populateDonaturDropdowns() {
    const donaturList = appState.donatur;
    const trxDropdown = document.getElementById('transaksi-id-donatur');
    const sdkDropdown = document.getElementById('sedekah-id-donatur');

    const optionsHTML = `
        <option value="">Pilih Donatur</option>
        ${donaturList.map(d => `<option value="${d.id_donatur}">${d.id_donatur} - ${d.nama}</option>`).join('')}
    `;

    if (trxDropdown) trxDropdown.innerHTML = optionsHTML;
    if (sdkDropdown) sdkDropdown.innerHTML = optionsHTML;
}

// Helpers
function formatRupiah(number) {
    if (typeof number === 'string') {
        number = parseNumber(number);
    }
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number || 0);
}

function parseNumber(val) {
    if (val === undefined || val === null) return 0;
    if (typeof val === 'number') return val;
    let clean = val.toString().replace(/Rp/gi, '').replace(/\s/g, '');
    if (clean.includes('.') && clean.includes(',')) {
        if (clean.indexOf('.') > clean.indexOf(',')) {
            clean = clean.replace(/,/g, '');
        } else {
            clean = clean.replace(/\./g, '').replace(',', '.');
        }
    } else if (clean.includes('.')) {
        const parts = clean.split('.');
        if (parts.length > 1 && parts[parts.length - 1].length === 3) {
            clean = clean.replace(/\./g, '');
        } else if (parts.length > 2) {
            clean = clean.replace(/\./g, '');
        }
    } else if (clean.includes(',')) {
        const parts = clean.split(',');
        if (parts.length > 1 && parts[parts.length - 1].length === 3) {
            clean = clean.replace(/,/g, '');
        } else if (parts.length > 2) {
            clean = clean.replace(/,/g, '');
        } else {
            clean = clean.replace(',', '.');
        }
    }
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
}

function formatDate(dateValue) {
    if(!dateValue) return "-";
    try {
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return dateValue;
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch(e) {
        return dateValue;
    }
}

// Format date back to input value YYYY-MM-DD
function formatDateToInput(dateValue) {
    if(!dateValue) return "";
    try {
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return "";
        return date.toISOString().split('T')[0];
    } catch(e) {
        return "";
    }
}

// Dashboard Rendering
function renderDashboard() {
    const tbody = document.getElementById('dashboard-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    // Ambil data langsung dari sheet Ringkasan Saldo
    const ringkasan = appState.ringkasanSaldo;
    
    let totalPemasukan = 0;
    let totalPengeluaran = 0;

    if (ringkasan.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada data saldo donatur.</td></tr>';
    } else {
        ringkasan.forEach(r => {
            const nominalMasuk = parseNumber(r.total_masuk);
            const nominalPakai = parseNumber(r.total_pakai);
            const nominalSaldo = parseNumber(r.saldo);

            totalPemasukan += nominalMasuk;
            totalPengeluaran += nominalPakai;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${r.id_donatur || '-'}</td>
                <td><strong>${r.nama || '-'}</strong></td>
                <td class="text-green">${formatRupiah(nominalMasuk)}</td>
                <td class="text-red">${formatRupiah(nominalPakai)}</td>
                <td class="text-blue"><strong>${formatRupiah(nominalSaldo)}</strong></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Update stat cards
    const pem = document.getElementById('stat-pemasukan');
    const pen = document.getElementById('stat-pengeluaran');
    const sal = document.getElementById('stat-saldo');
    const don = document.getElementById('stat-donatur');

    if (pem) pem.innerText = formatRupiah(totalPemasukan);
    if (pen) pen.innerText = formatRupiah(totalPengeluaran);
    if (sal) sal.innerText = formatRupiah(totalPemasukan - totalPengeluaran);
    if (don) don.innerText = appState.donatur.length;

    // Render alert saldo menipis
    renderSaldoAlerts(ringkasan);

    // Render visual Chart
    updateCashflowChart();
}

// Alert Saldo Menipis Rendering
function renderSaldoAlerts(ringkasan) {
    const alertContainer = document.getElementById('saldo-alert-container');
    if (!alertContainer) return;

    // Filter donatur yang saldonya <= 10000
    const lowBalanceDonors = ringkasan.filter(r => parseNumber(r.saldo) <= 10000);

    if (lowBalanceDonors.length === 0) {
        alertContainer.innerHTML = `
            <div class="alert-banner success">
                <div class="alert-banner-item">
                    <span class="alert-banner-icon">✅</span>
                    <span class="alert-banner-content">Saldo AMAN</span>
                </div>
            </div>
        `;
    } else {
        const listHTML = lowBalanceDonors.map(d => `
            <div class="alert-banner-item" style="margin-bottom: 4px;">
                <span class="alert-banner-icon">⚠️</span>
                <span class="alert-banner-content">Saldo Donatur <strong>${d.id_donatur} (${d.nama})</strong> Hampir Habis: <strong>${formatRupiah(d.saldo)}</strong></span>
            </div>
        `).join('');

        alertContainer.innerHTML = `
            <div class="alert-banner">
                ${listHTML}
            </div>
        `;
    }
}

// Chart.js Cashflow update
function updateCashflowChart() {
    const canvas = document.getElementById('cashflowChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dataByDate = {};
    
    appState.transaksi.forEach(t => {
        if (!t.tanggal) return;
        const d = new Date(t.tanggal);
        if (isNaN(d.getTime())) return;
        const dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        if (!dataByDate[dateStr]) dataByDate[dateStr] = { masuk: 0, keluar: 0 };
        dataByDate[dateStr].masuk += (parseNumber(t.nominal) || 0);
    });

    appState.sedekah.forEach(s => {
        if (!s.tanggal) return;
        const d = new Date(s.tanggal);
        if (isNaN(d.getTime())) return;
        const dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        if (!dataByDate[dateStr]) dataByDate[dateStr] = { masuk: 0, keluar: 0 };
        dataByDate[dateStr].keluar += (parseNumber(s.nominal) || 0);
    });

    const labels = Object.keys(dataByDate).sort((a, b) => new Date(a) - new Date(b));
    const dataMasuk = labels.map(lbl => dataByDate[lbl].masuk);
    const dataKeluar = labels.map(lbl => dataByDate[lbl].keluar);

    if (cashflowChart) {
        cashflowChart.destroy();
    }

    cashflowChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Pemasukan (Donasi)',
                    data: dataMasuk,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2
                },
                {
                    label: 'Pengeluaran (Sedekah)',
                    data: dataKeluar,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#f8fafc',
                        font: { family: 'Outfit', size: 12 }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
                }
            }
        }
    });
}

// Generic Pagination Logic
function renderPagination(totalItems, itemsPerPage, currentPage, onPageChange, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
    const startIdx = (currentPage - 1) * itemsPerPage + 1;
    const endIdx = Math.min(currentPage * itemsPerPage, totalItems);

    container.innerHTML = `
        <div class="pagination-info">
            Menampilkan ${totalItems > 0 ? startIdx : 0}-${endIdx} dari ${totalItems} baris
        </div>
        <div class="pagination-buttons">
            <button class="btn-pagination" ${currentPage === 1 ? 'disabled' : ''} id="${containerId}-prev">Sebelumnya</button>
            <button class="btn-pagination" ${currentPage === totalPages ? 'disabled' : ''} id="${containerId}-next">Selanjutnya</button>
        </div>
    `;

    document.getElementById(`${containerId}-prev`)?.addEventListener('click', () => {
        if (currentPage > 1) onPageChange(currentPage - 1);
    });

    document.getElementById(`${containerId}-next`)?.addEventListener('click', () => {
        if (currentPage < totalPages) onPageChange(currentPage + 1);
    });
}

// Donatur Section Logic
function filterDonatur() {
    const query = document.getElementById('donatur-search').value.toLowerCase();
    const status = document.getElementById('donatur-filter-status').value;

    const filtered = appState.donatur.filter(d => {
        const matchesQuery = (d.nama && d.nama.toLowerCase().includes(query)) || 
                             (d.id_donatur && d.id_donatur.toLowerCase().includes(query)) ||
                             (d.no_hp && d.no_hp.includes(query));
        const matchesStatus = status === "" || d.status === status;
        return matchesQuery && matchesStatus;
    });

    const pageState = paginationState.donatur;
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageState.itemsPerPage) || 1;
    if (pageState.currentPage > totalPages) pageState.currentPage = totalPages;

    const startIdx = (pageState.currentPage - 1) * pageState.itemsPerPage;
    const pagedList = filtered.slice(startIdx, startIdx + pageState.itemsPerPage);

    renderDonaturList(pagedList);
    renderPagination(totalItems, pageState.itemsPerPage, pageState.currentPage, (page) => {
        paginationState.donatur.currentPage = page;
        filterDonatur();
    }, 'donatur-pagination');
}

// Render Donatur
function renderDonatur() {
    filterDonatur();
}

function renderDonaturList(list) {
    const tbody = document.getElementById('donatur-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Data donatur tidak ditemukan.</td></tr>';
        return;
    }
    
    list.forEach(d => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${d.id_donatur}</td>
            <td><strong>${d.nama}</strong></td>
            <td>${d.no_hp || '-'}</td>
            <td><span style="padding: 4px 8px; background: rgba(59,130,246,0.2); border-radius: 4px; font-size:13px;">${d.status || '-'}</span></td>
            <td>
                <button class="btn btn-secondary" onclick="openEditDonaturModal('${d.id_donatur}')" style="padding: 6px 10px; font-size:13px; margin-right:4px;">Edit</button>
                <button class="btn btn-danger" onclick="showDeleteConfirm('Donatur', '${d.id_donatur}')">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Transaksi Section Logic
function filterTransaksi() {
    const query = document.getElementById('transaksi-search').value.toLowerCase();
    const start = document.getElementById('transaksi-filter-start').value;
    const end = document.getElementById('transaksi-filter-end').value;

    const filtered = appState.transaksi.filter(t => {
        const matchesQuery = (t.id_transaksi && t.id_transaksi.toLowerCase().includes(query)) ||
                             (t.id_donatur && t.id_donatur.toLowerCase().includes(query)) ||
                             (t.nama && t.nama.toLowerCase().includes(query)) ||
                             (t.nominal && String(t.nominal).includes(query)) ||
                             (t.keterangan && t.keterangan.toLowerCase().includes(query));
        
        let matchesDate = true;
        if (t.tanggal) {
            const txDate = new Date(t.tanggal).toISOString().split('T')[0];
            if (start && txDate < start) matchesDate = false;
            if (end && txDate > end) matchesDate = false;
        } else if (start || end) {
            matchesDate = false;
        }

        return matchesQuery && matchesDate;
    });

    const pageState = paginationState.transaksi;
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageState.itemsPerPage) || 1;
    if (pageState.currentPage > totalPages) pageState.currentPage = totalPages;

    const startIdx = (pageState.currentPage - 1) * pageState.itemsPerPage;
    const pagedList = filtered.slice(startIdx, startIdx + pageState.itemsPerPage);

    renderTransaksiList(pagedList);
    renderPagination(totalItems, pageState.itemsPerPage, pageState.currentPage, (page) => {
        paginationState.transaksi.currentPage = page;
        filterTransaksi();
    }, 'transaksi-pagination');
}

// Render Transaksi
function renderTransaksi() {
    filterTransaksi();
}

function renderTransaksiList(list) {
    const tbody = document.getElementById('transaksi-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Data transaksi tidak ditemukan.</td></tr>';
        return;
    }
    
    list.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${t.id_transaksi}</td>
            <td>${formatDate(t.tanggal)}</td>
            <td>${t.id_donatur} (${t.nama || '-'})</td>
            <td class="text-green">${formatRupiah(t.nominal)}</td>
            <td>${t.metode || '-'}</td>
            <td>${t.keterangan || '-'}</td>
            <td>
                <button class="btn btn-secondary" onclick="openEditTransaksiModal('${t.id_transaksi}')" style="padding: 6px 10px; font-size:13px; margin-right:4px;">Edit</button>
                <button class="btn btn-danger" onclick="showDeleteConfirm('Transaksi Masuk', '${t.id_transaksi}')">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Sedekah Section Logic
function filterSedekah() {
    const query = document.getElementById('sedekah-search').value.toLowerCase();
    const start = document.getElementById('sedekah-filter-start').value;
    const end = document.getElementById('sedekah-filter-end').value;

    const filtered = appState.sedekah.filter(s => {
        // Ambil nama donatur untuk mendukung fitur search nama donatur di pengeluaran
        const donor = appState.donatur.find(d => d.id_donatur == s.id_donatur);
        const donorName = donor ? donor.nama.toLowerCase() : '';

        const matchesQuery = (s.id_sedekah && s.id_sedekah.toLowerCase().includes(query)) ||
                             (s.id_donatur && s.id_donatur.toLowerCase().includes(query)) ||
                             donorName.includes(query) ||
                             (s.nominal && String(s.nominal).includes(query)) ||
                             (s.keterangan && s.keterangan.toLowerCase().includes(query));
        
        let matchesDate = true;
        if (s.tanggal) {
            const txDate = new Date(s.tanggal).toISOString().split('T')[0];
            if (start && txDate < start) matchesDate = false;
            if (end && txDate > end) matchesDate = false;
        } else if (start || end) {
            matchesDate = false;
        }

        return matchesQuery && matchesDate;
    });

    const pageState = paginationState.sedekah;
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageState.itemsPerPage) || 1;
    if (pageState.currentPage > totalPages) pageState.currentPage = totalPages;

    const startIdx = (pageState.currentPage - 1) * pageState.itemsPerPage;
    const pagedList = filtered.slice(startIdx, startIdx + pageState.itemsPerPage);

    renderSedekahList(pagedList);
    renderPagination(totalItems, pageState.itemsPerPage, pageState.currentPage, (page) => {
        paginationState.sedekah.currentPage = page;
        filterSedekah();
    }, 'sedekah-pagination');
}

// Render Sedekah
function renderSedekah() {
    filterSedekah();
}

function renderSedekahList(list) {
    const tbody = document.getElementById('sedekah-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Data sedekah tidak ditemukan.</td></tr>';
        return;
    }
    
    list.forEach(s => {
        const donor = appState.donatur.find(d => d.id_donatur == s.id_donatur);
        const donorName = donor ? donor.nama : '-';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${s.id_sedekah}</td>
            <td>${formatDate(s.tanggal)}</td>
            <td>${s.id_donatur} (${donorName})</td>
            <td class="text-red">${formatRupiah(s.nominal)}</td>
            <td>${s.keterangan || '-'}</td>
            <td>
                <button class="btn btn-secondary" onclick="openEditSedekahModal('${s.id_sedekah}')" style="padding: 6px 10px; font-size:13px; margin-right:4px;">Edit</button>
                <button class="btn btn-danger" onclick="showDeleteConfirm('Sedekah Harian', '${s.id_sedekah}')">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Modals Handling
function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('active');
}

// Close Modal
function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('active');
}

function toggleMobileSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    }
}

// Specific Modal Openers to handle states
function openAddDonaturModal() {
    const form = document.getElementById('form-donatur');
    if (form) form.reset();
    document.getElementById('modal-donatur-title').innerText = "Tambah Donatur";
    document.getElementById('donatur-is-edit').value = "false";
    document.getElementById('donatur-id-group').style.display = "none";
    openModal('modal-donatur');
}

function openEditDonaturModal(id) {
    const record = appState.donatur.find(d => d.id_donatur == id);
    if (!record) return;

    document.getElementById('modal-donatur-title').innerText = "Edit Donatur";
    document.getElementById('donatur-is-edit').value = "true";
    document.getElementById('donatur-id-group').style.display = "block";
    
    document.getElementById('input_id_donatur').value = record.id_donatur;
    document.getElementById('donatur-nama').value = record.nama || "";
    document.getElementById('donatur-nohp').value = record.no_hp || "";
    document.getElementById('donatur-status').value = record.status || "Tetap";
    
    openModal('modal-donatur');
}

function openAddTransaksiModal() {
    const form = document.getElementById('form-transaksi');
    if (form) form.reset();
    document.getElementById('modal-transaksi-title').innerText = "Tambah Transaksi Masuk";
    document.getElementById('transaksi-is-edit').value = "false";
    document.getElementById('transaksi-id-group').style.display = "none";
    
    // Auto fill today's date
    document.getElementById('transaksi-tanggal').value = new Date().toISOString().split('T')[0];
    
    openModal('modal-transaksi');
}

function openEditTransaksiModal(id) {
    const record = appState.transaksi.find(t => t.id_transaksi == id);
    if (!record) return;

    document.getElementById('modal-transaksi-title').innerText = "Edit Transaksi Masuk";
    document.getElementById('transaksi-is-edit').value = "true";
    document.getElementById('transaksi-id-group').style.display = "block";

    document.getElementById('input_id_transaksi').value = record.id_transaksi;
    document.getElementById('transaksi-tanggal').value = formatDateToInput(record.tanggal);
    document.getElementById('transaksi-id-donatur').value = record.id_donatur || "";
    document.getElementById('transaksi-nominal').value = parseNumber(record.nominal) || "";
    document.getElementById('transaksi-keterangan').value = record.keterangan || "";

    openModal('modal-transaksi');
}

function openAddSedekahModal() {
    const form = document.getElementById('form-sedekah');
    if (form) form.reset();
    document.getElementById('modal-sedekah-title').innerText = "Tambah Sedekah Harian";
    document.getElementById('sedekah-is-edit').value = "false";
    document.getElementById('sedekah-id-group').style.display = "none";
    
    // Auto fill today's date
    document.getElementById('sedekah-tanggal').value = new Date().toISOString().split('T')[0];

    openModal('modal-sedekah');
}

function openEditSedekahModal(id) {
    const record = appState.sedekah.find(s => s.id_sedekah == id);
    if (!record) return;

    document.getElementById('modal-sedekah-title').innerText = "Edit Sedekah Harian";
    document.getElementById('sedekah-is-edit').value = "true";
    document.getElementById('sedekah-id-group').style.display = "block";

    document.getElementById('input_id_sedekah').value = record.id_sedekah;
    document.getElementById('sedekah-tanggal').value = formatDateToInput(record.tanggal);
    document.getElementById('sedekah-id-donatur').value = record.id_donatur || "";
    document.getElementById('sedekah-keterangan').value = record.keterangan || "Cash";

    openModal('modal-sedekah');
}

// Form Submission
async function handleFormSubmit(event, entity) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const formObj = Object.fromEntries(formData.entries());
    
    const isEdit = formObj.is_edit === "true";
    delete formObj.is_edit; // remove meta helper

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerText;
    submitBtn.innerText = 'Menyimpan...';
    submitBtn.disabled = true;

    try {
        if (entity === 'Donatur') {
            const dataToSubmit = {
                nama: formObj.nama,
                no_hp: formObj.no_hp,
                status: formObj.status
            };
            if (isEdit) {
                await API.updateDonatur(formObj.id_donatur, dataToSubmit);
            } else {
                await API.createDonatur(dataToSubmit);
            }
        } 
        else if (entity === 'Transaksi Masuk') {
            const dataToSubmit = {
                tanggal: formObj.tanggal,
                id_donatur: formObj.id_donatur,
                nominal: parseNumber(formObj.nominal),
                keterangan: formObj.keterangan
            };
            if (isEdit) {
                await API.updateTransaksi(formObj.id_transaksi, dataToSubmit);
            } else {
                await API.createTransaksi(dataToSubmit);
            }
        } 
        else if (entity === 'Sedekah Harian') {
            const dataToSubmit = {
                tanggal: formObj.tanggal,
                id_donatur: formObj.id_donatur,
                keterangan: formObj.keterangan
            };
            if (isEdit) {
                await API.updateSedekah(formObj.id_sedekah, dataToSubmit);
            } else {
                await API.createSedekah(dataToSubmit);
            }
        }
        
        form.reset();
        closeModal(form.closest('.modal').id);
        showToast(`Berhasil menyimpan data ${entity}!`);
        await loadAllData();
    } catch (err) {
        showToast("Gagal menyimpan data: " + err.message, "error");
    } finally {
        submitBtn.innerText = originalText;
        submitBtn.disabled = false;
    }
}

// Deletion Custom Modal Trigger
function showDeleteConfirm(entity, id) {
    deleteTarget.entity = entity;
    deleteTarget.id = id;

    document.getElementById('delete-entity-name').innerText = entity;
    document.getElementById('delete-record-id').innerText = id;

    openModal('modal-confirm-delete');
}

async function executeDelete() {
    const { entity, id } = deleteTarget;
    if (!entity || !id) return;

    const confirmBtn = document.getElementById('confirm-delete-action-btn');
    confirmBtn.innerText = 'Menghapus...';
    confirmBtn.disabled = true;

    try {
        if (entity === 'Donatur') await API.deleteDonatur(id);
        if (entity === 'Transaksi Masuk') await API.deleteTransaksi(id);
        if (entity === 'Sedekah Harian') await API.deleteSedekah(id);
        
        closeModal('modal-confirm-delete');
        showToast(`Data ${entity} dengan ID ${id} berhasil dihapus!`);
        await loadAllData();
    } catch(err) {
        showToast("Gagal menghapus data: " + err.message, "error");
    } finally {
        confirmBtn.innerText = 'Ya, Hapus';
        confirmBtn.disabled = false;
        deleteTarget = { entity: null, id: null };
    }
}

// Toast
function showToast(message, type = 'success', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span style="font-size: 1.2rem;">${type === 'success' ? '✅' : '❌'}</span>
        <span>${message}</span>
    `;

    container.appendChild(toast);
    
    // Trigger reflow to initialize CSS transition
    toast.offsetHeight;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, duration);
}

// CSV Export Helper
function exportToCSV(headers, rows, filename) {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // BOM for MS Excel
    csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(",") + "\r\n";
    
    rows.forEach(row => {
        const rowString = row.map(val => {
            const strVal = val === null || val === undefined ? "" : String(val);
            return `"${strVal.replace(/"/g, '""')}"`;
        }).join(",");
        csvContent += rowString + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Berhasil mengekspor ke ${filename}!`);
}

function exportDonaturToCSV() {
    const headers = ["ID Donatur", "Nama", "No HP", "Status"];
    const rows = appState.donatur.map(d => [d.id_donatur, d.nama, d.no_hp || "", d.status || ""]);
    exportToCSV(headers, rows, "laporan_donatur.csv");
}

function exportTransaksiToCSV() {
    const headers = ["ID Transaksi", "Tanggal", "ID Donatur", "Nominal", "Metode", "Keterangan"];
    const rows = appState.transaksi.map(t => [t.id_transaksi, t.tanggal, t.id_donatur, t.nominal, t.metode || "", t.keterangan || ""]);
    exportToCSV(headers, rows, "laporan_transaksi_masuk.csv");
}

function exportSedekahToCSV() {
    const headers = ["ID Sedekah", "Tanggal", "ID Donatur", "Nominal", "Keterangan"];
    const rows = appState.sedekah.map(s => [s.id_sedekah, s.tanggal, s.id_donatur, s.nominal, s.keterangan || ""]);
    exportToCSV(headers, rows, "laporan_sedekah_harian.csv");
}
