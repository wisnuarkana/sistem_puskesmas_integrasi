/**
 * Modul Layanan API Farmasi (Terpusat untuk Integrasi Antar-Modul)
 *
 * Ubah USE_MOCK menjadi `false` dan arahkan FARMASI_BASE_URL ke alamat
 * server backend Farmasi saat tahap integrasi layanan penuh.
 */

export const USE_MOCK = true;
export const FARMASI_BASE_URL =
  import.meta.env.VITE_FARMASI_BASE_URL || 'http://localhost:8002';

export interface ObatItem {
  kode_obat: string;
  nama_obat: string;
  satuan: string;
  stok: number;
  harga: number;
}

export interface DaftarObatPayload {
  kode_obat: string;
  jumlah: number;
  aturan_pakai: string;
}

export interface KirimResepPayload {
  kode_kunjungan: string;
  no_rm: string;
  nama_pasien: string;
  nama_poli: string;
  nama_dokter: string;
  diagnosa: string;
  daftar_obat: DaftarObatPayload[];
}

export interface KirimResepResponse {
  success: boolean;
  no_resep?: string;
  message: string;
  timestamp: string;
}

export interface KirimResepOptions {
  /** Digunakan khusus pada mode mock untuk menguji alur status_resep = Gagal */
  simulateFailure?: boolean;
}

const INITIAL_MOCK_OBAT: ObatItem[] = [
  {
    kode_obat: 'OBT-001',
    nama_obat: 'Paracetamol 500mg',
    satuan: 'Tablet',
    stok: 320,
    harga: 1200,
  },
  {
    kode_obat: 'OBT-002',
    nama_obat: 'Amoxicillin 500mg',
    satuan: 'Kapsul',
    stok: 185,
    harga: 2500,
  },
  {
    kode_obat: 'OBT-003',
    nama_obat: 'Asam Mefenamat 500mg',
    satuan: 'Tablet',
    stok: 140,
    harga: 1800,
  },
  {
    kode_obat: 'OBT-004',
    nama_obat: 'Antasida Doen Kunyah',
    satuan: 'Tablet',
    stok: 210,
    harga: 1000,
  },
  {
    kode_obat: 'OBT-005',
    nama_obat: 'Cetirizine 10mg',
    satuan: 'Tablet',
    stok: 160,
    harga: 1500,
  },
  {
    kode_obat: 'OBT-006',
    nama_obat: 'Vitamin B Kompleks',
    satuan: 'Tablet',
    stok: 400,
    harga: 900,
  },
  {
    kode_obat: 'OBT-007',
    nama_obat: 'Tablet Tambah Darah (Fe)',
    satuan: 'Tablet',
    stok: 275,
    harga: 1100,
  },
  {
    kode_obat: 'OBT-008',
    nama_obat: 'Asam Folat 400mcg',
    satuan: 'Tablet',
    stok: 230,
    harga: 1300,
  },
  {
    kode_obat: 'OBT-009',
    nama_obat: 'Ambroxol 30mg',
    satuan: 'Tablet',
    stok: 150,
    harga: 1600,
  },
  {
    kode_obat: 'OBT-010',
    nama_obat: 'Ibuprofen 400mg',
    satuan: 'Tablet',
    stok: 125,
    harga: 1900,
  },
  {
    kode_obat: 'OBT-011',
    nama_obat: 'Oralit Sachet 200ml',
    satuan: 'Sachet',
    stok: 190,
    harga: 2000,
  },
  {
    kode_obat: 'OBT-012',
    nama_obat: 'Salbutamol 2mg',
    satuan: 'Tablet',
    stok: 95,
    harga: 1400,
  },
];

const MOCK_STOCK_STORAGE_KEY = 'puskesmas_mock_farmasi_obat_v1';

function loadMockObat(): ObatItem[] {
  try {
    const saved = localStorage.getItem(MOCK_STOCK_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as ObatItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial mock data
  }
  return INITIAL_MOCK_OBAT.map((item) => ({ ...item }));
}

function saveMockObat(items: ObatItem[]): void {
  try {
    localStorage.setItem(MOCK_STOCK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues in mock mode
  }
}

export function resetMockObatStock(): void {
  saveMockObat(INITIAL_MOCK_OBAT.map((item) => ({ ...item })));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * GET /api/obat
 * Mengambil daftar obat beserta satuan, stok tersedia, dan harga dari Modul Farmasi.
 */
export async function getObat(): Promise<ObatItem[]> {
  if (USE_MOCK) {
    await delay(280);
    return loadMockObat();
  }

  const response = await fetch(`${FARMASI_BASE_URL}/api/obat`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Gagal memuat data obat dari Farmasi (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as ObatItem[] | { data?: ObatItem[] };
  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.data)) {
    return data.data;
  }
  throw new Error('Format respons GET /api/obat tidak sesuai.');
}

/**
 * POST /api/resep
 * Mengirim resep dokter ke Modul Farmasi dengan kontrak payload standar.
 */
export async function kirimResep(
  payload: KirimResepPayload,
  options?: KirimResepOptions
): Promise<KirimResepResponse> {
  if (USE_MOCK) {
    await delay(650);

    if (options?.simulateFailure) {
      throw new Error(
        'Simulasi koneksi gagal: Server Modul Farmasi tidak merespons (503 Service Unavailable).'
      );
    }

    if (!payload.daftar_obat || payload.daftar_obat.length === 0) {
      throw new Error('Daftar obat pada resep tidak boleh kosong.');
    }

    // Validasi & kurangi stok pada data mock lokal agar realistis
    const currentObat = loadMockObat();
    for (const item of payload.daftar_obat) {
      const found = currentObat.find((o) => o.kode_obat === item.kode_obat);
      if (!found) {
        throw new Error(`Kode obat ${item.kode_obat} tidak ditemukan di sistem Farmasi.`);
      }
      if (item.jumlah > found.stok) {
        throw new Error(
          `Stok ${found.nama_obat} tidak mencukupi (tersedia ${found.stok} ${found.satuan}).`
        );
      }
    }

    const updatedObat = currentObat.map((obat) => {
      const ordered = payload.daftar_obat.filter((d) => d.kode_obat === obat.kode_obat);
      if (ordered.length === 0) return obat;
      const totalQty = ordered.reduce((sum, d) => sum + d.jumlah, 0);
      return { ...obat, stok: Math.max(0, obat.stok - totalQty) };
    });
    saveMockObat(updatedObat);

    const suffix = payload.kode_kunjungan.split('-').pop() || '001';
    const dateStamp = payload.kode_kunjungan.split('-')[1] || 'TODAY';

    return {
      success: true,
      no_resep: `RSP-${dateStamp}-${suffix}`,
      message: 'Resep berhasil diterima dan masuk antrean penyiapan Farmasi.',
      timestamp: new Date().toISOString(),
    };
  }

  const response = await fetch(`${FARMASI_BASE_URL}/api/resep`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { message?: string; error?: string };
      errorDetail = errBody.message || errBody.error || errorDetail;
    } catch {
      // keep default HTTP status message
    }
    throw new Error(`Gagal mengirim resep ke Farmasi: ${errorDetail}`);
  }

  const result = (await response.json()) as Partial<KirimResepResponse>;
  return {
    success: true,
    no_resep: result.no_resep,
    message: result.message || 'Resep berhasil dikirim ke Farmasi.',
    timestamp: result.timestamp || new Date().toISOString(),
  };
}
