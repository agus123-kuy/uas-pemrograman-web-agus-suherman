// Data simulasi (client-side) untuk aplikasi BayarKita
const billData = {
  pln: {
    "123456789012": { name: "Agus Shuherman", address: "Jl. Raya Pamulang No. 12, Tangerang Selatan", period: "Desember 2026", baseAmount: 245000, penalty: 0, dueDate: "2026-12-20", tariff: "R1 / 1300VA" },
    "123456789013": { name: "Siti Rahma", address: "Jl. Kemang Selatan No. 8, Jakarta Selatan", period: "Desember 2026", baseAmount: 380000, penalty: 15000, dueDate: "2026-12-18", tariff: "R1 / 2200VA" },
    "123456789014": { name: "Budi Santoso", address: "Jl. Margonda Raya No. 45, Depok", period: "Desember 2026", baseAmount: 192500, penalty: 0, dueDate: "2026-12-22", tariff: "R1 / 900VA" },
    "123456789015": { name: "Dewi Lestari", address: "Jl. Boulevard Bintaro No. 3, Tangsel", period: "Desember 2026", baseAmount: 520000, penalty: 25000, dueDate: "2026-12-15", tariff: "R2 / 3500VA" },
    "123456789016": { name: "Andi Pratama", address: "Jl. Kebayoran Baru No. 21, Jakarta Selatan", period: "Desember 2026", baseAmount: 310000, penalty: 0, dueDate: "2026-12-25", tariff: "R1 / 1300VA" }
  },
  pdam: {
    "8800112233": { name: "Agus Shuherman", address: "Perum Villa Pamulang Blok B4", period: "Desember 2026", baseAmount: 85000, penalty: 0, dueDate: "2026-12-21", usage: "18 m³" },
    "8800112234": { name: "Rina Kusuma", address: "Jl. Cendrawasih No. 7, Bekasi", period: "Desember 2026", baseAmount: 124000, penalty: 10000, dueDate: "2026-12-17", usage: "27 m³" },
    "8800112235": { name: "Hendra Wijaya", address: "Jl. Melati No. 19, Bogor", period: "Desember 2026", baseAmount: 67500, penalty: 0, dueDate: "2026-12-24", usage: "14 m³" }
  },
  internet: {
    "1212000991": { name: "Agus Shuherman", address: "IndiHome 50 Mbps — Pamulang", period: "Desember 2026", baseAmount: 375000, penalty: 0, dueDate: "2026-12-20", provider: "IndiHome" },
    "1212000992": { name: "Nadia Putri", address: "Biznet Home 100 Mbps — Jaksel", period: "Desember 2026", baseAmount: 425000, penalty: 15000, dueDate: "2026-12-16", provider: "Biznet" },
    "1212000993": { name: "Fajar Nugroho", address: "MyRepublic 30 Mbps — Depok", period: "Desember 2026", baseAmount: 295000, penalty: 0, dueDate: "2026-12-23", provider: "MyRepublic" }
  },
  seminar: {
    "SEM2026AI": { name: "Peserta Seminar Nasional AI", address: "Auditorium Universitas Pamulang", period: "28 Desember 2026", baseAmount: 75000, penalty: 0, dueDate: "2026-12-26", event: "Workshop Frontend & AI 2026" },
    "EVT2026UX": { name: "Peserta UI/UX Bootcamp", address: "Hybrid (Zoom + Aula Kampus)", period: "10 Januari 2027", baseAmount: 120000, penalty: 0, dueDate: "2027-01-05", event: "Modern Design System Bootcamp" },
    "SEM2026DEV": { name: "Peserta DevOps Talk", address: "Jakarta Convention Hall", period: "15 Januari 2027", baseAmount: 100000, penalty: 0, dueDate: "2027-01-12", event: "CI/CD & Cloud Native Summit" }
  }
};

// Data Mahasiswa & Cicilan Biaya Kuliah / SPP (minimal 6-8 item per NIM)
const sppData = {
  "231011402716": {
    name: "Agus Shuherman",
    prodi: "Teknik Informatika (S1)",
    semester: "2025/2026 Ganjil",
    items: [
      { id: 1, code: "986248962486431", desc: "Registrasi Ulang Semester 2025/2026", amount: 300000, status: "paid" },
      { id: 2, code: "986248962486432", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", amount: 450000, status: "paid" },
      { id: 3, code: "986248962486433", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", amount: 450000, status: "paid" },
      { id: 4, code: "986248962486434", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", amount: 450000, status: "unpaid" },
      { id: 5, code: "986248962486435", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", amount: 450000, status: "unpaid" },
      { id: 6, code: "986248962486438", desc: "Tagihan UTS — Semester 20252", amount: 350000, status: "unpaid" },
      { id: 7, code: "986248962486439", desc: "Tagihan UAS — Semester 20252", amount: 350000, status: "unpaid" },
      { id: 8, code: "986248962486440", desc: "Praktikum Pemrograman Web 2", amount: 200000, status: "unpaid" }
    ]
  },
  "231011400001": {
    name: "Andi Pratama",
    prodi: "Teknik Informatika (S1)",
    semester: "2025/2026 Ganjil",
    items: [
      { id: 1, code: "770011223344551", desc: "Registrasi Ulang Semester 2025/2026", amount: 300000, status: "paid" },
      { id: 2, code: "770011223344552", desc: "SPP Cicilan ke-1", amount: 450000, status: "paid" },
      { id: 3, code: "770011223344553", desc: "SPP Cicilan ke-2", amount: 450000, status: "unpaid" },
      { id: 4, code: "770011223344554", desc: "SPP Cicilan ke-3", amount: 450000, status: "unpaid" },
      { id: 5, code: "770011223344555", desc: "SPP Cicilan ke-4", amount: 450000, status: "unpaid" },
      { id: 6, code: "770011223344556", desc: "Tagihan UTS — Semester 20252", amount: 350000, status: "unpaid" },
      { id: 7, code: "770011223344557", desc: "Tagihan UAS — Semester 20252", amount: 350000, status: "unpaid" }
    ]
  },
  "231011400002": {
    name: "Siti Rahma",
    prodi: "Sistem Informasi (S1)",
    semester: "2025/2026 Ganjil",
    items: [
      { id: 1, code: "660011223344661", desc: "Registrasi Ulang Semester 2025/2026", amount: 300000, status: "paid" },
      { id: 2, code: "660011223344662", desc: "SPP Cicilan ke-1", amount: 400000, status: "paid" },
      { id: 3, code: "660011223344663", desc: "SPP Cicilan ke-2", amount: 400000, status: "paid" },
      { id: 4, code: "660011223344664", desc: "SPP Cicilan ke-3", amount: 400000, status: "paid" },
      { id: 5, code: "660011223344665", desc: "Tagihan UTS — Semester 20252", amount: 300000, status: "unpaid" },
      { id: 6, code: "660011223344666", desc: "Tagihan UAS — Semester 20252", amount: 300000, status: "unpaid" }
    ]
  }
};

// Provider & Prefix mapping
const providers = [
  { id: "telkomsel", name: "Telkomsel", color: "bg-red-600", badge: "bg-red-100 text-red-700", prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"] },
  { id: "xl", name: "XL Axiata", color: "bg-blue-600", badge: "bg-blue-100 text-blue-700", prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"] },
  { id: "indosat", name: "Indosat", color: "bg-amber-500", badge: "bg-amber-100 text-amber-800", prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"] },
  { id: "tri", name: "Tri (3)", color: "bg-purple-600", badge: "bg-purple-100 text-purple-700", prefixes: ["0895", "0896", "0897", "0898", "0899"] },
  { id: "smartfren", name: "Smartfren", color: "bg-rose-500", badge: "bg-rose-100 text-rose-700", prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"] },
  { id: "axis", name: "Axis", color: "bg-fuchsia-600", badge: "bg-fuchsia-100 text-fuchsia-700", prefixes: ["0831", "0832", "0833", "0838"] }
];

const pulsaNominals = [
  { nominal: 10000, price: 11500 },
  { nominal: 25000, price: 26500 },
  { nominal: 50000, price: 51000 },
  { nominal: 100000, price: 100500 },
  { nominal: 200000, price: 200000 }
];

const dataPackages = [
  { id: "d1", name: "Hemat 5 GB / 7 Hari", desc: "Kuota utama semua jaringan", price: 22000 },
  { id: "d2", name: "Freedom 15 GB / 30 Hari", desc: "10 GB Utama + 5 GB Aplikasi", price: 55000 },
  { id: "d3", name: "Combo 30 GB / 30 Hari", desc: "24 GB Utama + 6 GB Malam", price: 85000 },
  { id: "d4", name: "Super Besar 65 GB / 30 Hari", desc: "Semua jaringan + Nelpon sesama", price: 135000 }
];

const tellerLocations = [
  "Kantor BayarKita Pamulang — Jl. Surya Kencana No. 1, Tangsel",
  "Gerai Mitra Alfamart / Indomaret Terdekat",
  "Cabang Bank BCA / BNI / Mandiri — Layanan Teller Tunai"
];
