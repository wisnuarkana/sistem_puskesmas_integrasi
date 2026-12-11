/**
 * Modul Layanan API Farmasi — API Contract v1.1 (Live Production)
 *
 * Default USE_MOCK = false agar langsung terhubung ke API Live Production.
 * Mode Mock tetap tersedia sebagai fallback / pengujian melalui toggle di sidebar.
 */

export const FARMASI_BASE_URL = (
  import.meta.env.VITE_FARMASI_BASE_URL ||
  'https://sistem-apotek-kel1.netlify.app/api'
).replace(/\/+$/, '');

export const FARMASI_API_KEY =
  import.meta.env.VITE_FARMASI_API_KEY || 'sistem-apotek';

export const USE_MOCK = false;

const MOCK_MODE_STORAGE_KEY = 'puskesmas_farmasi_use_mock_v1';
const MOCK_STOCK_STORAGE_KEY = 'puskesmas_mock_farmasi_obat_v2';
const MOCK_RESEP_STORAGE_KEY = 'puskesmas_mock_farmasi_resep_v2';

export function getUseMock(): boolean {
  try {
    const saved = localStorage.getItem(MOCK_MODE_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return USE_MOCK;
}

export function setUseMock(enabled: boolean): void {
  try {
    localStorage.setItem(MOCK_MODE_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

export interface HealthCheckResult {
  ok: boolean;
  status?: number;
  message: string;
  checkedAt: string;
}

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
  id_resep?: string;
  no_resep?: string;
  status_farmasi?: string;
  total_estimasi?: number;
  message: string;
  timestamp: string;
}

export interface StatusResepResponse {
  kode_kunjungan: string;
  id_resep?: string;
  status_farmasi: string;
  status_pembayaran: string;
  total_estimasi?: number;
  updated_at?: string;
}

export interface KirimResepOptions {
  /** Digunakan khusus pada mode mock untuk menguji alur status_resep = Gagal */
  simulateFailure?: boolean;
}

export class FarmasiApiError extends Error {
  status?: number;
  fieldErrors?: string[];

  constructor(message: string, status?: number, fieldErrors?: string[]) {
    super(message);
    this.name = 'FarmasiApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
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
  {
    kode_obat: 'OBT-013',
    nama_obat: 'Klorfeniramin Maleat (CTM) 4mg',
    satuan: 'Tablet',
    stok: 0,
    harga: 800,
  },
];

function getAuthHeaders(includeContentType = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'x-api-key': FARMASI_API_KEY,
  };
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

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
    // fallback
  }
  return INITIAL_MOCK_OBAT.map((item) => ({ ...item }));
}

function saveMockObat(items: ObatItem[]): void {
  try {
    localStorage.setItem(MOCK_STOCK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function loadMockResepMap(): Record<string, StatusResepResponse> {
  try {
    const saved = localStorage.getItem(MOCK_RESEP_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Record<string, StatusResepResponse>;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return {};
}

function saveMockResepRecord(record: StatusResepResponse): void {
  try {
    const map = loadMockResepMap();
    map[record.kode_kunjungan] = record;
    localStorage.setItem(MOCK_RESEP_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function resetMockObatStock(): void {
  saveMockObat(INITIAL_MOCK_OBAT.map((item) => ({ ...item })));
  try {
    localStorage.removeItem(MOCK_RESEP_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractValidationErrors(errorsField: unknown): string[] {
  if (!errorsField) return [];
  if (Array.isArray(errorsField)) {
    return errorsField
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
          const field = obj.field || obj.path || obj.param;
          const msg = obj.message || obj.msg || obj.error;
          if (field && msg) return `${String(field)}: ${String(msg)}`;
          if (msg) return String(msg);
          return JSON.stringify(entry);
        }
        return String(entry);
      })
      .filter(Boolean);
  }
  if (typeof errorsField === 'object') {
    const result: string[] = [];
    for (const [key, value] of Object.entries(errorsField as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        for (const msg of value) {
          result.push(`${key}: ${String(msg)}`);
        }
      } else if (value) {
        result.push(`${key}: ${String(value)}`);
      }
    }
    return result;
  }
  return [String(errorsField)];
}

function normalizeObatItem(raw: Record<string, unknown>): ObatItem {
  return {
    kode_obat: String(raw.kode_obat ?? raw.kode ?? raw.id ?? ''),
    nama_obat: String(raw.nama_obat ?? raw.nama ?? 'Obat'),
    satuan: String(raw.satuan ?? 'Tablet'),
    stok: Number(raw.stok ?? 0),
    harga: Number(raw.harga ?? 0),
  };
}

/**
 * GET ${FARMASI_BASE_URL}
 * Health check koneksi ke server API Farmasi (tanpa header x-api-key).
 */
export async function checkHealth(): Promise<HealthCheckResult> {
  const checkedAt = new Date().toISOString();

  if (getUseMock()) {
    await delay(180);
    return {
      ok: true,
      status: 200,
      message: 'Berjalan dalam Mode Mock lokal.',
      checkedAt,
    };
  }

  try {
    const response = await fetch(FARMASI_BASE_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (response.ok) {
      return {
        ok: true,
        status: response.status,
        message: 'API Farmasi aktif dan merespons normal (200 OK).',
        checkedAt,
      };
    }

    return {
      ok: false,
      status: response.status,
      message: `Server API Farmasi mengembalikan HTTP ${response.status}.`,
      checkedAt,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Tidak dapat terhubung ke server API Farmasi: ${err.message}`
          : 'Tidak dapat terhubung ke server API Farmasi.',
      checkedAt,
    };
  }
}

/**
 * GET ${FARMASI_BASE_URL}/obat
 * Mengambil daftar obat beserta satuan, stok tersedia, dan harga.
 */
export async function getObat(): Promise<ObatItem[]> {
  if (getUseMock()) {
    await delay(250);
    return loadMockObat();
  }

  let response: Response;
  try {
    response = await fetch(`${FARMASI_BASE_URL}/obat`, {
      method: 'GET',
      headers: getAuthHeaders(false),
    });
  } catch {
    throw new FarmasiApiError(
      `Gagal terhubung ke ${FARMASI_BASE_URL}/obat. Periksa koneksi internet atau beralih ke Mode Mock.`
    );
  }

  if (response.status === 401) {
    throw new FarmasiApiError(
      'API Key tidak valid (401 Unauthorized). Gagal memuat daftar obat dari Farmasi.',
      401
    );
  }

  if (!response.ok) {
    throw new FarmasiApiError(
      `Gagal memuat daftar obat dari Farmasi (HTTP ${response.status}).`,
      response.status
    );
  }

  const body = (await response.json()) as
    | Record<string, unknown>[]
    | { data?: Record<string, unknown>[]; obat?: Record<string, unknown>[] };

  const rawList = Array.isArray(body)
    ? body
    : Array.isArray(body?.data)
      ? body.data
      : Array.isArray(body?.obat)
        ? body.obat
        : null;

  if (!rawList) {
    throw new FarmasiApiError('Format respons GET /obat tidak sesuai kontrak API v1.1.');
  }

  return rawList.map(normalizeObatItem);
}

/**
 * POST ${FARMASI_BASE_URL}/resep
 * Mengirim resep dokter ke Modul Farmasi (API Contract v1.1).
 */
export async function kirimResep(
  payload: KirimResepPayload,
  options?: KirimResepOptions
): Promise<KirimResepResponse> {
  if (getUseMock()) {
    await delay(600);

    if (options?.simulateFailure) {
      throw new FarmasiApiError(
        'Simulasi gagal (422 Unprocessable Entity): Stok obat tidak mencukupi atau koneksi Farmasi bermasalah.',
        422,
        ['Simulasi kegagalan aktif — matikan opsi simulasi untuk mengirim ulang.']
      );
    }

    if (!payload.daftar_obat || payload.daftar_obat.length === 0) {
      throw new FarmasiApiError('Daftar obat pada resep tidak boleh kosong.', 422, [
        'daftar_obat: Minimal 1 item obat wajib dipilih.',
      ]);
    }

    const currentObat = loadMockObat();
    const validationErrors: string[] = [];
    let totalEstimasi = 0;

    for (const item of payload.daftar_obat) {
      const found = currentObat.find((o) => o.kode_obat === item.kode_obat);
      if (!found) {
        validationErrors.push(`Kode obat ${item.kode_obat} tidak ditemukan.`);
      } else if (found.stok === 0) {
        validationErrors.push(`${found.nama_obat} saat ini Stok Habis.`);
      } else if (item.jumlah > found.stok) {
        validationErrors.push(
          `Stok ${found.nama_obat} tidak mencukupi (tersedia ${found.stok} ${found.satuan}).`
        );
      } else {
        totalEstimasi += found.harga * item.jumlah;
      }
    }

    if (validationErrors.length > 0) {
      throw new FarmasiApiError(
        validationErrors.join(' '),
        422,
        validationErrors
      );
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
    const idResep = `RSP-${dateStamp}-${suffix}`;
    const nowISO = new Date().toISOString();

    saveMockResepRecord({
      kode_kunjungan: payload.kode_kunjungan,
      id_resep: idResep,
      status_farmasi: 'Menunggu',
      status_pembayaran: 'Belum Lunas',
      total_estimasi: totalEstimasi,
      updated_at: nowISO,
    });

    return {
      success: true,
      id_resep: idResep,
      no_resep: idResep,
      status_farmasi: 'Menunggu',
      total_estimasi: totalEstimasi,
      message: 'Resep berhasil dikirim dan masuk antrean penyiapan Farmasi.',
      timestamp: nowISO,
    };
  }

  let response: Response;
  try {
    response = await fetch(`${FARMASI_BASE_URL}/resep`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(payload),
    });
  } catch {
    throw new FarmasiApiError(
      `Gagal terhubung ke ${FARMASI_BASE_URL}/resep. Periksa koneksi jaringan ke server Farmasi.`
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (response.status === 401) {
    throw new FarmasiApiError(
      'API Key tidak valid (401 Unauthorized). Pastikan header x-api-key sesuai dengan konfigurasi server Farmasi.',
      401
    );
  }

  if (response.status === 422) {
    const fieldErrors = extractValidationErrors(body.errors);
    const serverMsg =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim()
        : 'Validasi resep ditolak oleh Farmasi (422 Unprocessable Entity).';
    const combinedMessage =
      fieldErrors.length > 0 ? `${serverMsg} — ${fieldErrors.join('; ')}` : serverMsg;
    throw new FarmasiApiError(combinedMessage, 422, fieldErrors);
  }

  if (response.status !== 201 && !response.ok) {
    const errMsg =
      typeof body.message === 'string'
        ? body.message
        : typeof body.error === 'string'
          ? body.error
          : `HTTP ${response.status}`;
    throw new FarmasiApiError(
      `Gagal mengirim resep ke Farmasi: ${errMsg}`,
      response.status
    );
  }

  const data =
    body.data && typeof body.data === 'object'
      ? (body.data as Record<string, unknown>)
      : body;

  const idResepRaw = data.id_resep ?? data.no_resep ?? data.id;
  const idResep = idResepRaw !== undefined && idResepRaw !== null ? String(idResepRaw) : undefined;
  const statusFarmasi =
    typeof data.status_farmasi === 'string' && data.status_farmasi.trim()
      ? data.status_farmasi
      : 'Menunggu';
  const totalEstimasi =
    data.total_estimasi !== undefined && data.total_estimasi !== null
      ? Number(data.total_estimasi)
      : undefined;

  return {
    success: true,
    id_resep: idResep,
    no_resep: idResep,
    status_farmasi: statusFarmasi,
    total_estimasi: Number.isNaN(totalEstimasi) ? undefined : totalEstimasi,
    message:
      typeof body.message === 'string' && body.message.trim()
        ? body.message
        : 'Resep berhasil dibuat di sistem Farmasi (201 Created).',
    timestamp:
      typeof data.updated_at === 'string'
        ? data.updated_at
        : typeof data.created_at === 'string'
          ? data.created_at
          : new Date().toISOString(),
  };
}

/**
 * GET ${FARMASI_BASE_URL}/resep/${kode_kunjungan}
 * Memeriksa status penyiapan obat (status_farmasi) dan status pembayaran di Modul Farmasi.
 */
export async function getStatusResep(
  kodeKunjungan: string
): Promise<StatusResepResponse> {
  if (getUseMock()) {
    await delay(300);
    const map = loadMockResepMap();
    const stored = map[kodeKunjungan];
    if (stored) {
      return stored;
    }
    // Fallback mock response for seed visits ending with -001 or -003
    if (kodeKunjungan.endsWith('-001')) {
      return {
        kode_kunjungan: kodeKunjungan,
        id_resep: kodeKunjungan.replace('KNJ-', 'RSP-'),
        status_farmasi: 'Selesai',
        status_pembayaran: 'Lunas',
        total_estimasi: 28000,
        updated_at: new Date().toISOString(),
      };
    }
    if (kodeKunjungan.endsWith('-003')) {
      return {
        kode_kunjungan: kodeKunjungan,
        id_resep: kodeKunjungan.replace('KNJ-', 'RSP-'),
        status_farmasi: 'Menunggu',
        status_pembayaran: 'Belum Lunas',
        total_estimasi: 72000,
        updated_at: new Date().toISOString(),
      };
    }
    throw new FarmasiApiError(
      `Data resep untuk kunjungan ${kodeKunjungan} belum ditemukan di sistem Farmasi.`,
      404
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `${FARMASI_BASE_URL}/resep/${encodeURIComponent(kodeKunjungan)}`,
      {
        method: 'GET',
        headers: getAuthHeaders(false),
      }
    );
  } catch {
    throw new FarmasiApiError(
      `Gagal terhubung ke ${FARMASI_BASE_URL}/resep/${kodeKunjungan}. Periksa koneksi internet Anda.`
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (response.status === 404) {
    const serverMsg =
      typeof body.message === 'string' && body.message.trim()
        ? body.message
        : `Data resep untuk kode kunjungan ${kodeKunjungan} belum ditemukan di sistem Farmasi (404 Not Found).`;
    throw new FarmasiApiError(serverMsg, 404);
  }

  if (response.status === 401) {
    throw new FarmasiApiError(
      'API Key tidak valid (401 Unauthorized). Tidak dapat memeriksa status resep.',
      401
    );
  }

  if (!response.ok) {
    const errMsg =
      typeof body.message === 'string' ? body.message : `HTTP ${response.status}`;
    throw new FarmasiApiError(`Gagal memeriksa status resep: ${errMsg}`, response.status);
  }

  const data =
    body.data && typeof body.data === 'object'
      ? (body.data as Record<string, unknown>)
      : body;

  const idResepRaw = data.id_resep ?? data.no_resep ?? data.id;
  const totalRaw = data.total_estimasi ?? data.total_harga ?? data.total;

  return {
    kode_kunjungan: String(data.kode_kunjungan ?? kodeKunjungan),
    id_resep:
      idResepRaw !== undefined && idResepRaw !== null ? String(idResepRaw) : undefined,
    status_farmasi: String(data.status_farmasi ?? data.status ?? 'Menunggu'),
    status_pembayaran: String(data.status_pembayaran ?? 'Belum Lunas'),
    total_estimasi:
      totalRaw !== undefined && totalRaw !== null && !Number.isNaN(Number(totalRaw))
        ? Number(totalRaw)
        : undefined,
    updated_at:
      typeof data.updated_at === 'string'
        ? data.updated_at
        : typeof data.created_at === 'string'
          ? data.created_at
          : undefined,
  };
}
