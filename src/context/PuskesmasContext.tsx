import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedPatients, createSeedVisits } from '../data/seedData';
import {
  checkHealth,
  FarmasiApiError,
  getUseMock,
  kirimResep,
  KirimResepPayload,
  resetMockObatStock,
  setUseMock,
  StatusResepResponse,
} from '../services/farmasiApi';
import {
  Examination,
  POLI_PREFIX,
  Patient,
  PoliType,
  PrescriptionRow,
  QueueStatus,
  ToastMessage,
  Visit,
} from '../types/puskesmas';
import { getCurrentTimeHHMM, getTodayCompact, getTodayISO } from '../utils/formatters';

const STORAGE_KEY_PATIENTS = 'puskesmas_k1_patients_v1';
const STORAGE_KEY_VISITS = 'puskesmas_k1_visits_v1';

export type FarmasiHealthStatus = 'checking' | 'connected' | 'disconnected' | 'mock';

interface NewPatientInput {
  nik: string;
  nama: string;
  jenis_kelamin: Patient['jenis_kelamin'];
  tgl_lahir: string;
  no_hp: string;
  alamat: string;
}

interface SaveExamInput {
  nama_dokter: string;
  keluhan: string;
  diagnosa: string;
  tindakan: string;
  daftar_obat: PrescriptionRow[];
}

interface PuskesmasContextValue {
  patients: Patient[];
  visits: Visit[];
  todayVisits: Visit[];
  toasts: ToastMessage[];
  nextNoRm: string;
  useMockMode: boolean;
  healthStatus: FarmasiHealthStatus;
  healthMessage: string;
  toggleMockMode: (nextMock: boolean) => void;
  refreshHealth: () => Promise<void>;
  getNextKodeKunjungan: () => string;
  getNextNoAntrean: (poli: PoliType) => string;
  getPatientById: (id: string) => Patient | undefined;
  addPatient: (input: NewPatientInput) => Patient;
  updatePatient: (id: string, input: NewPatientInput) => void;
  registerVisit: (pasienId: string, poli: PoliType) => Visit;
  updateVisitStatus: (visitId: string, status: QueueStatus) => void;
  saveExaminationDraft: (visitId: string, input: SaveExamInput) => void;
  saveAndDispatchPrescription: (
    visitId: string,
    input: SaveExamInput,
    simulateFailure?: boolean
  ) => Promise<{ success: boolean; message: string }>;
  syncVisitFarmasiStatus: (visitId: string, statusData: StatusResepResponse) => void;
  resetDemoData: () => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const PuskesmasContext = createContext<PuskesmasContextValue | null>(null);

function loadFromStorage<T>(key: string, fallbackFactory: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as T;
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  return fallbackFactory();
}

export function PuskesmasProvider({ children }: { children: React.ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(() =>
    loadFromStorage(STORAGE_KEY_PATIENTS, createSeedPatients)
  );
  const [visits, setVisits] = useState<Visit[]>(() =>
    loadFromStorage(STORAGE_KEY_VISITS, createSeedVisits)
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Pharmacy API Live / Mock mode & Health Check state
  const [useMockMode, setUseMockModeState] = useState<boolean>(() => getUseMock());
  const [healthStatus, setHealthStatus] = useState<FarmasiHealthStatus>(() =>
    getUseMock() ? 'mock' : 'checking'
  );
  const [healthMessage, setHealthMessage] = useState<string>(() =>
    getUseMock() ? 'Menggunakan Mode Mock lokal.' : 'Memeriksa koneksi API Farmasi...'
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PATIENTS, JSON.stringify(patients));
    } catch {
      // ignore storage errors
    }
  }, [patients]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VISITS, JSON.stringify(visits));
    } catch {
      // ignore storage errors
    }
  }, [visits]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4600);
    },
    [dismissToast]
  );

  const refreshHealth = useCallback(async () => {
    if (getUseMock()) {
      setHealthStatus('mock');
      setHealthMessage('Berjalan dalam Mode Mock lokal.');
      return;
    }
    setHealthStatus('checking');
    setHealthMessage('Memeriksa koneksi API Farmasi...');
    const result = await checkHealth();
    if (getUseMock()) {
      setHealthStatus('mock');
      setHealthMessage('Berjalan dalam Mode Mock lokal.');
      return;
    }
    if (result.ok) {
      setHealthStatus('connected');
      setHealthMessage(result.message);
    } else {
      setHealthStatus('disconnected');
      setHealthMessage(result.message);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const toggleMockMode = useCallback(
    (nextMock: boolean) => {
      setUseMock(nextMock);
      setUseMockModeState(nextMock);
      if (nextMock) {
        setHealthStatus('mock');
        setHealthMessage('Berjalan dalam Mode Mock lokal.');
        addToast({
          type: 'info',
          title: 'Beralih ke Mode Mock',
          description: 'Data obat dan pengiriman resep menggunakan simulasi lokal.',
        });
      } else {
        addToast({
          type: 'info',
          title: 'Beralih ke API Live',
          description: 'Mengecek koneksi ke server API Farmasi Live...',
        });
        void refreshHealth();
      }
    },
    [addToast, refreshHealth]
  );

  const todayISO = getTodayISO();

  const todayVisits = useMemo(() => {
    return visits.filter((v) => v.tanggal === todayISO);
  }, [visits, todayISO]);

  const nextNoRm = useMemo(() => {
    let maxNum = 0;
    for (const p of patients) {
      const match = p.no_rm.match(/RM-(\d+)/i);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!Number.isNaN(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    }
    return `RM-${String(maxNum + 1).padStart(6, '0')}`;
  }, [patients]);

  const getNextKodeKunjungan = useCallback(() => {
    const compact = getTodayCompact();
    const prefix = `KNJ-${compact}-`;
    let maxSeq = 0;
    for (const v of visits) {
      if (v.kode_kunjungan.startsWith(prefix)) {
        const seqPart = v.kode_kunjungan.slice(prefix.length);
        const parsed = parseInt(seqPart, 10);
        if (!Number.isNaN(parsed) && parsed > maxSeq) {
          maxSeq = parsed;
        }
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  }, [visits]);

  const getNextNoAntrean = useCallback(
    (poli: PoliType) => {
      const prefix = `${POLI_PREFIX[poli]}-`;
      const today = getTodayISO();
      let maxSeq = 0;
      for (const v of visits) {
        if (v.tanggal === today && v.poli === poli && v.no_antrean.startsWith(prefix)) {
          const seqPart = v.no_antrean.slice(prefix.length);
          const parsed = parseInt(seqPart, 10);
          if (!Number.isNaN(parsed) && parsed > maxSeq) {
            maxSeq = parsed;
          }
        }
      }
      return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
    },
    [visits]
  );

  const getPatientById = useCallback(
    (id: string) => patients.find((p) => p.id === id),
    [patients]
  );

  const addPatient = useCallback(
    (input: NewPatientInput): Patient => {
      const newPatient: Patient = {
        id: `pat-${Date.now()}`,
        no_rm: nextNoRm,
        nik: input.nik.trim(),
        nama: input.nama.trim(),
        jenis_kelamin: input.jenis_kelamin,
        tgl_lahir: input.tgl_lahir,
        no_hp: input.no_hp.trim(),
        alamat: input.alamat.trim(),
        created_at: new Date().toISOString(),
      };
      setPatients((prev) => [newPatient, ...prev]);
      addToast({
        type: 'success',
        title: 'Pasien baru terdaftar',
        description: `${newPatient.nama} (${newPatient.no_rm}) berhasil disimpan.`,
      });
      return newPatient;
    },
    [nextNoRm, addToast]
  );

  const updatePatient = useCallback(
    (id: string, input: NewPatientInput) => {
      setPatients((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                nik: input.nik.trim(),
                nama: input.nama.trim(),
                jenis_kelamin: input.jenis_kelamin,
                tgl_lahir: input.tgl_lahir,
                no_hp: input.no_hp.trim(),
                alamat: input.alamat.trim(),
              }
            : p
        )
      );
      addToast({
        type: 'success',
        title: 'Data pasien diperbarui',
        description: `Perubahan data ${input.nama.trim()} telah disimpan.`,
      });
    },
    [addToast]
  );

  const registerVisit = useCallback(
    (pasienId: string, poli: PoliType): Visit => {
      const kode_kunjungan = getNextKodeKunjungan();
      const no_antrean = getNextNoAntrean(poli);
      const newVisit: Visit = {
        id: `vis-${Date.now()}`,
        kode_kunjungan,
        no_antrean,
        pasien_id: pasienId,
        poli,
        tanggal: getTodayISO(),
        waktu_daftar: getCurrentTimeHHMM(),
        status: 'Menunggu',
      };
      setVisits((prev) => [...prev, newVisit]);
      const patient = patients.find((p) => p.id === pasienId);
      addToast({
        type: 'success',
        title: `Kunjungan ${no_antrean} dibuat`,
        description: `${patient?.nama || 'Pasien'} terdaftar di ${poli} (${kode_kunjungan}).`,
      });
      return newVisit;
    },
    [getNextKodeKunjungan, getNextNoAntrean, patients, addToast]
  );

  const updateVisitStatus = useCallback((visitId: string, status: QueueStatus) => {
    setVisits((prev) =>
      prev.map((v) => (v.id === visitId ? { ...v, status } : v))
    );
  }, []);

  const saveExaminationDraft = useCallback(
    (visitId: string, input: SaveExamInput) => {
      setVisits((prev) =>
        prev.map((v) => {
          if (v.id !== visitId) return v;
          const prevExam = v.pemeriksaan;
          const exam: Examination = {
            nama_dokter: input.nama_dokter.trim(),
            keluhan: input.keluhan.trim(),
            diagnosa: input.diagnosa.trim(),
            tindakan: input.tindakan.trim(),
            daftar_obat: input.daftar_obat,
            status_resep:
              prevExam?.status_resep === 'Terkirim' ? 'Terkirim' : 'Belum Dikirim',
            waktu_simpan: new Date().toISOString(),
            waktu_kirim_resep: prevExam?.waktu_kirim_resep,
            id_resep: prevExam?.id_resep,
            no_resep_farmasi: prevExam?.no_resep_farmasi,
            status_farmasi: prevExam?.status_farmasi,
            status_pembayaran: prevExam?.status_pembayaran,
            total_estimasi: prevExam?.total_estimasi,
            updated_at_farmasi: prevExam?.updated_at_farmasi,
            pesan_pengiriman:
              prevExam?.status_resep === 'Terkirim'
                ? prevExam?.pesan_pengiriman
                : 'Draft pemeriksaan tersimpan. Resep belum dikirim ke Farmasi.',
            error_details: undefined,
          };
          return {
            ...v,
            status: v.status === 'Menunggu' ? 'Diperiksa' : v.status,
            pemeriksaan: exam,
          };
        })
      );
      addToast({
        type: 'info',
        title: 'Draft pemeriksaan disimpan',
        description: 'Status resep saat ini: Belum Dikirim.',
      });
    },
    [addToast]
  );

  const saveAndDispatchPrescription = useCallback(
    async (
      visitId: string,
      input: SaveExamInput,
      simulateFailure = false
    ): Promise<{ success: boolean; message: string }> => {
      const targetVisit = visits.find((v) => v.id === visitId);
      if (!targetVisit) {
        return { success: false, message: 'Data kunjungan tidak ditemukan.' };
      }
      const patient = patients.find((p) => p.id === targetVisit.pasien_id);
      if (!patient) {
        return { success: false, message: 'Data pasien tidak ditemukan.' };
      }

      const payload: KirimResepPayload = {
        kode_kunjungan: targetVisit.kode_kunjungan,
        no_rm: patient.no_rm,
        nama_pasien: patient.nama,
        nama_poli: targetVisit.poli,
        nama_dokter: input.nama_dokter.trim(),
        diagnosa: input.diagnosa.trim(),
        daftar_obat: input.daftar_obat.map((item) => ({
          kode_obat: item.kode_obat,
          jumlah: item.jumlah,
          aturan_pakai: item.aturan_pakai.trim(),
        })),
      };

      const nowISO = new Date().toISOString();

      try {
        const res = await kirimResep(payload, { simulateFailure });

        const exam: Examination = {
          nama_dokter: input.nama_dokter.trim(),
          keluhan: input.keluhan.trim(),
          diagnosa: input.diagnosa.trim(),
          tindakan: input.tindakan.trim(),
          daftar_obat: input.daftar_obat,
          status_resep: 'Terkirim',
          waktu_simpan: nowISO,
          waktu_kirim_resep: res.timestamp || nowISO,
          id_resep: res.id_resep || res.no_resep,
          no_resep_farmasi: res.id_resep || res.no_resep,
          status_farmasi: res.status_farmasi || 'Menunggu',
          total_estimasi: res.total_estimasi,
          pesan_pengiriman: res.message,
          error_details: undefined,
        };

        setVisits((prev) =>
          prev.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  status: 'Selesai',
                  pemeriksaan: exam,
                }
              : v
          )
        );

        const idLabel = res.id_resep || res.no_resep;
        addToast({
          type: 'success',
          title: 'Resep terkirim ke Farmasi',
          description: idLabel
            ? `${patient.nama} · ID Resep ${idLabel} (${res.status_farmasi || 'Menunggu'})`
            : res.message,
        });

        return { success: true, message: res.message };
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan saat mengirim resep ke Modul Farmasi.';
        const fieldErrors =
          err instanceof FarmasiApiError ? err.fieldErrors : undefined;

        const failedExam: Examination = {
          nama_dokter: input.nama_dokter.trim(),
          keluhan: input.keluhan.trim(),
          diagnosa: input.diagnosa.trim(),
          tindakan: input.tindakan.trim(),
          daftar_obat: input.daftar_obat,
          status_resep: 'Gagal',
          waktu_simpan: nowISO,
          pesan_pengiriman: errorMessage,
          error_details: fieldErrors,
        };

        setVisits((prev) =>
          prev.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  status: 'Selesai',
                  pemeriksaan: failedExam,
                }
              : v
          )
        );

        addToast({
          type: 'error',
          title:
            err instanceof FarmasiApiError && err.status === 401
              ? 'API Key tidak valid (401)'
              : err instanceof FarmasiApiError && err.status === 422
                ? 'Validasi resep ditolak (422)'
                : 'Pengiriman resep gagal',
          description: errorMessage,
        });

        return { success: false, message: errorMessage };
      }
    },
    [visits, patients, addToast]
  );

  const syncVisitFarmasiStatus = useCallback(
    (visitId: string, statusData: StatusResepResponse) => {
      setVisits((prev) =>
        prev.map((v) => {
          if (v.id !== visitId || !v.pemeriksaan) return v;
          return {
            ...v,
            pemeriksaan: {
              ...v.pemeriksaan,
              id_resep: statusData.id_resep || v.pemeriksaan.id_resep,
              no_resep_farmasi:
                statusData.id_resep || v.pemeriksaan.no_resep_farmasi,
              status_farmasi: statusData.status_farmasi,
              status_pembayaran: statusData.status_pembayaran,
              total_estimasi:
                statusData.total_estimasi ?? v.pemeriksaan.total_estimasi,
              updated_at_farmasi: statusData.updated_at,
            },
          };
        })
      );
    },
    []
  );

  const resetDemoData = useCallback(() => {
    const seedP = createSeedPatients();
    const seedV = createSeedVisits();
    setPatients(seedP);
    setVisits(seedV);
    resetMockObatStock();
    addToast({
      type: 'info',
      title: 'Data contoh dikembalikan',
      description: 'Seluruh data pasien dan antrean contoh hari ini telah di-reset.',
    });
  }, [addToast]);

  const value = useMemo<PuskesmasContextValue>(
    () => ({
      patients,
      visits,
      todayVisits,
      toasts,
      nextNoRm,
      useMockMode,
      healthStatus,
      healthMessage,
      toggleMockMode,
      refreshHealth,
      getNextKodeKunjungan,
      getNextNoAntrean,
      getPatientById,
      addPatient,
      updatePatient,
      registerVisit,
      updateVisitStatus,
      saveExaminationDraft,
      saveAndDispatchPrescription,
      syncVisitFarmasiStatus,
      resetDemoData,
      addToast,
      dismissToast,
    }),
    [
      patients,
      visits,
      todayVisits,
      toasts,
      nextNoRm,
      useMockMode,
      healthStatus,
      healthMessage,
      toggleMockMode,
      refreshHealth,
      getNextKodeKunjungan,
      getNextNoAntrean,
      getPatientById,
      addPatient,
      updatePatient,
      registerVisit,
      updateVisitStatus,
      saveExaminationDraft,
      saveAndDispatchPrescription,
      syncVisitFarmasiStatus,
      resetDemoData,
      addToast,
      dismissToast,
    ]
  );

  return <PuskesmasContext.Provider value={value}>{children}</PuskesmasContext.Provider>;
}

export function usePuskesmas() {
  const ctx = useContext(PuskesmasContext);
  if (!ctx) {
    throw new Error('usePuskesmas harus digunakan di dalam PuskesmasProvider');
  }
  return ctx;
}
