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
import { FARMASI_BASE_URL } from '../services/farmasiApi';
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
    useMockMode,
    healthStatus,
    healthMessage,
    toggleMockMode,
    refreshHealth,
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
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0"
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
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0"
        >
          <ClipboardList className="h-4 w-4 text-slate-500" aria-hidden="true" />
          Lihat Antrean
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => onNavigate('pendaftaran')}
        className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Daftar Kunjungan
      </button>
    );
  };

  const renderHealthBadge = () => {
    if (healthStatus === 'mock') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 whitespace-nowrap shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
          Mode Mock
        </span>
      );
    }
    if (healthStatus === 'checking') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300 whitespace-nowrap shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" aria-hidden="true" />
          Mengecek
        </span>
      );
    }
    if (healthStatus === 'connected') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 whitespace-nowrap shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          Terhubung
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-300 whitespace-nowrap shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
        Terputus
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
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
          <p className="truncate text-xs text-slate-400">
            Modul Pendaftaran &amp; Poli · Kel. 2
          </p>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Menu Utama">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                isActive
                  ? 'bg-slate-800 font-semibold text-white'
                  : 'font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {trailingCount && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'bg-sky-600/20 text-sky-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {trailingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Integration Status & Mode Switch */}
      <div className="border-t border-slate-800 px-3 py-4 space-y-3">
        <div
          className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 space-y-2.5"
          title={`${healthMessage}\nEndpoint: ${FARMASI_BASE_URL}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Integrasi Layanan
            </p>
            {!useMockMode && (
              <button
                type="button"
                onClick={() => void refreshHealth()}
                disabled={healthStatus === 'checking'}
                className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
                aria-label="Cek ulang koneksi API Farmasi Kel. 1"
                title="Cek ulang koneksi API Farmasi Kel. 1"
              >
                <RefreshCw
                  className={`h-3 w-3 ${healthStatus === 'checking' ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-200 truncate">
              API Farmasi Kel. 1
            </span>
            {renderHealthBadge()}
          </div>

          {/* Live API vs Mode Mock Switch */}
          <div
            role="group"
            aria-label="Mode Koneksi API Farmasi Kel. 1"
            className="grid grid-cols-2 gap-1 rounded-md border border-slate-800 bg-slate-900 p-0.5"
          >
            <button
              type="button"
              onClick={() => toggleMockMode(false)}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                !useMockMode
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live API
            </button>
            <button
              type="button"
              onClick={() => toggleMockMode(true)}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                useMockMode
                  ? 'bg-slate-700 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mode Mock
            </button>
          </div>
        </div>

        {/* Date */}
        <div className="px-1 text-xs text-slate-400">
          <p className="font-medium text-slate-300">Layanan Hari Ini</p>
          <p className="mt-0.5 text-slate-400">{formatTanggalLengkapID(getTodayISO())}</p>
        </div>

        {/* Reset Seed Data */}
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-300 transition-colors duration-150 hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Data Contoh
          </button>
        ) : (
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 space-y-2">
            <p className="text-xs text-slate-200">Kembalikan data contoh awal?</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-md bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-md border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Dark Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-slate-800 bg-slate-900">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-800 bg-slate-900">
            <div className="absolute right-3 top-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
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
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
                Modul Pendaftaran &amp; Poli · Kel. 2
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-semibold text-slate-900">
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
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-white p-4 shadow-sm transition-all duration-150 ${
              toast.type === 'error'
                ? 'border-red-200'
                : toast.type === 'success'
                  ? 'border-emerald-200'
                  : 'border-sky-200'
            }`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            )}
            {toast.type === 'info' && (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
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
