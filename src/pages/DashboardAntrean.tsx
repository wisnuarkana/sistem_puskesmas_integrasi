import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Eye,
  FilePlus2,
  RefreshCw,
  Search,
  Stethoscope,
} from 'lucide-react';
import { FarmasiStatusModal } from '../components/FarmasiStatusModal';
import { QueueTicketModal } from '../components/QueueTicketModal';
import {
  PrescriptionStatusBadge,
  QueueStatusBadge,
} from '../components/StatusBadge';
import { usePuskesmas } from '../context/PuskesmasContext';
import {
  POLI_LIST,
  PoliType,
  QueueStatus,
  Visit,
} from '../types/puskesmas';
import { formatTanggalLengkapID, getTodayISO } from '../utils/formatters';

interface DashboardAntreanProps {
  onStartExam: (visitId: string) => void;
  onGoToRegister: () => void;
}

export function DashboardAntrean({
  onStartExam,
  onGoToRegister,
}: DashboardAntreanProps) {
  const { todayVisits, getPatientById, updateVisitStatus } = usePuskesmas();

  const [selectedPoli, setSelectedPoli] = useState<'Semua' | PoliType>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<'Semua' | QueueStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailVisit, setDetailVisit] = useState<Visit | null>(null);
  const [statusModalVisit, setStatusModalVisit] = useState<Visit | null>(null);

  const stats = useMemo(() => {
    const total = todayVisits.length;
    const menunggu = todayVisits.filter((v) => v.status === 'Menunggu').length;
    const diperiksa = todayVisits.filter((v) => v.status === 'Diperiksa').length;
    const selesai = todayVisits.filter((v) => v.status === 'Selesai').length;
    const poliUmum = todayVisits.filter((v) => v.poli === 'Poli Umum').length;
    const poliGigi = todayVisits.filter((v) => v.poli === 'Poli Gigi').length;
    const poliKia = todayVisits.filter((v) => v.poli === 'Poli KIA').length;
    const activeExamPolis = new Set(
      todayVisits.filter((v) => v.status === 'Diperiksa').map((v) => v.poli)
    ).size;

    const pct = (val: number) => (total > 0 ? Math.round((val / total) * 100) : 0);

    return {
      total,
      menunggu,
      diperiksa,
      selesai,
      poliUmum,
      poliGigi,
      poliKia,
      activeExamPolis,
      pctMenunggu: pct(menunggu),
      pctDiperiksa: pct(diperiksa),
      pctSelesai: pct(selesai),
      pctUmum: pct(poliUmum),
      pctGigi: pct(poliGigi),
      pctKia: pct(poliKia),
    };
  }, [todayVisits]);

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return todayVisits.filter((visit) => {
      if (selectedPoli !== 'Semua' && visit.poli !== selectedPoli) return false;
      if (selectedStatus !== 'Semua' && visit.status !== selectedStatus) return false;
      if (!q) return true;
      const patient = getPatientById(visit.pasien_id);
      return (
        visit.no_antrean.toLowerCase().includes(q) ||
        visit.kode_kunjungan.toLowerCase().includes(q) ||
        visit.poli.toLowerCase().includes(q) ||
        (patient?.nama.toLowerCase().includes(q) ?? false) ||
        (patient?.no_rm.toLowerCase().includes(q) ?? false)
      );
    });
  }, [todayVisits, selectedPoli, selectedStatus, searchQuery, getPatientById]);

  const handleOpenExam = (visit: Visit) => {
    if (visit.status === 'Menunggu') {
      updateVisitStatus(visit.id, 'Diperiksa');
    }
    onStartExam(visit.id);
  };

  const resetFilters = () => {
    setSelectedPoli('Semua');
    setSelectedStatus('Semua');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedPoli !== 'Semua' || selectedStatus !== 'Semua' || searchQuery.trim() !== '';

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Dashboard Antrean Poliklinik
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {formatTanggalLengkapID(getTodayISO())}
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            Pemantauan antrean aktif dan status pengiriman resep harian
          </p>
        </div>
      </div>

      {/* 4 Independent Proportional Clinical KPI Cards */}
      <section
        aria-label="Ringkasan Pasien Hari Ini"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {/* Card 1: Total Pasien + Mini Poli Load Progress Bar */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Pasien
            </p>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              3 Poli
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.total}
            </p>
            <span className="text-xs text-slate-500">kunjungan hari ini</span>
          </div>

          <div className="mt-3.5 space-y-1.5">
            <div
              className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
              aria-label="Distribusi beban per poli"
            >
              {stats.total > 0 && (
                <>
                  <div
                    style={{ width: `${stats.pctUmum}%` }}
                    className="h-full bg-sky-600 transition-all duration-200"
                  />
                  <div
                    style={{ width: `${stats.pctGigi}%` }}
                    className="h-full bg-slate-500 transition-all duration-200"
                  />
                  <div
                    style={{ width: `${stats.pctKia}%` }}
                    className="h-full bg-teal-600 transition-all duration-200"
                  />
                </>
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-600" aria-hidden="true" />
                U:{stats.poliUmum}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" aria-hidden="true" />
                G:{stats.poliGigi}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600" aria-hidden="true" />
                K:{stats.poliKia}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Menunggu */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Menunggu
            </p>
            <span className="font-mono text-xs font-medium text-amber-700 tabular-nums">
              {stats.pctMenunggu}%
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.menunggu}
            </p>
            <span className="text-xs text-slate-500">belum dipanggil</span>
          </div>

          <div className="mt-3.5 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${stats.pctMenunggu}%` }}
                className="h-full rounded-full bg-amber-500 transition-all duration-200"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Siap masuk ruang poli
            </p>
          </div>
        </div>

        {/* Card 3: Sedang Diperiksa (with functional live dot indicator) */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sedang Diperiksa
            </p>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-sky-700 tabular-nums">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {stats.diperiksa > 0 && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    stats.diperiksa > 0 ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                />
              </span>
              {stats.diperiksa > 0 ? 'Aktif' : 'Siaga'}
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.diperiksa}
            </p>
            <span className="text-xs text-slate-500">di ruang dokter</span>
          </div>

          <div className="mt-3.5 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${stats.pctDiperiksa}%` }}
                className="h-full rounded-full bg-sky-600 transition-all duration-200"
              />
            </div>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {stats.activeExamPolis > 0
                ? `${stats.activeExamPolis} poli sedang memeriksa`
                : 'Belum ada pemeriksaan aktif'}
            </p>
          </div>
        </div>

        {/* Card 4: Selesai */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Selesai
            </p>
            <span className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
              {stats.pctSelesai}%
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.selesai}
            </p>
            <span className="text-xs text-slate-500">pemeriksaan tuntas</span>
          </div>

          <div className="mt-3.5 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${stats.pctSelesai}%` }}
                className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Rasio penyelesaian hari ini
            </p>
          </div>
        </div>
      </section>

      {/* Queue Table Container */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {/* Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Poli Filter */}
            <div
              role="group"
              aria-label="Filter Poliklinik"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              {(['Semua', ...POLI_LIST] as const).map((poli) => {
                const active = selectedPoli === poli;
                return (
                  <button
                    key={poli}
                    type="button"
                    onClick={() => setSelectedPoli(poli)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {poli === 'Semua' ? 'Semua Poli' : poli}
                  </button>
                );
              })}
            </div>

            {/* Status Filter */}
            <select
              aria-label="Filter Status Antrean"
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as 'Semua' | QueueStatus)
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            >
              <option value="Semua">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Diperiksa">Diperiksa</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari antrean, kode, nama, RM..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>
        </div>

        {/* Clinical High-Precision Queue Table */}
        {filteredVisits.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 whitespace-nowrap">No. Antrean</th>
                  <th className="px-4 py-3 whitespace-nowrap">Kode Kunjungan</th>
                  <th className="px-4 py-3">Pasien</th>
                  <th className="px-4 py-3 whitespace-nowrap">Poli</th>
                  <th className="px-4 py-3 whitespace-nowrap">Jam Daftar</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status Resep</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredVisits.map((visit) => {
                  const patient = getPatientById(visit.pasien_id);
                  const resepStatus = visit.pemeriksaan?.status_resep;

                  return (
                    <tr
                      key={visit.id}
                      className="transition-colors duration-150 hover:bg-slate-50/90"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-sm font-semibold text-sky-700 tabular-nums">
                          {visit.no_antrean}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          {visit.kode_kunjungan}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {patient?.nama || 'Pasien tidak ditemukan'}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                          {patient?.no_rm || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-slate-700">
                        {visit.poli}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                        {visit.waktu_daftar}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <QueueStatusBadge status={visit.status} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {resepStatus ? (
                          <PrescriptionStatusBadge status={resepStatus} />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {/* Secondary action: Tiket */}
                          <button
                            type="button"
                            onClick={() => setDetailVisit(visit)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            Tiket
                          </button>

                          {/* Live Pharmacy Status Check button for sent prescriptions */}
                          {resepStatus === 'Terkirim' && (
                            <button
                              type="button"
                              onClick={() => setStatusModalVisit(visit)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 py-1.5 text-xs font-medium text-sky-800 transition-colors hover:bg-sky-100 whitespace-nowrap shrink-0"
                            >
                              <Activity className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                              Cek Status
                            </button>
                          )}

                          {/* Primary action per status */}
                          {visit.status === 'Menunggu' && (
                            <button
                              type="button"
                              onClick={() => handleOpenExam(visit)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
                            >
                              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                              Periksa
                            </button>
                          )}

                          {visit.status === 'Diperiksa' && (
                            <button
                              type="button"
                              onClick={() => handleOpenExam(visit)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
                            >
                              Lanjutkan
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}

                          {visit.status === 'Selesai' &&
                            resepStatus === 'Gagal' && (
                              <button
                                type="button"
                                onClick={() => handleOpenExam(visit)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
                              >
                                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                Kirim Ulang
                              </button>
                            )}

                          {visit.status === 'Selesai' &&
                            resepStatus !== 'Gagal' && (
                              <button
                                type="button"
                                onClick={() => handleOpenExam(visit)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap shrink-0"
                              >
                                Rekam
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {hasActiveFilters
                ? 'Tidak ada antrean yang sesuai filter'
                : 'Belum ada kunjungan terdaftar hari ini'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? 'Ubah kata kunci pencarian atau hapus filter poli dan status untuk melihat semua antrean.'
                : 'Mulai dengan mendaftarkan kunjungan pasien ke Poli Umum, Poli Gigi, atau Poli KIA.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToRegister}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-700"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Daftarkan Kunjungan Pertama
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Queue Ticket Modal */}
      <QueueTicketModal
        visit={detailVisit}
        patient={detailVisit ? getPatientById(detailVisit.pasien_id) : undefined}
        onClose={() => setDetailVisit(null)}
        onOpenExam={(visitId) => {
          const target = todayVisits.find((v) => v.id === visitId);
          if (target) handleOpenExam(target);
        }}
      />

      {/* Live Pharmacy Status Modal (GET /api/resep/{kode_kunjungan}) */}
      <FarmasiStatusModal
        visit={statusModalVisit}
        patient={
          statusModalVisit ? getPatientById(statusModalVisit.pasien_id) : undefined
        }
        onClose={() => setStatusModalVisit(null)}
      />
    </div>
  );
}
