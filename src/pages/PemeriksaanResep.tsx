import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import {
  PrescriptionStatusBadge,
  QueueStatusBadge,
} from '../components/StatusBadge';
import { usePuskesmas } from '../context/PuskesmasContext';
import {
  FARMASI_BASE_URL,
  getObat,
  KirimResepPayload,
  ObatItem,
} from '../services/farmasiApi';
import {
  DEFAULT_DOKTER_BY_POLI,
  POLI_LIST,
  PoliType,
  PrescriptionRow,
  PrescriptionStatus,
} from '../types/puskesmas';
import {
  formatRupiah,
  formatWaktuJamMenit,
  hitungUmur,
} from '../utils/formatters';

interface PemeriksaanResepProps {
  selectedVisitId: string | null;
  onSelectVisit: (visitId: string) => void;
  onGoToRegister: () => void;
}

const ATURAN_PAKAI_PRESETS = [
  '3x1 sesudah makan',
  '2x1 sesudah makan',
  '1x1 malam sebelum tidur',
  '1x1 pagi sesudah makan',
  '3x1 sebelum makan',
  '3x1 sesudah makan (habiskan)',
  '3x1 sesudah makan (bila demam/nyeri)',
];

function createEmptyRow(obatList: ObatItem[]): PrescriptionRow {
  const firstAvailable = obatList.find((o) => o.stok > 0);
  return {
    id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kode_obat: firstAvailable?.kode_obat || '',
    nama_obat: firstAvailable?.nama_obat || '',
    satuan: firstAvailable?.satuan || 'Tablet',
    harga: firstAvailable?.harga || 0,
    jumlah: firstAvailable ? Math.min(10, firstAvailable.stok) : 1,
    aturan_pakai: '3x1 sesudah makan',
  };
}

export function PemeriksaanResep({
  selectedVisitId,
  onSelectVisit,
  onGoToRegister,
}: PemeriksaanResepProps) {
  const {
    todayVisits,
    useMockMode,
    toggleMockMode,
    getPatientById,
    updateVisitStatus,
    saveExaminationDraft,
    saveAndDispatchPrescription,
  } = usePuskesmas();

  // Medicine catalog loaded asynchronously via GET ${FARMASI_BASE_URL}/obat
  const [obatList, setObatList] = useState<ObatItem[]>([]);
  const [loadingObat, setLoadingObat] = useState(true);
  const [obatError, setObatError] = useState<string | null>(null);

  // Queue filter in left sidebar
  const [poliFilter, setPoliFilter] = useState<'Semua' | PoliType>('Semua');

  // Examination form state
  const [namaDokter, setNamaDokter] = useState('');
  const [keluhan, setKeluhan] = useState('');
  const [diagnosa, setDiagnosa] = useState('');
  const [tindakan, setTindakan] = useState('');
  const [resepRows, setResepRows] = useState<PrescriptionRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  // Dispatch state & mock failure simulation toggle
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPayloadPreview, setShowPayloadPreview] = useState(false);

  const fetchObatList = useCallback(async () => {
    setLoadingObat(true);
    setObatError(null);
    try {
      const items = await getObat();
      setObatList(items);
    } catch (err) {
      setObatList([]);
      setObatError(
        err instanceof Error ? err.message : 'Gagal mengambil daftar obat dari Farmasi.'
      );
    } finally {
      setLoadingObat(false);
    }
  }, []);

  // Reload medicine catalog whenever mode (Live <-> Mock) changes
  useEffect(() => {
    void fetchObatList();
  }, [fetchObatList, useMockMode]);

  // Sorted queue: Diperiksa first, then Menunggu, then Selesai
  const queueVisits = useMemo(() => {
    const order = { Diperiksa: 0, Menunggu: 1, Selesai: 2 };
    return todayVisits
      .filter((v) => poliFilter === 'Semua' || v.poli === poliFilter)
      .sort((a, b) => {
        if (order[a.status] !== order[b.status]) {
          return order[a.status] - order[b.status];
        }
        return a.kode_kunjungan.localeCompare(b.kode_kunjungan);
      });
  }, [todayVisits, poliFilter]);

  // Ensure a valid visit is selected
  useEffect(() => {
    if (todayVisits.length === 0) return;
    const exists = todayVisits.some((v) => v.id === selectedVisitId);
    if (!exists) {
      const preferred =
        todayVisits.find((v) => v.status === 'Diperiksa') ||
        todayVisits.find((v) => v.status === 'Menunggu') ||
        todayVisits[0];
      if (preferred) {
        onSelectVisit(preferred.id);
      }
    }
  }, [todayVisits, selectedVisitId, onSelectVisit]);

  const activeVisit = useMemo(
    () => todayVisits.find((v) => v.id === selectedVisitId) || null,
    [todayVisits, selectedVisitId]
  );

  const activePatient = useMemo(
    () => (activeVisit ? getPatientById(activeVisit.pasien_id) : undefined),
    [activeVisit, getPatientById]
  );

  // Sync form fields when activeVisit changes
  useEffect(() => {
    if (!activeVisit) return;
    const exam = activeVisit.pemeriksaan;
    if (exam) {
      setNamaDokter(exam.nama_dokter || DEFAULT_DOKTER_BY_POLI[activeVisit.poli]);
      setKeluhan(exam.keluhan);
      setDiagnosa(exam.diagnosa);
      setTindakan(exam.tindakan);
      setResepRows(exam.daftar_obat.map((item) => ({ ...item })));
    } else {
      setNamaDokter(DEFAULT_DOKTER_BY_POLI[activeVisit.poli]);
      setKeluhan('');
      setDiagnosa('');
      setTindakan('');
      setResepRows(obatList.length > 0 ? [createEmptyRow(obatList)] : []);
    }
    setFormError(null);
  }, [activeVisit?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Populate initial medicine row once obatList finishes loading for an unexamined visit
  useEffect(() => {
    if (
      activeVisit &&
      !activeVisit.pemeriksaan &&
      resepRows.length === 0 &&
      obatList.length > 0
    ) {
      setResepRows([createEmptyRow(obatList)]);
    }
  }, [activeVisit, obatList, resepRows.length]);

  const obatByKode = useMemo(() => {
    const map = new Map<string, ObatItem>();
    for (const item of obatList) {
      map.set(item.kode_obat, item);
    }
    return map;
  }, [obatList]);

  const availableObatCount = useMemo(
    () => obatList.filter((o) => o.stok > 0).length,
    [obatList]
  );

  const currentStatusResep: PrescriptionStatus =
    activeVisit?.pemeriksaan?.status_resep || 'Belum Dikirim';

  const handleAddRow = () => {
    setResepRows((prev) => [...prev, createEmptyRow(obatList)]);
  };

  const handleRemoveRow = (rowId: string) => {
    setResepRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleObatChange = (rowId: string, kodeObat: string) => {
    const selected = obatByKode.get(kodeObat);
    if (selected && selected.stok <= 0) return;
    setResepRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              kode_obat: kodeObat,
              nama_obat: selected?.nama_obat || '',
              satuan: selected?.satuan || 'Tablet',
              harga: selected?.harga || 0,
              jumlah:
                selected && row.jumlah > selected.stok
                  ? selected.stok
                  : row.jumlah || 1,
            }
          : row
      )
    );
  };

  const handleJumlahChange = (rowId: string, rawVal: string) => {
    const parsed = parseInt(rawVal, 10);
    setResepRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? { ...row, jumlah: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) }
          : row
      )
    );
  };

  const handleAturanChange = (rowId: string, aturan: string) => {
    setResepRows((prev) =>
      prev.map((row) =>
        row.id === rowId ? { ...row, aturan_pakai: aturan } : row
      )
    );
  };

  const totalEstimasi = useMemo(() => {
    return resepRows.reduce((sum, row) => {
      const liveItem = obatByKode.get(row.kode_obat);
      const unitHarga = liveItem ? liveItem.harga : row.harga;
      return sum + unitHarga * (row.jumlah || 0);
    }, 0);
  }, [resepRows, obatByKode]);

  const livePayload: KirimResepPayload | null = useMemo(() => {
    if (!activeVisit || !activePatient) return null;
    return {
      kode_kunjungan: activeVisit.kode_kunjungan,
      no_rm: activePatient.no_rm,
      nama_pasien: activePatient.nama,
      nama_poli: activeVisit.poli,
      nama_dokter: namaDokter.trim(),
      diagnosa: diagnosa.trim(),
      daftar_obat: resepRows
        .filter((r) => r.kode_obat)
        .map((r) => ({
          kode_obat: r.kode_obat,
          jumlah: r.jumlah,
          aturan_pakai: r.aturan_pakai.trim(),
        })),
    };
  }, [activeVisit, activePatient, namaDokter, diagnosa, resepRows]);

  const validateForm = (requirePrescription: boolean): boolean => {
    if (!namaDokter.trim()) {
      setFormError('Nama dokter pemeriksa wajib diisi.');
      return false;
    }
    if (!keluhan.trim()) {
      setFormError('Keluhan pasien wajib diisi.');
      return false;
    }
    if (!diagnosa.trim()) {
      setFormError('Diagnosa medis wajib diisi.');
      return false;
    }
    if (requirePrescription) {
      if (resepRows.length === 0) {
        setFormError('Tambahkan minimal 1 baris obat sebelum mengirim resep ke Farmasi.');
        return false;
      }
      for (let i = 0; i < resepRows.length; i++) {
        const row = resepRows[i];
        if (!row.kode_obat) {
          setFormError(`Baris resep ke-${i + 1}: pilih obat terlebih dahulu.`);
          return false;
        }
        const stockItem = obatByKode.get(row.kode_obat);
        if (stockItem && stockItem.stok === 0) {
          setFormError(
            `Baris resep ke-${i + 1}: ${stockItem.nama_obat} sedang Stok Habis dan tidak dapat diresepkan.`
          );
          return false;
        }
        if (!row.jumlah || row.jumlah < 1) {
          setFormError(`Baris resep ke-${i + 1}: jumlah obat minimal 1.`);
          return false;
        }
        if (stockItem && row.jumlah > stockItem.stok) {
          setFormError(
            `Baris resep ke-${i + 1}: jumlah ${stockItem.nama_obat} (${row.jumlah}) melebihi stok tersedia (${stockItem.stok} ${stockItem.satuan}).`
          );
          return false;
        }
        if (!row.aturan_pakai.trim()) {
          setFormError(`Baris resep ke-${i + 1}: aturan pakai wajib diisi.`);
          return false;
        }
      }
    }
    setFormError(null);
    return true;
  };

  const handleSaveDraft = () => {
    if (!activeVisit) return;
    if (!validateForm(false)) return;
    saveExaminationDraft(activeVisit.id, {
      nama_dokter: namaDokter,
      keluhan,
      diagnosa,
      tindakan,
      daftar_obat: resepRows,
    });
  };

  const handleSaveAndSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVisit || isSubmitting) return;
    if (!validateForm(true)) return;

    setIsSubmitting(true);
    try {
      const result = await saveAndDispatchPrescription(
        activeVisit.id,
        {
          nama_dokter: namaDokter,
          keluhan,
          diagnosa,
          tindakan,
          daftar_obat: resepRows,
        },
        useMockMode ? simulateFailure : false
      );
      if (result.success) {
        void fetchObatList();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectQueueVisit = (visitId: string) => {
    const visit = todayVisits.find((v) => v.id === visitId);
    if (visit && visit.status === 'Menunggu') {
      updateVisitStatus(visit.id, 'Diperiksa');
    }
    onSelectVisit(visitId);
  };

  if (todayVisits.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center">
        <p className="text-base font-semibold text-slate-900">
          Belum ada pasien dalam antrean hari ini
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Daftarkan kunjungan pasien terlebih dahulu agar dapat dilakukan pemeriksaan dan pembuatan resep.
        </p>
        <button
          type="button"
          onClick={onGoToRegister}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Buka Pendaftaran Kunjungan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Pemeriksaan &amp; Resep Dokter
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Catat hasil pemeriksaan klinis, susun resep dari katalog obat Farmasi, lalu kirim ke layanan Farmasi
          </p>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Poli Queue Selector */}
        <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-4">
          <div className="border-b border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Daftar Antrean Poli
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {queueVisits.length} pasien
              </span>
            </div>

            <div className="flex flex-wrap gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(['Semua', ...POLI_LIST] as const).map((poli) => {
                const active = poliFilter === poli;
                return (
                  <button
                    key={poli}
                    type="button"
                    onClick={() => setPoliFilter(poli)}
                    className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {poli === 'Semua' ? 'Semua' : poli.replace('Poli ', '')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
            {queueVisits.map((visit) => {
              const patient = getPatientById(visit.pasien_id);
              const isActive = activeVisit?.id === visit.id;
              return (
                <button
                  key={visit.id}
                  type="button"
                  onClick={() => handleSelectQueueVisit(visit.id)}
                  className={`flex w-full flex-col gap-2 px-4 py-3.5 text-left transition-colors duration-150 ${
                    isActive
                      ? 'bg-sky-50/70'
                      : 'bg-white hover:bg-slate-50/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isActive ? 'text-sky-700' : 'text-slate-800'
                        }`}
                      >
                        {visit.no_antrean}
                      </span>
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {patient?.nama || '-'}
                      </span>
                    </div>
                    <QueueStatusBadge status={visit.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">
                      {visit.poli}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">{patient?.no_rm}</span>
                    </span>
                    {visit.pemeriksaan && (
                      <PrescriptionStatusBadge status={visit.pemeriksaan.status_resep} />
                    )}
                  </div>
                </button>
              );
            })}

            {queueVisits.length === 0 && (
              <div className="px-4 py-10 text-center text-xs text-slate-500">
                Tidak ada antrean untuk filter poli ini.
              </div>
            )}
          </div>
        </aside>

        {/* Right: Examination & Prescription Form */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
          {activeVisit && activePatient ? (
            <form onSubmit={handleSaveAndSend} noValidate>
              {/* Patient Identity & Status Resep Header */}
              <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-bold text-sky-700 tabular-nums">
                      {activeVisit.no_antrean}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {activePatient.nama}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-mono font-medium tabular-nums">
                      {activePatient.no_rm}
                    </span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {activeVisit.kode_kunjungan}
                    </span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    {activeVisit.poli}
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    {activePatient.jenis_kelamin}, {hitungUmur(activePatient.tgl_lahir)} thn
                  </p>
                </div>

                <div className="flex flex-col items-start gap-1 sm:items-end shrink-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Status Resep
                  </span>
                  <PrescriptionStatusBadge status={currentStatusResep} />
                </div>
              </div>

              <div className="space-y-6 p-6">
                {/* Delivery Status Callout (Terkirim / Gagal) */}
                {currentStatusResep === 'Terkirim' && activeVisit.pemeriksaan && (
                  <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold">
                        Resep telah terkirim ke Modul Farmasi
                        {(activeVisit.pemeriksaan.id_resep ||
                          activeVisit.pemeriksaan.no_resep_farmasi) && (
                          <span className="ml-2 font-mono font-bold tabular-nums">
                            (ID:{' '}
                            {activeVisit.pemeriksaan.id_resep ||
                              activeVisit.pemeriksaan.no_resep_farmasi}
                            )
                          </span>
                        )}
                      </p>
                      <p className="text-emerald-800">
                        {activeVisit.pemeriksaan.status_farmasi && (
                          <>
                            Status Farmasi:{' '}
                            <span className="font-semibold">
                              {activeVisit.pemeriksaan.status_farmasi}
                            </span>
                          </>
                        )}
                        {activeVisit.pemeriksaan.total_estimasi !== undefined && (
                          <>
                            <span className="mx-1.5 text-emerald-400">·</span>
                            Total Estimasi:{' '}
                            <span className="font-mono font-semibold tabular-nums">
                              {formatRupiah(activeVisit.pemeriksaan.total_estimasi)}
                            </span>
                          </>
                        )}
                        {activeVisit.pemeriksaan.waktu_kirim_resep && (
                          <>
                            <span className="mx-1.5 text-emerald-400">·</span>
                            Pukul{' '}
                            <span className="font-mono tabular-nums">
                              {formatWaktuJamMenit(activeVisit.pemeriksaan.waktu_kirim_resep)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {currentStatusResep === 'Gagal' && activeVisit.pemeriksaan && (
                  <div className="rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">Pengiriman Resep ke Farmasi Gagal</p>
                        <p className="text-red-800">
                          {activeVisit.pemeriksaan.pesan_pengiriman ||
                            'Tidak dapat terhubung ke layanan Farmasi. Silakan coba kirim ulang.'}
                        </p>
                        {activeVisit.pemeriksaan.error_details &&
                          activeVisit.pemeriksaan.error_details.length > 0 && (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-red-800">
                              {activeVisit.pemeriksaan.error_details.map((detail, i) => (
                                <li key={i}>{detail}</li>
                              ))}
                            </ul>
                          )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Clinical Examination Fields */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="exam-dokter"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Dokter Pemeriksa <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="exam-dokter"
                        type="text"
                        value={namaDokter}
                        onChange={(e) => setNamaDokter(e.target.value)}
                        placeholder="Nama dokter jaga poli"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="exam-diagnosa"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Diagnosa Medis <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="exam-diagnosa"
                        type="text"
                        value={diagnosa}
                        onChange={(e) => setDiagnosa(e.target.value)}
                        placeholder="Contoh: ISPA Ringan (J06.9)"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="exam-keluhan"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Keluhan Pasien (Anamnesa) <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="exam-keluhan"
                      rows={2}
                      value={keluhan}
                      onChange={(e) => setKeluhan(e.target.value)}
                      placeholder="Tuliskan keluhan utama, durasi gejala, dan riwayat singkat..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="exam-tindakan"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Tindakan / Edukasi Medis
                    </label>
                    <textarea
                      id="exam-tindakan"
                      rows={2}
                      value={tindakan}
                      onChange={(e) => setTindakan(e.target.value)}
                      placeholder="Pemeriksaan fisik, tindakan poli, cek tanda vital, atau edukasi pasien..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                    />
                  </div>
                </div>

                {/* Prescription Builder Section */}
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                        Resep Obat Dokter
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Sumber katalog:{' '}
                        <span className="font-mono text-slate-700">GET /obat</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{useMockMode ? 'Mode Mock' : 'API Live'}</span>
                        {!loadingObat && !obatError && (
                          <>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">
                              {availableObatCount}/{obatList.length} stok tersedia
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void fetchObatList()}
                        disabled={loadingObat}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                        title="Muat ulang stok obat dari Farmasi"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${loadingObat ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        Stok
                      </button>

                      <button
                        type="button"
                        onClick={handleAddRow}
                        disabled={loadingObat || availableObatCount === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Obat
                      </button>
                    </div>
                  </div>

                  {/* Loading / Error States for GET /obat */}
                  {loadingObat ? (
                    <div className="space-y-2 rounded-lg border border-slate-200 p-4">
                      <div className="h-9 animate-pulse rounded-md bg-slate-100" />
                      <div className="h-9 animate-pulse rounded-md bg-slate-100" />
                    </div>
                  ) : obatError ? (
                    <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
                      <p className="text-xs text-red-700">{obatError}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        {!useMockMode && (
                          <button
                            type="button"
                            onClick={() => toggleMockMode(true)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Pakai Mode Mock
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void fetchObatList()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Muat Ulang
                        </button>
                      </div>
                    </div>
                  ) : resepRows.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                      <p className="text-xs font-medium text-slate-600">
                        Belum ada obat ditambahkan pada resep ini.
                      </p>
                      <button
                        type="button"
                        onClick={handleAddRow}
                        disabled={availableObatCount === 0}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Baris Obat
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <div className="divide-y divide-slate-200">
                        {resepRows.map((row, idx) => {
                          const stockObj = obatByKode.get(row.kode_obat);
                          const isOutOfStock = stockObj !== undefined && stockObj.stok === 0;
                          const isOverStock =
                            stockObj !== undefined &&
                            stockObj.stok > 0 &&
                            row.jumlah > stockObj.stok;

                          return (
                            <div key={row.id} className="p-3.5 space-y-2.5 bg-white">
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
                                {/* Pilihan Obat */}
                                <div className="sm:col-span-5">
                                  <label
                                    htmlFor={`obat-select-${row.id}`}
                                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                                  >
                                    Obat #{idx + 1}
                                  </label>
                                  <select
                                    id={`obat-select-${row.id}`}
                                    value={row.kode_obat}
                                    onChange={(e) =>
                                      handleObatChange(row.id, e.target.value)
                                    }
                                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-600/20 ${
                                      isOutOfStock
                                        ? 'border-red-300 bg-red-50/40 text-red-800 focus:border-red-500'
                                        : 'border-slate-200 bg-white text-slate-900 focus:border-sky-600'
                                    }`}
                                  >
                                    <option value="">-- Pilih Obat --</option>
                                    {obatList.map((o) => {
                                      const habis = o.stok === 0;
                                      return (
                                        <option
                                          key={o.kode_obat}
                                          value={o.kode_obat}
                                          disabled={habis}
                                        >
                                          {o.nama_obat} ({o.satuan}) —{' '}
                                          {formatRupiah(o.harga)} —{' '}
                                          {habis ? 'Stok Habis' : `Stok ${o.stok}`}
                                        </option>
                                      );
                                    })}
                                  </select>
                                  {stockObj && (
                                    <p
                                      className={`mt-1 font-mono text-[11px] tabular-nums ${
                                        isOutOfStock || isOverStock
                                          ? 'text-red-600 font-semibold'
                                          : 'text-slate-500'
                                      }`}
                                    >
                                      {isOutOfStock
                                        ? 'Stok Habis — pilih obat lain'
                                        : `Sisa stok: ${stockObj.stok} ${stockObj.satuan} · ${formatRupiah(stockObj.harga)}/${stockObj.satuan}`}
                                    </p>
                                  )}
                                </div>

                                {/* Jumlah */}
                                <div className="sm:col-span-2">
                                  <label
                                    htmlFor={`obat-qty-${row.id}`}
                                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                                  >
                                    Jumlah ({stockObj?.satuan || row.satuan})
                                  </label>
                                  <input
                                    id={`obat-qty-${row.id}`}
                                    type="number"
                                    min={1}
                                    max={stockObj ? Math.max(stockObj.stok, 1) : 999}
                                    value={row.jumlah || ''}
                                    onChange={(e) =>
                                      handleJumlahChange(row.id, e.target.value)
                                    }
                                    className={`mt-1 w-full rounded-lg border px-2.5 py-2 font-mono text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-600/20 ${
                                      isOverStock || isOutOfStock
                                        ? 'border-red-300 bg-red-50/40 text-red-700 focus:border-red-500'
                                        : 'border-slate-200 bg-white text-slate-900 focus:border-sky-600'
                                    }`}
                                  />
                                  {isOverStock && stockObj && (
                                    <p className="mt-1 text-[11px] font-medium text-red-600">
                                      Maks. {stockObj.stok}
                                    </p>
                                  )}
                                </div>

                                {/* Aturan Pakai */}
                                <div className="sm:col-span-4">
                                  <label
                                    htmlFor={`obat-aturan-${row.id}`}
                                    className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                                  >
                                    Aturan Pakai
                                  </label>
                                  <input
                                    id={`obat-aturan-${row.id}`}
                                    type="text"
                                    list="aturan-pakai-presets"
                                    value={row.aturan_pakai}
                                    onChange={(e) =>
                                      handleAturanChange(row.id, e.target.value)
                                    }
                                    placeholder="Contoh: 3x1 sesudah makan"
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                                  />
                                </div>

                                {/* Remove Row */}
                                <div className="flex items-end justify-end sm:col-span-1 sm:pt-5">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveRow(row.id)}
                                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                    aria-label={`Hapus obat baris ${idx + 1}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                        <span className="text-slate-600 tabular-nums">
                          Total {resepRows.length} jenis obat
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          Estimasi: {formatRupiah(totalEstimasi)}
                        </span>
                      </div>
                    </div>
                  )}

                  <datalist id="aturan-pakai-presets">
                    {ATURAN_PAKAI_PRESETS.map((preset) => (
                      <option key={preset} value={preset} />
                    ))}
                  </datalist>
                </div>

                {/* Validation Error */}
                {formError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                    {formError}
                  </div>
                )}

                {/* Simulation Option / Live Target & Payload Contract Inspector */}
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {useMockMode ? (
                      <label className="inline-flex items-center gap-2.5 text-xs text-slate-600 select-none cursor-pointer">
                        <input
                          type="checkbox"
                          checked={simulateFailure}
                          onChange={(e) => setSimulateFailure(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
                        />
                        <span>
                          Simulasikan kirim gagal{' '}
                          <span className="text-slate-400">(khusus Mode Mock)</span>
                        </span>
                      </label>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-500 truncate">
                        POST {FARMASI_BASE_URL}/resep
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowPayloadPreview((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 self-start sm:self-auto whitespace-nowrap shrink-0"
                    >
                      {showPayloadPreview ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      Preview Payload JSON POST /resep
                    </button>
                  </div>

                  {showPayloadPreview && livePayload && (
                    <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-slate-100">
                      {JSON.stringify(livePayload, null, 2)}
                    </pre>
                  )}
                </div>

                {/* Action Footer */}
                <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    Simpan Draft
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || loadingObat}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
                      currentStatusResep === 'Gagal'
                        ? 'bg-red-600 hover:bg-red-700 focus-visible:outline-red-600'
                        : 'bg-sky-600 hover:bg-sky-700 focus-visible:outline-sky-600'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Mengirim ke Farmasi...
                      </>
                    ) : currentStatusResep === 'Gagal' ? (
                      <>
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        Kirim Ulang Resep ke Farmasi
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Simpan &amp; Kirim Resep ke Farmasi
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="px-6 py-16 text-center text-sm text-slate-500">
              Pilih pasien dari daftar antrean di sebelah kiri untuk memulai pemeriksaan.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
