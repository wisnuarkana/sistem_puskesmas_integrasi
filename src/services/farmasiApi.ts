/**
 * Modul Layanan API Farmasi & Konfigurasi Endpoint (Terpusat untuk Integrasi Antar-Modul)
 *
 * Seluruh alamat endpoint dan API Key dibaca dari environment variables Vite:
 * - VITE_BACKEND_URL
 * - VITE_FARMASI_BASE_URL
 * - VITE_FARMASI_API_KEY
 */

export const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL || ''
).replace(/\/+$/, '');

export const FARMASI_BASE_URL = (
  import.meta.env.VITE_FARMASI_BASE_URL || ''
).replace(/\/+$/, '');

export const FARMASI_API_KEY = import.meta.env.VITE_FARMASI_API_KEY || '';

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
  status_farmasi?: string;
  total_estimasi?: number;
  message: string;
  timestamp: string;
}

export interface StatusResepFarmasi {
  id_resep: string;
  kode_kunjungan: string;
  status_farmasi: string;
  status_pembayaran: string;
  updated_at: string;
}

/**
 * Cek konektivitas ke endpoint health check GET /api pada server Farmasi.
 */
export async function checkFarmasiConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  if (!FARMASI_BASE_URL) {
    return {
      connected: false,
      message: 'Konfigurasi VITE_FARMASI_BASE_URL belum diatur.',
    };
  }

  try {
    const response = await fetch(`${FARMASI_BASE_URL}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      return {
        connected: false,
        message: `Server Farmasi merespons HTTP ${response.status}`,
      };
    }
    return {
      connected: true,
      message: `Terhubung ke ${FARMASI_BASE_URL}`,
    };
  } catch (err) {
    return {
      connected: false,
      message:
        err instanceof Error
          ? err.message
          : `Tidak dapat menghubungi ${FARMASI_BASE_URL}`,
    };
  }
}

/**
 * GET /api/obat
 * Mengambil daftar obat beserta satuan, stok tersedia, dan harga dari Modul Farmasi.
 */
export async function getObat(): Promise<ObatItem[]> {
  if (!FARMASI_BASE_URL) {
    throw new Error('Konfigurasi VITE_FARMASI_BASE_URL belum diatur.');
  }

  const response = await fetch(`${FARMASI_BASE_URL}/obat`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'x-api-key': FARMASI_API_KEY,
    },
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody.message) errorDetail = errBody.message;
    } catch {
      // keep HTTP status
    }
    throw new Error(`Gagal memuat data obat dari Farmasi (${errorDetail}).`);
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
  payload: KirimResepPayload
): Promise<KirimResepResponse> {
  if (!FARMASI_BASE_URL) {
    throw new Error('Konfigurasi VITE_FARMASI_BASE_URL belum diatur.');
  }

  const response = await fetch(`${FARMASI_BASE_URL}/resep`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-api-key': FARMASI_API_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as {
        message?: string;
        error?: string;
        errors?: Record<string, string>;
      };
      const fieldErrors = errBody.errors
        ? Object.values(errBody.errors).filter(Boolean).join('; ')
        : '';
      const baseMsg = errBody.message || errBody.error || errorDetail;
      errorDetail = fieldErrors ? `${baseMsg} (${fieldErrors})` : baseMsg;
    } catch {
      // keep default HTTP status message
    }
    throw new Error(`Gagal mengirim resep ke Farmasi: ${errorDetail}`);
  }

  const result = (await response.json()) as {
    message?: string;
    no_resep?: string;
    timestamp?: string;
    data?: {
      id_resep?: string;
      status_farmasi?: string;
      total_estimasi?: number;
    };
  };
  return {
    success: true,
    no_resep: result.data?.id_resep || result.no_resep,
    status_farmasi: result.data?.status_farmasi,
    total_estimasi: result.data?.total_estimasi,
    message: result.message || 'Resep berhasil dikirim ke Farmasi.',
    timestamp: result.timestamp || new Date().toISOString(),
  };
}

/**
 * GET /api/resep/{kode_kunjungan}
 * Melacak progres penebusan obat dan status pembayaran kasir di SIM-Farmasi.
 */
export async function getStatusResep(
  kodeKunjungan: string
): Promise<StatusResepFarmasi> {
  if (!FARMASI_BASE_URL) {
    throw new Error('Konfigurasi VITE_FARMASI_BASE_URL belum diatur.');
  }

  const response = await fetch(
    `${FARMASI_BASE_URL}/resep/${encodeURIComponent(kodeKunjungan)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-api-key': FARMASI_API_KEY,
      },
    }
  );

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody.message) errorDetail = errBody.message;
    } catch {
      // keep HTTP status
    }
    throw new Error(`Gagal memeriksa status resep (${errorDetail}).`);
  }

  const result = (await response.json()) as { data?: StatusResepFarmasi };
  if (!result.data) {
    throw new Error('Format respons GET /api/resep/{kode_kunjungan} tidak sesuai.');
  }
  return result.data;
}
