import { PrescriptionStatus, QueueStatus } from '../types/puskesmas';

export function QueueStatusBadge({ status }: { status: QueueStatus }) {
  if (status === 'Menunggu') {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
        Menunggu
      </span>
    );
  }
  if (status === 'Diperiksa') {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50/70 px-2.5 py-1 text-xs font-medium text-sky-900 whitespace-nowrap shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600 shrink-0" aria-hidden="true" />
        Diperiksa
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
      Selesai
    </span>
  );
}

export function PrescriptionStatusBadge({ status }: { status: PrescriptionStatus }) {
  if (status === 'Terkirim') {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-emerald-200/80 bg-emerald-50/50 px-2.5 py-1 text-xs font-medium text-emerald-900 whitespace-nowrap shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
        Terkirim
      </span>
    );
  }
  if (status === 'Gagal') {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50/70 px-2.5 py-1 text-xs font-medium text-red-800 whitespace-nowrap shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" aria-hidden="true" />
        Gagal
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
      Belum Dikirim
    </span>
  );
}
