import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  FileSearch,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { usePuskesmas } from '../context/PuskesmasContext';
import {
  FarmasiApiError,
  getStatusResep,
  StatusResepResponse,
} from '../services/farmasiApi';
import { Patient, Visit } from '../types/puskesmas';
import { formatRupiah } from '../utils/formatters';

interface FarmasiStatusModalProps {
  visit: Visit | null;
  patient?: Patient;
  onClose: () => void;
}

function formatUpdatedAt(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
}

function FarmasiDotTag({ value, type }: { value: string; type: 'farmasi' | 'bayar' }) {
  const normalized = value.toLowerCase();
  const isDone =
    type === 'farmasi'
      ? normalized.includes('selesai') || normalized.includes('diambil')
      : normalized.includes('lunas') && !normalized.includes('belum');
  const isProcess =
    type === 'farmasi' &&
    (normalized.includes('proses') || normalized.includes('racik'));

  if (isDone) {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-emerald-200/80 bg-emerald-50/50 px-2.5 py-1 text-xs font-medium text-emerald-900">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
        {value}
      </span>
    );
  }
  if (isProcess) {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50/70 px-2.5 py-1 text-xs font-medium text-sky-900">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600" aria-hidden="true" />
        {value}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      {value}
    </span>
  );
}

export function FarmasiStatusModal({
  visit,
  patient,
  onClose,
}: FarmasiStatusModalProps) {
  const { syncVisitFarmasiStatus, useMockMode } = usePuskesmas();

  const [loading, setLoading] = useState(false);
  const [statusData, setStatusData] = useState<StatusResepResponse | null>(null);
  const [errorState, setErrorState] = useState<{
    status?: number;
    message: string;
  } | null>(null);

  const fetchStatus = useCallback(async () => {
    if (!visit) return;
    setLoading(true);
    setErrorState(null);
    try {
      const data = await getStatusResep(visit.kode_kunjungan);
      setStatusData(data);
      syncVisitFarmasiStatus(visit.id, data);
    } catch (err) {
      setStatusData(null);
      if (err instanceof FarmasiApiError) {
        setErrorState({ status: err.status, message: err.message });
      } else {
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : 'Gagal memuat status resep dari Farmasi.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [visit, syncVisitFarmasiStatus]);

  useEffect(() => {
    if (!visit) return;
    void fetchStatus();
  }, [visit, fetchStatus]);

  useEffect(() => {
    if (!visit) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [visit, onClose]);

  if (!visit || !patient) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="farmasi-status-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="farmasi-status-modal-title"
              className="text-base font-bold tracking-tight text-slate-900"
            >
              Status Farmasi &amp; Pembayaran
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
              GET /resep/{visit.kode_kunjungan}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal status farmasi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-5">
          {/* Patient & Visit Context */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {patient.nama}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                <span className="font-mono font-medium text-sky-700 tabular-nums">
                  {visit.no_antrean}
                </span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                {visit.poli}
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">{patient.no_rm}</span>
              </p>
            </div>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-slate-600 shrink-0">
              {useMockMode ? 'Mock' : 'Live'}
            </span>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
              <p className="text-xs font-medium text-slate-600">
                Mengambil status terbaru dari layanan Farmasi...
              </p>
            </div>
          ) : errorState ? (
            errorState.status === 404 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-xs text-amber-900 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <FileSearch className="h-4 w-4 text-amber-600 shrink-0" />
                  Data Resep Belum Ditemukan (404)
                </div>
                <p className="leading-relaxed text-amber-800">
                  {errorState.message}
                </p>
                <p className="text-[11px] text-amber-700">
                  Pastikan resep untuk kode kunjungan ini sudah dikirim ke server Live API Farmasi.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-xs text-red-900 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                  Gagal Memeriksa Status
                  {errorState.status ? ` (HTTP ${errorState.status})` : ''}
                </div>
                <p className="leading-relaxed text-red-800">{errorState.message}</p>
              </div>
            )
          ) : statusData ? (
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {statusData.id_resep && (
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                  <dt className="font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                    ID Resep
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {statusData.id_resep}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <dt className="font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                  Status Farmasi
                </dt>
                <dd>
                  <FarmasiDotTag value={statusData.status_farmasi} type="farmasi" />
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <dt className="font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                  Status Pembayaran
                </dt>
                <dd>
                  <FarmasiDotTag value={statusData.status_pembayaran} type="bayar" />
                </dd>
              </div>

              {statusData.total_estimasi !== undefined && (
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                  <dt className="font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                    Total Estimasi
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatRupiah(statusData.total_estimasi)}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <dt className="font-semibold uppercase tracking-wider text-slate-500 text-[11px]">
                  Terakhir Diperbarui
                </dt>
                <dd className="font-mono text-slate-700 tabular-nums">
                  {formatUpdatedAt(statusData.updated_at)}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={() => void fetchStatus()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
