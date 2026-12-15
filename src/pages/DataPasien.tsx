import { useMemo, useState } from 'react';
import { FilePlus2, Pencil, Plus, Search } from 'lucide-react';
import { usePuskesmas } from '../context/PuskesmasContext';
import { JenisKelamin, Patient } from '../types/puskesmas';
import { formatTanggalID, hitungUmur } from '../utils/formatters';

interface DataPasienProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (patient: Patient) => void;
  onRegisterForPatient: (patientId: string) => void;
}

export function DataPasien({
  onOpenAddModal,
  onOpenEditModal,
  onRegisterForPatient,
}: DataPasienProps) {
  const { patients } = usePuskesmas();
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'Semua' | JenisKelamin>('Semua');

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return patients.filter((p) => {
      if (genderFilter !== 'Semua' && p.jenis_kelamin !== genderFilter) return false;
      if (!q) return true;
      return (
        p.no_rm.toLowerCase().includes(q) ||
        p.nik.toLowerCase().includes(q) ||
        p.nama.toLowerCase().includes(q) ||
        p.no_hp.toLowerCase().includes(q) ||
        p.alamat.toLowerCase().includes(q)
      );
    });
  }, [patients, searchQuery, genderFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Data Master Pasien
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            <span className="font-mono font-semibold text-stone-700 tabular-nums">
              {patients.length}
            </span>{' '}
            pasien terdaftar
            <span className="mx-2 text-stone-300" aria-hidden="true">
              ·
            </span>
            Cari berdasarkan No. RM, NIK, nama, nomor HP, atau alamat
          </p>
        </div>
      </div>

      {/* Table Card */}
      <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-stone-200/90 bg-stone-50/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No. RM, NIK, nama pasien, atau no. HP..."
              className="min-h-[38px] w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div
            role="group"
            aria-label="Filter Jenis Kelamin"
            className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-100/80 p-1 self-start sm:self-auto"
          >
            {(['Semua', 'Laki-laki', 'Perempuan'] as const).map((g) => {
              const active = genderFilter === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-teal-800 font-semibold shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {filteredPatients.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="px-5 py-3.5 whitespace-nowrap">No. RM</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">NIK</th>
                  <th className="px-4 py-3.5">Nama Pasien</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Tgl. Lahir &amp; Gender</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">No. HP</th>
                  <th className="px-4 py-3.5">Alamat</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="transition-colors duration-150 hover:bg-[#f6f7f4]/80"
                  >
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md border border-teal-200/70 bg-teal-50/70 px-2 py-0.5 font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {patient.no_rm}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="font-mono text-xs text-stone-600 tabular-nums">
                        {patient.nik}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-stone-900">{patient.nama}</p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <p className="font-mono text-xs text-stone-700 tabular-nums">
                        {formatTanggalID(patient.tgl_lahir)}{' '}
                        <span className="text-stone-500">
                          ({hitungUmur(patient.tgl_lahir)} thn)
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {patient.jenis_kelamin}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap font-mono text-xs text-stone-700 tabular-nums">
                      {patient.no_hp}
                    </td>
                    <td className="max-w-xs px-4 py-4 text-xs text-stone-600">
                      <p className="line-clamp-2">{patient.alamat}</p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenEditModal(patient)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 whitespace-nowrap shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegisterForPatient(patient.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Daftar Poli
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-stone-900">
              Data pasien tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Coba ubah kata kunci pencarian atau daftarkan pasien baru dengan nomor rekam medis otomatis.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              {searchQuery || genderFilter !== 'Semua' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setGenderFilter('Semua');
                  }}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Reset Pencarian
                </button>
              ) : null}
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Pasien Baru
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
