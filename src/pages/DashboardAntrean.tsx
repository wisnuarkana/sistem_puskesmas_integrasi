import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  FilePlus2,
  RefreshCw,
  Search,
  Stethoscope,
} from 'lucide-react';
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
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Dashboard Antrean Poliklinik
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            {formatTanggalLengkapID(getTodayISO())}
            <span className="mx-2 text-stone-300" aria-hidden="true">
              ·
            </span>
            Pemantauan antrean aktif dan status pengiriman resep harian
          </p>
        </div>
      </div>

      {/* Asymmetrical Clinical Operations Telemetry Strip */}
      <section
        aria-label="Ringkasan Pasien Hari Ini"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* Anchor Panel: Total Pasien + Distribusi Poli */}
        <div className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Total Pasien
            </p>
            <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium text-stone-600 tabular-nums">
              3 Poli
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <p className="font-mono text-3xl font-bold tracking-tight text-stone-900 tabular-nums">
              {stats.total}
            </p>
            <span className="text-xs text-stone-500">kunjungan hari ini</span>
          </div>

          <div className="mt-4 space-y-2">
            <div
              className="flex h-2 w-full overflow-hidden rounded-full bg-stone-100"
              aria-label="Distribusi beban per poli"
            >
              {stats.total > 0 && (
                <>
                  <div
                    style={{ width: `${stats.pctUmum}%` }}
                    className="h-full bg-teal-700 transition-all duration-200"
                  />
                  <div
                    style={{ width: `${stats.pctGigi}%` }}
                    className="h-full bg-stone-500 transition-all duration-200"
                  />
                  <div
                    style={{ width: `${stats.pctKia}%` }}
                    className="h-full bg-amber-500 transition-all duration-200"
                  />
                </>
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-600 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-teal-700" aria-hidden="true" />
                U:{stats.poliUmum}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-stone-500" aria-hidden="true" />
                G:{stats.poliGigi}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                K:{stats.poliKia}
              </span>
            </div>
          </div>
        </div>

        {/* Unified Status Telemetry Strip */}
        <div className="grid grid-cols-1 divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200/90 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
          {/* Segment 1: Menunggu */}
          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Menunggu
              </p>
              <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                {stats.pctMenunggu}%
              </span>
            </div>

            <div className="mt-3">
              <p className="font-mono text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                {stats.menunggu}
              </p>
              <p className="mt-0.5 text-xs text-stone-500">belum dipanggil</p>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  style={{ width: `${stats.pctMenunggu}%` }}
                  className="h-full rounded-full bg-amber-500 transition-all duration-200"
                />
              </div>
              <p className="text-[11px] text-stone-500">Siap masuk ruang poli</p>
            </div>
          </div>

          {/* Segment 2: Sedang Diperiksa */}
          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Sedang Diperiksa
              </p>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-teal-800 tabular-nums">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stats.diperiksa > 0 ? 'bg-teal-600' : 'bg-stone-300'
                  }`}
                  aria-hidden="true"
                />
                {stats.diperiksa > 0 ? 'Aktif' : 'Siaga'}
              </span>
            </div>

            <div className="mt-3">
              <p className="font-mono text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                {stats.diperiksa}
              </p>
              <p className="mt-0.5 text-xs text-stone-500">di ruang dokter</p>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  style={{ width: `${stats.pctDiperiksa}%` }}
                  className="h-full rounded-full bg-teal-700 transition-all duration-200"
                />
              </div>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {stats.activeExamPolis > 0
                  ? `${stats.activeExamPolis} poli sedang memeriksa`
                  : 'Belum ada pemeriksaan aktif'}
              </p>
            </div>
          </div>

          {/* Segment 3: Selesai */}
          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Selesai
              </p>
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                {stats.pctSelesai}%
              </span>
            </div>

            <div className="mt-3">
              <p className="font-mono text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                {stats.selesai}
              </p>
              <p className="mt-0.5 text-xs text-stone-500">pemeriksaan tuntas</p>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  style={{ width: `${stats.pctSelesai}%` }}
                  className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                />
              </div>
              <p className="text-[11px] text-stone-500">Rasio penyelesaian hari ini</p>
            </div>
          </div>
        </div>
      </section>

      {/* Queue Table Container */}
      <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
        {/* Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-stone-200/90 bg-stone-50/50 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Poli Filter */}
            <div
              role="group"
              aria-label="Filter Poliklinik"
              className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-100/80 p-1"
            >
              {(['Semua', ...POLI_LIST] as const).map((poli) => {
                const active = selectedPoli === poli;
                return (
                  <button
                    key={poli}
                    type="button"
                    onClick={() => setSelectedPoli(poli)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-teal-800 font-semibold shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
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
              className="min-h-[38px] rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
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
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari antrean, kode, nama, RM..."
              className="min-h-[38px] w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>
        </div>

        {/* Clinical High-Precision Queue Table */}
        {filteredVisits.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 pl-4 pr-2 whitespace-nowrap">No. Antrean</th>
                  <th className="px-2 py-3.5 whitespace-nowrap">Kode Kunjungan</th>
                  <th className="px-2 py-3.5">Pasien</th>
                  <th className="px-2 py-3.5 whitespace-nowrap">Poli</th>
                  <th className="px-2 py-3.5 whitespace-nowrap">Jam Daftar</th>
                  <th className="px-2 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-2 py-3.5 whitespace-nowrap">Status Resep</th>
                  <th className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredVisits.map((visit) => {
                  const patient = getPatientById(visit.pasien_id);
                  const resepStatus = visit.pemeriksaan?.status_resep;

                  return (
                    <tr
                      key={visit.id}
                      className="transition-colors duration-150 hover:bg-[#f6f7f4]/80"
                    >
                      <td className="py-3.5 pl-4 pr-2 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-teal-200/70 bg-teal-50/70 px-2 py-0.5 font-mono text-xs font-bold text-teal-800 tabular-nums">
                          {visit.no_antrean}
                        </span>
                      </td>
                      <td className="px-2 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs text-stone-600 tabular-nums">
                          {visit.kode_kunjungan}
                        </span>
                      </td>
                      <td className="px-2 py-3.5">
                        <p className="font-semibold text-stone-900">
                          {patient?.nama || 'Pasien tidak ditemukan'}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-stone-500 tabular-nums">
                          {patient?.no_rm || '-'}
                        </p>
                      </td>
                      <td className="px-2 py-3.5 whitespace-nowrap text-xs font-medium text-stone-700">
                        {visit.poli}
                      </td>
                      <td className="px-2 py-3.5 whitespace-nowrap font-mono text-xs text-stone-600 tabular-nums">
                        {visit.waktu_daftar}
                      </td>
                      <td className="px-2 py-3.5 whitespace-nowrap">
                        <QueueStatusBadge status={visit.status} />
                      </td>
                      <td className="px-2 py-3.5 whitespace-nowrap">
                        {resepStatus ? (
                          <PrescriptionStatusBadge status={resepStatus} />
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-2 pr-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {/* Secondary action: Tiket */}
                          <button
                            type="button"
                            onClick={() => setDetailVisit(visit)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 whitespace-nowrap shrink-0"
                          >
                            <Eye className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                            Tiket
                          </button>

                          {/* Primary action per status */}
                          {visit.status === 'Menunggu' && (
                            <button
                              type="button"
                              onClick={() => handleOpenExam(visit)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                            >
                              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                              Periksa
                            </button>
                          )}

                          {visit.status === 'Diperiksa' && (
                            <button
                              type="button"
                              onClick={() => handleOpenExam(visit)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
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
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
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
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-100 whitespace-nowrap shrink-0"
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
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-stone-900">
              {hasActiveFilters
                ? 'Tidak ada antrean yang sesuai filter'
                : 'Belum ada kunjungan terdaftar hari ini'}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {hasActiveFilters
                ? 'Ubah kata kunci pencarian atau hapus filter poli dan status untuk melihat semua antrean.'
                : 'Mulai dengan mendaftarkan kunjungan pasien ke Poli Umum, Poli Gigi, atau Poli KIA.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToRegister}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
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
    </div>
  );
}
