export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type PoliType = 'Poli Umum' | 'Poli Gigi' | 'Poli KIA';

export type QueueStatus = 'Menunggu' | 'Diperiksa' | 'Selesai';

export type PrescriptionStatus = 'Belum Dikirim' | 'Terkirim' | 'Gagal';

export type PageId = 'dashboard' | 'pasien' | 'pendaftaran' | 'pemeriksaan';

export interface Patient {
  id: string;
  no_rm: string;
  nik: string;
  nama: string;
  jenis_kelamin: JenisKelamin;
  tgl_lahir: string; // YYYY-MM-DD
  no_hp: string;
  alamat: string;
  created_at: string;
}

export interface PrescriptionRow {
  id: string;
  kode_obat: string;
  nama_obat: string;
  satuan: string;
  harga: number;
  jumlah: number;
  aturan_pakai: string;
}

export interface Examination {
  nama_dokter: string;
  keluhan: string;
  diagnosa: string;
  tindakan: string;
  daftar_obat: PrescriptionRow[];
  status_resep: PrescriptionStatus;
  waktu_simpan: string;
  waktu_kirim_resep?: string;
  id_resep?: string;
  no_resep_farmasi?: string;
  status_farmasi?: string;
  status_pembayaran?: string;
  total_estimasi?: number;
  updated_at_farmasi?: string;
  pesan_pengiriman?: string;
  error_details?: string[];
}

export interface Visit {
  id: string;
  kode_kunjungan: string; // KNJ-YYYYMMDD-001
  no_antrean: string; // U-001, G-001, K-001
  pasien_id: string;
  poli: PoliType;
  tanggal: string; // YYYY-MM-DD
  waktu_daftar: string; // HH:mm
  status: QueueStatus;
  pemeriksaan?: Examination;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export const POLI_LIST: PoliType[] = ['Poli Umum', 'Poli Gigi', 'Poli KIA'];

export const POLI_PREFIX: Record<PoliType, string> = {
  'Poli Umum': 'U',
  'Poli Gigi': 'G',
  'Poli KIA': 'K',
};

export const DEFAULT_DOKTER_BY_POLI: Record<PoliType, string> = {
  'Poli Umum': 'dr. Hendra Wijaya',
  'Poli Gigi': 'drg. Ratna Puspita',
  'Poli KIA': 'dr. Nadia Kusuma',
};
