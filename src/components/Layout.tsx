import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Info,
  LayoutDashboard,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { usePuskesmas } from '../context/PuskesmasContext';
import { PageId } from '../types/puskesmas';
import { formatTanggalLengkapID, getTodayISO } from '../utils/formatters';

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenNewPatient: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard Antrean', icon: LayoutDashboard },
  { id: 'pasien', label: 'Data Pasien', icon: Users },
  { id: 'pendaftaran', label: 'Pendaftaran Kunjungan', icon: FilePlus2 },
  { id: 'pemeriksaan', label: 'Pemeriksaan & Resep', icon: Stethoscope },
];

const PAGE_BREADCRUMB: Record<PageId, string> = {
  dashboard: 'Dashboard Antrean',
  pasien: 'Data Pasien',
  pendaftaran: 'Pendaftaran Kunjungan',
  pemeriksaan: 'Pemeriksaan & Resep Dokter',
};

export function Layout({
  activePage,
  onNavigate,
  onOpenNewPatient,
  children,
}: LayoutProps) {
  const {
    todayVisits,
    toasts,
    dismissToast,
    resetDemoData,
    farmasiStatus,
    farmasiStatusMessage,
    checkFarmasiStatus,
  } = usePuskesmas();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const waitingCount = todayVisits.filter((v) => v.status === 'Menunggu').length;
  const activeExamCount = todayVisits.filter(
    (v) => v.status === 'Menunggu' || v.status === 'Diperiksa'
  ).length;

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const renderPrimaryAction = () => {
    if (activePage === 'pasien') {
      return (
        <button
          type="button"
          onClick={onOpenNewPatient}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 active:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Pasien
        </button>
      );
    }
    if (activePage === 'pendaftaran') {
      return (
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors duration-150 hover:border-stone-300 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
        >
          <ClipboardList className="h-4 w-4 text-stone-500" aria-hidden="true" />
          Lihat Antrean
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => onNavigate('pendaftaran')}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 active:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Daftar Kunjungan
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E2926] text-stone-100">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-white/10 pl-5 pr-12 lg:px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 ring-1 ring-inset ring-teal-400/25">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5V4Z"
              fill="currentColor"
            />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-white">
            Sistem Puskesmas
          </p>
          <p className="truncate text-xs text-teal-200/70">
            Modul Pendaftaran &amp; Poli · Kel. 2
          </p>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Menu Utama">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-teal-200/50">
          Operasional
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const trailingCount =
            item.id === 'dashboard'
              ? waitingCount > 0
                ? String(waitingCount)
                : null
              : item.id === 'pemeriksaan'
                ? activeExamCount > 0
                  ? String(activeExamCount)
                  : null
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
                isActive
                  ? 'bg-white/12 font-semibold text-white'
                  : 'font-medium text-stone-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-teal-400"
                  aria-hidden="true"
                />
              )}
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive ? 'text-teal-300' : 'text-teal-200/60 group-hover:text-teal-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {trailingCount && (
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'bg-teal-400/20 text-teal-200'
                      : 'bg-black/20 text-stone-300'
                  }`}
                >
                  {trailingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Integration Status & Utility */}
      <div className="border-t border-white/10 px-3.5 py-4 space-y-3.5">
        {/* Integration Connection Status Indicator */}
        <div
          className="rounded-xl border border-white/10 bg-black/20 p-3"
          title={farmasiStatusMessage}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-200/55">
              Integrasi Layanan
            </p>
            <button
              type="button"
              onClick={() => void checkFarmasiStatus()}
              disabled={farmasiStatus === 'checking'}
              title="Cek ulang koneksi API Farmasi"
              aria-label="Cek ulang koneksi API Farmasi"
              className="rounded-md p-1 text-teal-200/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  farmasiStatus === 'checking' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white truncate">
              API Farmasi Kel. 1
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                farmasiStatus === 'connected'
                  ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200'
                  : farmasiStatus === 'disconnected'
                    ? 'border-red-400/30 bg-red-400/15 text-red-200'
                    : 'border-teal-400/30 bg-teal-400/15 text-teal-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  farmasiStatus === 'connected'
                    ? 'bg-emerald-400'
                    : farmasiStatus === 'disconnected'
                      ? 'bg-red-400'
                      : 'bg-teal-300'
                }`}
                aria-hidden="true"
              />
              {farmasiStatus === 'connected'
                ? 'Terhubung'
                : farmasiStatus === 'disconnected'
                  ? 'Terputus'
                  : 'Mengecek...'}
            </span>
          </div>
        </div>

        {/* Date */}
        <div className="px-1 text-xs">
          <p className="font-medium text-stone-200">Layanan Hari Ini</p>
          <p className="mt-0.5 text-teal-200/65">{formatTanggalLengkapID(getTodayISO())}</p>
        </div>

        {/* Reset Seed Data */}
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-stone-200 transition-colors duration-150 hover:bg-white/12 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Data Contoh
          </button>
        ) : (
          <div className="rounded-xl border border-white/15 bg-black/25 p-2.5 space-y-2">
            <p className="text-xs text-stone-200">Kembalikan data contoh awal?</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-white/10"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#16201d] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[#091c1a] bg-[#0E2926]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-[#091c1a] bg-[#0E2926] shadow-2xl">
            <div className="absolute right-3 top-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-teal-200/70 hover:bg-white/10 hover:text-white"
                aria-label="Tutup navigasi"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-stone-200/90 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 lg:hidden shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-stone-500 whitespace-nowrap shrink-0">
                Modul Pendaftaran &amp; Poli
              </span>
              <span className="hidden sm:inline text-stone-300" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-semibold text-stone-900">
                {PAGE_BREADCRUMB[activePage]}
              </h1>
            </nav>
          </div>

          <div className="flex items-center shrink-0">{renderPrimaryAction()}</div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="no-print fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg shadow-stone-900/10 transition-all duration-150 ${
              toast.type === 'error'
                ? 'border-red-200'
                : toast.type === 'success'
                  ? 'border-emerald-200'
                  : 'border-teal-200'
            }`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            )}
            {toast.type === 'info' && (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-stone-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-stone-600">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
