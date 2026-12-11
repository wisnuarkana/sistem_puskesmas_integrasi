import { Printer, Stethoscope, X } from 'lucide-react';
import { Patient, Visit } from '../types/puskesmas';
import { formatRupiah, formatTanggalID, hitungUmur } from '../utils/formatters';
import { PrescriptionStatusBadge, QueueStatusBadge } from './StatusBadge';

interface QueueTicketModalProps {
  visit: Visit | null;
  patient?: Patient;
  onClose: () => void;
  onOpenExam?: (visitId: string) => void;
}

export function QueueTicketModal({
  visit,
  patient,
  onClose,
  onOpenExam,
}: QueueTicketModalProps) {
  if (!visit || !patient) return null;

  const exam = visit.pemeriksaan;
  const totalEstimasi =
    exam?.total_estimasi ??
    (exam
      ? exam.daftar_obat.reduce((sum, item) => sum + item.harga * item.jumlah, 0)
      : 0);
  const displayIdResep = exam?.id_resep || exam?.no_resep_farmasi;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="ticket-modal-title" className="text-base font-bold tracking-tight text-slate-900">
            Detail Kunjungan &amp; Tiket Antrean
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup detail kunjungan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5 max-h-[75vh] overflow-y-auto">
          {/* Queue Number Highlight */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                {visit.poli}
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {visit.no_antrean}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                {visit.kode_kunjungan}
              </p>
            </div>
            <div className="flex flex-col items-center gap-2 sm:items-end">
              <QueueStatusBadge status={visit.status} />
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                {formatTanggalID(visit.tanggal)} · {visit.waktu_daftar} WIB
              </p>
            </div>
          </div>

          {/* Patient Metadata */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-slate-200 pb-4 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Nama Pasien
              </p>
              <p className="mt-0.5 font-semibold text-slate-900">{patient.nama}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                No. Rekam Medis
              </p>
              <p className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
                {patient.no_rm}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                NIK
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-700 tabular-nums">
                {patient.nik}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Demografi
              </p>
              <p className="mt-0.5 text-xs text-slate-700">
                {patient.jenis_kelamin} · {hitungUmur(patient.tgl_lahir)} tahun
              </p>
            </div>
          </div>

          {/* Examination & Prescription Summary */}
          {exam ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Ringkasan Pemeriksaan &amp; Resep
                </h3>
                <PrescriptionStatusBadge status={exam.status_resep} />
              </div>

              <div className="space-y-2 text-xs text-slate-700">
                <p>
                  <span className="font-semibold text-slate-900">Dokter:</span>{' '}
                  {exam.nama_dokter}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Keluhan:</span>{' '}
                  {exam.keluhan || '-'}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Diagnosa:</span>{' '}
                  {exam.diagnosa || '-'}
                </p>
                <p>
                  <span className="font-semibold text-slate-900">Tindakan:</span>{' '}
                  {exam.tindakan || '-'}
                </p>
              </div>

              {exam.daftar_obat.length > 0 && (
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Obat</th>
                        <th className="px-3 py-2 text-right font-semibold">Jml</th>
                        <th className="px-3 py-2 font-semibold">Aturan Pakai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {exam.daftar_obat.map((item) => (
                        <tr key={item.id}>
                          <td className="px-3 py-2">
                            <p className="font-medium text-slate-900">{item.nama_obat}</p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {item.kode_obat}
                            </p>
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {item.jumlah} {item.satuan}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{item.aturan_pakai}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-500">Total Estimasi</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(totalEstimasi)}
                    </span>
                  </div>
                </div>
              )}

              {(displayIdResep || exam.status_farmasi || exam.status_pembayaran) && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
                  {displayIdResep && (
                    <p>
                      <span className="text-slate-500">ID Resep:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {displayIdResep}
                      </span>
                    </p>
                  )}
                  {exam.status_farmasi && (
                    <p>
                      <span className="text-slate-500">Status Farmasi:</span>{' '}
                      <span className="font-medium text-slate-900">
                        {exam.status_farmasi}
                      </span>
                      {exam.status_pembayaran && (
                        <>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-slate-500">Pembayaran:</span>{' '}
                          <span className="font-medium text-slate-900">
                            {exam.status_pembayaran}
                          </span>
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}
              {exam.status_resep === 'Gagal' && exam.pesan_pengiriman && (
                <p className="text-xs text-red-700">{exam.pesan_pengiriman}</p>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Pasien belum diperiksa dokter. Gunakan tombol di bawah untuk membuka formulir pemeriksaan.
            </p>
          )}
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Cetak Tiket
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Tutup
            </button>
            {onOpenExam && (
              <button
                type="button"
                onClick={() => {
                  onOpenExam(visit.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-700"
              >
                <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                {visit.status === 'Selesai' ? 'Buka Pemeriksaan' : 'Mulai Periksa'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
