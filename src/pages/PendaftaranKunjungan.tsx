import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Plus,
  Search,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { QueueTicketModal } from '../components/QueueTicketModal';
import { QueueStatusBadge } from '../components/StatusBadge';
import { usePuskesmas } from '../context/PuskesmasContext';
import {
  DEFAULT_DOKTER_BY_POLI,
  POLI_LIST,
  POLI_PREFIX,
  PoliType,
  Visit,
} from '../types/puskesmas';
import {
  formatTanggalID,
  formatTanggalLengkapID,
  getTodayISO,
  hitungUmur,
} from '../utils/formatters';

interface PendaftaranKunjunganProps {
  preselectedPatientId?: string | null;
  onClearPreselectedPatient?: () => void;
  onOpenNewPatientModal: () => void;
  onOpenExam: (visitId: string) => void;
}

const POLI_DESCRIPTIONS: Record<PoliType, string> = {
  'Poli Umum': 'Pemeriksaan kesehatan umum, demam, batuk, dan rujukan.',
  'Poli Gigi': 'Pemeriksaan gigi, penambalan, pencabutan, dan perawatan mulut.',
  'Poli KIA': 'Kesehatan Ibu & Anak, pemeriksaan kehamilan (ANC), dan imunisasi.',
};

export function PendaftaranKunjungan({
  preselectedPatientId,
  onClearPreselectedPatient,
  onOpenNewPatientModal,
  onOpenExam,
}: PendaftaranKunjunganProps) {
  const {
    patients,
    todayVisits,
    getNextKodeKunjungan,
    getNextNoAntrean,
    getPatientById,
    registerVisit,
    updateVisitStatus,
  } = usePuskesmas();

  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    preselectedPatientId || ''
  );
  const [selectedPoli, setSelectedPoli] = useState<PoliType>('Poli Umum');
  const [patientQuery, setPatientQuery] = useState('');
  const [formError, setFormError] = useState('');
  const [createdVisit, setCreatedVisit] = useState<Visit | null>(null);

  useEffect(() => {
    if (preselectedPatientId) {
      setSelectedPatientId(preselectedPatientId);
      setFormError('');
      onClearPreselectedPatient?.();
    }
  }, [preselectedPatientId, onClearPreselectedPatient]);

  const selectedPatient = useMemo(
    () => (selectedPatientId ? getPatientById(selectedPatientId) : undefined),
    [selectedPatientId, getPatientById]
  );

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients.slice(0, 6);
    return patients
      .filter(
        (p) =>
          p.nama.toLowerCase().includes(q) ||
          p.no_rm.toLowerCase().includes(q) ||
          p.nik.toLowerCase().includes(q) ||
          p.no_hp.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [patients, patientQuery]);

  const previewKodeKunjungan = getNextKodeKunjungan();
  const previewNoAntrean = getNextNoAntrean(selectedPoli);

  const poliCounts = useMemo(() => {
    const counts: Record<PoliType, number> = {
      'Poli Umum': 0,
      'Poli Gigi': 0,
      'Poli KIA': 0,
    };
    for (const v of todayVisits) {
      counts[v.poli] += 1;
    }
    return counts;
  }, [todayVisits]);

  const recentVisits = useMemo(() => {
    return [...todayVisits].reverse().slice(0, 5);
  }, [todayVisits]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !selectedPatient) {
      setFormError('Pilih pasien terlebih dahulu sebelum mendaftarkan kunjungan.');
      return;
    }
    setFormError('');
    const visit = registerVisit(selectedPatientId, selectedPoli);
    setCreatedVisit(visit);
    setSelectedPatientId('');
    setPatientQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-stone-900">
          Pendaftaran Kunjungan Poliklinik
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {formatTanggalLengkapID(getTodayISO())}
          <span className="mx-2 text-stone-300" aria-hidden="true">
            ·
          </span>
          Kode kunjungan dan nomor antrean dibuat otomatis sesuai poli tujuan
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-stone-200/90 bg-white p-6 lg:col-span-7"
        >
          {/* Step 1: Select Patient */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                1. Pilih Pasien
              </label>
              <button
                type="button"
                onClick={onOpenNewPatientModal}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Daftar Pasien Baru
              </button>
            </div>

            {selectedPatient ? (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/45 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                    <p className="truncate text-sm font-semibold text-stone-900">
                      {selectedPatient.nama}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    <span className="font-mono font-semibold text-teal-800 tabular-nums">
                      {selectedPatient.no_rm}
                    </span>
                    <span className="mx-1.5 text-stone-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">NIK {selectedPatient.nik}</span>
                    <span className="mx-1.5 text-stone-300" aria-hidden="true">
                      ·
                    </span>
                    {selectedPatient.jenis_kelamin}, {hitungUmur(selectedPatient.tgl_lahir)} thn
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatientId('')}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Ganti Pasien
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={patientQuery}
                    onChange={(e) => setPatientQuery(e.target.value)}
                    placeholder="Ketik nama pasien, No. RM, atau NIK untuk memilih..."
                    className="min-h-[42px] w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>

                <div className="max-h-56 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200">
                  {filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => {
                          setSelectedPatientId(patient.id);
                          setFormError('');
                        }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#f6f7f4]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-stone-900">
                            {patient.nama}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-stone-500">
                            <span className="font-mono font-medium text-teal-800 tabular-nums whitespace-nowrap">
                              {patient.no_rm}
                            </span>
                            <span className="text-stone-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap">{patient.nik}</span>
                            <span className="text-stone-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="whitespace-nowrap">{formatTanggalID(patient.tgl_lahir)}</span>
                          </p>
                        </div>
                        <span className="rounded-md border border-teal-200/80 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800 whitespace-nowrap shrink-0">
                          Pilih
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center text-xs text-stone-500">
                      Pasien tidak ditemukan. Klik{' '}
                      <button
                        type="button"
                        onClick={onOpenNewPatientModal}
                        className="font-semibold text-teal-700 underline"
                      >
                        Daftar Pasien Baru
                      </button>{' '}
                      untuk menambahkan.
                    </div>
                  )}
                </div>
              </div>
            )}

            {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
          </div>

          {/* Step 2: Select Poli */}
          <div className="space-y-3 border-t border-stone-200/90 pt-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              2. Pilih Poliklinik Tujuan
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {POLI_LIST.map((poli) => {
                const isSelected = selectedPoli === poli;
                return (
                  <button
                    key={poli}
                    type="button"
                    onClick={() => setSelectedPoli(poli)}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/50 ring-2 ring-teal-700/15'
                        : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? 'text-teal-950' : 'text-stone-900'
                          }`}
                        >
                          {poli}
                        </span>
                        {isSelected ? (
                          <Check className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
                        ) : (
                          <span className="font-mono text-xs text-stone-400">
                            {POLI_PREFIX[poli]}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                        {POLI_DESCRIPTIONS[poli]}
                      </p>
                    </div>
                    <p className="mt-3 font-mono text-[11px] font-medium text-stone-600 tabular-nums">
                      {DEFAULT_DOKTER_BY_POLI[poli]} · {poliCounts[poli]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end border-t border-stone-200/90 pt-5">
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 active:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              Daftarkan Kunjungan &amp; Generate Antrean
            </button>
          </div>
        </form>

        {/* Right: Auto-generated Ticket Preview & Recent Visits */}
        <div className="space-y-6 lg:col-span-5">
          {/* Live Auto-Generate Preview (Clinical Queue Slip) */}
          <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
            <div className="border-b border-stone-200/80 bg-[#f6f7f4] px-5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Pratinjau Nomor Otomatis
              </p>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-2 gap-4 border-b border-dashed border-stone-200 pb-5">
                <div>
                  <p className="text-xs text-stone-500">Nomor Antrean</p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-teal-800 tabular-nums">
                    {previewNoAntrean}
                  </p>
                  <p className="mt-1 text-xs font-medium text-stone-600">{selectedPoli}</p>
                </div>

                <div>
                  <p className="text-xs text-stone-500">Kode Kunjungan</p>
                  <p className="mt-2 font-mono text-sm font-semibold text-stone-900 tabular-nums break-all">
                    {previewKodeKunjungan}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">Format KNJ-YYYYMMDD-NNN</p>
                </div>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-stone-500">Pasien Terpilih</dt>
                  <dd className="font-semibold text-stone-900 truncate">
                    {selectedPatient ? selectedPatient.nama : 'Belum dipilih'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-stone-500">No. Rekam Medis</dt>
                  <dd className="font-mono text-stone-700 tabular-nums">
                    {selectedPatient ? selectedPatient.no_rm : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-stone-500">Dokter Poli</dt>
                  <dd className="text-stone-700">{DEFAULT_DOKTER_BY_POLI[selectedPoli]}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-stone-500">Status Awal</dt>
                  <dd>
                    <QueueStatusBadge status="Menunggu" />
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Recent Registrations Today */}
          <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
            <div className="flex items-center justify-between border-b border-stone-200/90 bg-stone-50/70 px-5 py-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Pendaftaran Terbaru Hari Ini
              </h3>
              <span className="font-mono text-xs font-medium text-stone-500 tabular-nums">
                {todayVisits.length} total
              </span>
            </div>

            {recentVisits.length > 0 ? (
              <ul className="divide-y divide-stone-100">
                {recentVisits.map((visit) => {
                  const patient = getPatientById(visit.pasien_id);
                  return (
                    <li
                      key={visit.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs transition-colors hover:bg-[#f6f7f4]/80"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-teal-800 tabular-nums">
                            {visit.no_antrean}
                          </span>
                          <span className="truncate font-semibold text-stone-900">
                            {patient?.nama || '-'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-stone-500">
                          {visit.poli}
                          <span className="mx-1.5 text-stone-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums">
                            {visit.kode_kunjungan}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <QueueStatusBadge status={visit.status} />
                        <button
                          type="button"
                          onClick={() => setCreatedVisit(visit)}
                          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900"
                        >
                          Tiket
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-5 py-8 text-center text-xs text-stone-500">
                Belum ada pendaftaran kunjungan hari ini.
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Registration Success / Ticket Modal */}
      {createdVisit && (
        <QueueTicketModal
          visit={createdVisit}
          patient={getPatientById(createdVisit.pasien_id)}
          onClose={() => setCreatedVisit(null)}
          onOpenExam={(visitId) => {
            const target = todayVisits.find((v) => v.id === visitId);
            if (target && target.status === 'Menunggu') {
              updateVisitStatus(target.id, 'Diperiksa');
            }
            onOpenExam(visitId);
          }}
        />
      )}
    </div>
  );
}
