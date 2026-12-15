import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { usePuskesmas } from '../context/PuskesmasContext';
import { JenisKelamin, Patient } from '../types/puskesmas';

interface PatientModalProps {
  open: boolean;
  editingPatient?: Patient | null;
  onClose: () => void;
  onSaved?: (patient: Patient) => void;
}

interface FormErrors {
  nik?: string;
  nama?: string;
  tgl_lahir?: string;
  no_hp?: string;
  alamat?: string;
}

export function PatientModal({
  open,
  editingPatient,
  onClose,
  onSaved,
}: PatientModalProps) {
  const { patients, nextNoRm, addPatient, updatePatient } = usePuskesmas();

  const [nik, setNik] = useState('');
  const [nama, setNama] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Laki-laki');
  const [tglLahir, setTglLahir] = useState('');
  const [noHp, setNoHp] = useState('');
  const [alamat, setAlamat] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editingPatient) {
      setNik(editingPatient.nik);
      setNama(editingPatient.nama);
      setJenisKelamin(editingPatient.jenis_kelamin);
      setTglLahir(editingPatient.tgl_lahir);
      setNoHp(editingPatient.no_hp);
      setAlamat(editingPatient.alamat);
    } else {
      setNik('');
      setNama('');
      setJenisKelamin('Laki-laki');
      setTglLahir('');
      setNoHp('');
      setAlamat('');
    }
    setErrors({});
  }, [open, editingPatient]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayNoRm = editingPatient ? editingPatient.no_rm : nextNoRm;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const cleanNik = nik.trim();
    if (!/^\d{16}$/.test(cleanNik)) {
      nextErrors.nik = 'NIK wajib terdiri dari tepat 16 digit angka.';
    } else {
      const duplicate = patients.find(
        (p) => p.nik === cleanNik && p.id !== editingPatient?.id
      );
      if (duplicate) {
        nextErrors.nik = `NIK sudah terdaftar atas nama ${duplicate.nama} (${duplicate.no_rm}).`;
      }
    }

    if (nama.trim().length < 2) {
      nextErrors.nama = 'Nama lengkap pasien wajib diisi.';
    }

    if (!tglLahir) {
      nextErrors.tgl_lahir = 'Tanggal lahir wajib diisi.';
    }

    const cleanHp = noHp.trim();
    if (!/^[0-9+\-\s]{9,16}$/.test(cleanHp)) {
      nextErrors.no_hp = 'Nomor HP tidak valid (minimal 9 digit).';
    }

    if (alamat.trim().length < 5) {
      nextErrors.alamat = 'Alamat lengkap wajib diisi.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      nik,
      nama,
      jenis_kelamin: jenisKelamin,
      tgl_lahir: tglLahir,
      no_hp: noHp,
      alamat,
    };

    if (editingPatient) {
      updatePatient(editingPatient.id, payload);
      onSaved?.({ ...editingPatient, ...payload });
    } else {
      const created = addPatient(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-2xl shadow-stone-950/15">
        <div className="flex items-center justify-between border-b border-stone-200/90 bg-[#f6f7f4] px-6 py-4">
          <div>
            <h2
              id="patient-modal-title"
              className="text-base font-bold tracking-tight text-stone-900"
            >
              {editingPatient ? 'Edit Data Pasien' : 'Tambah Pasien Baru'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Nomor rekam medis dibuat otomatis oleh sistem.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-200/60 hover:text-stone-700"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="patient-no-rm"
                className="block text-xs font-semibold text-stone-700"
              >
                No. Rekam Medis (Otomatis)
              </label>
              <input
                id="patient-no-rm"
                type="text"
                value={displayNoRm}
                readOnly
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm font-semibold text-teal-800 tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="patient-nik"
                className="block text-xs font-semibold text-stone-700"
              >
                NIK (16 Digit) <span className="text-red-600">*</span>
              </label>
              <input
                id="patient-nik"
                type="text"
                inputMode="numeric"
                maxLength={16}
                placeholder="327301xxxxxxxxxx"
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                  errors.nik
                    ? 'border-red-300 bg-red-50/40 focus:border-red-500'
                    : 'border-stone-200 bg-white focus:border-teal-700'
                }`}
              />
              {errors.nik && (
                <p className="mt-1 text-xs text-red-600">{errors.nik}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="patient-nama"
              className="block text-xs font-semibold text-stone-700"
            >
              Nama Lengkap <span className="text-red-600">*</span>
            </label>
            <input
              id="patient-nama"
              type="text"
              placeholder="Masukkan nama sesuai KTP"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                errors.nama
                  ? 'border-red-300 bg-red-50/40 focus:border-red-500'
                  : 'border-stone-200 bg-white focus:border-teal-700'
              }`}
            />
            {errors.nama && (
              <p className="mt-1 text-xs text-red-600">{errors.nama}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="patient-jk"
                className="block text-xs font-semibold text-stone-700"
              >
                Jenis Kelamin <span className="text-red-600">*</span>
              </label>
              <select
                id="patient-jk"
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as JenisKelamin)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="patient-tgl-lahir"
                className="block text-xs font-semibold text-stone-700"
              >
                Tanggal Lahir <span className="text-red-600">*</span>
              </label>
              <input
                id="patient-tgl-lahir"
                type="date"
                value={tglLahir}
                onChange={(e) => setTglLahir(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                  errors.tgl_lahir
                    ? 'border-red-300 bg-red-50/40 focus:border-red-500'
                    : 'border-stone-200 bg-white focus:border-teal-700'
                }`}
              />
              {errors.tgl_lahir && (
                <p className="mt-1 text-xs text-red-600">{errors.tgl_lahir}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="patient-hp"
                className="block text-xs font-semibold text-stone-700"
              >
                No. HP <span className="text-red-600">*</span>
              </label>
              <input
                id="patient-hp"
                type="tel"
                placeholder="0812xxxxxxxx"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                  errors.no_hp
                    ? 'border-red-300 bg-red-50/40 focus:border-red-500'
                    : 'border-stone-200 bg-white focus:border-teal-700'
                }`}
              />
              {errors.no_hp && (
                <p className="mt-1 text-xs text-red-600">{errors.no_hp}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="patient-alamat"
              className="block text-xs font-semibold text-stone-700"
            >
              Alamat Lengkap <span className="text-red-600">*</span>
            </label>
            <textarea
              id="patient-alamat"
              rows={3}
              placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                errors.alamat
                  ? 'border-red-300 bg-red-50/40 focus:border-red-500'
                  : 'border-stone-200 bg-white focus:border-teal-700'
              }`}
            />
            {errors.alamat && (
              <p className="mt-1 text-xs text-red-600">{errors.alamat}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-stone-200/90 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {editingPatient ? 'Simpan Perubahan' : 'Simpan Pasien'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
