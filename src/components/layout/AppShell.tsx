import React, { useState } from 'react';
import {
  Compass,
  Home,
  Layers,
  LayoutDashboard,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  TableProperties,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatCurrencyCompact, formatInteger } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { useDashboard, type NavRoute } from '@/state/dashboardStore';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { GlobalFilterBar } from './GlobalFilterBar';

interface NavItem {
  id: NavRoute;
  label: string;
  shortDesc: string;
  group: 'Utama' | 'Analisis Mendalam' | 'Tata Kelola';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Ringkasan Eksekutif',
    shortDesc: 'Pusat kendali utama',
    group: 'Utama',
    icon: LayoutDashboard,
  },
  {
    id: 'regional',
    label: 'Analisis Wilayah',
    shortDesc: 'Provinsi, Kota & Kecamatan',
    group: 'Analisis Mendalam',
    icon: MapPin,
  },
  {
    id: 'jabar_focus',
    label: 'Fokus 5 Area Jabar',
    shortDesc: 'Sukabumi, Purwakarta, Subang, Indramayu, Cirebon',
    group: 'Analisis Mendalam',
    icon: Compass,
  },
  {
    id: 'accounts',
    label: 'Performa Akun',
    shortDesc: '69 akun ternormalisasi',
    group: 'Analisis Mendalam',
    icon: Users,
  },
  {
    id: 'categories',
    label: 'Kategori Kebutuhan',
    shortDesc: '17 kategori permintaan',
    group: 'Analisis Mendalam',
    icon: Layers,
  },
  {
    id: 'fullhome',
    label: 'Analisis Fullhome',
    shortDesc: 'Peluang & nilai transaksi',
    group: 'Analisis Mendalam',
    icon: Home,
  },
  {
    id: 'trends',
    label: 'Tren Bulanan',
    shortDesc: 'Dinamika Jan–Nov 2026',
    group: 'Analisis Mendalam',
    icon: TrendingUp,
  },
  {
    id: 'explorer',
    label: 'Eksplorasi Data',
    shortDesc: 'Tabel virtual 13.158 baris',
    group: 'Tata Kelola',
    icon: TableProperties,
  },
  {
    id: 'audit',
    label: 'Audit & Integritas',
    shortDesc: 'Sumber, dedup & celah data',
    group: 'Tata Kelola',
    icon: ShieldCheck,
  },
];

const NAV_GROUPS: Array<NavItem['group']> = ['Utama', 'Analisis Mendalam', 'Tata Kelola'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, dispatch, analytics, datasetSourceLabel, filtersActive } = useDashboard();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === state.route) ?? NAV_ITEMS[0]!;
  const collapsed = state.sidebarCollapsed;

  const renderNavLinks = (isMobileDrawer = false) => (
    <nav aria-label="Navigasi utama" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
      {NAV_GROUPS.map((groupName) => {
        const items = NAV_ITEMS.filter((i) => i.group === groupName);
        return (
          <div key={groupName}>
            {(!collapsed || isMobileDrawer) && (
              <div className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
                {groupName}
              </div>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = state.route === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        dispatch({ type: 'SET_ROUTE', route: item.id });
                        if (isMobileDrawer) setMobileNavOpen(false);
                      }}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed && !isMobileDrawer ? item.label : undefined}
                      className={cn(
                        'font-display pressable group flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13px] transition-colors',
                        active
                          ? 'bg-surface font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border-subtle dark:shadow-[0_2px_8px_rgba(0,0,0,0.35)] dark:ring-border-hairline'
                          : 'font-medium text-ink-body hover:bg-surface-hover hover:text-ink',
                        collapsed && !isMobileDrawer && 'justify-center px-0',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-konsul' : 'text-ink-secondary group-hover:text-ink',
                        )}
                      />
                      {(!collapsed || isMobileDrawer) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-konsul-solid focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <div className="flex min-h-screen items-stretch">
        {/* Desktop Sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 68 : 238 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
          className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border-hairline bg-canvas lg:flex"
        >
          <div
            className={cn(
              'flex h-14 items-center border-b border-border-hairline px-3',
              collapsed ? 'justify-center' : 'justify-between',
            )}
          >
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display truncate text-[13.5px] font-semibold tracking-[-0.015em] text-ink">
                  Analitik Bisnis
                </div>
                <div className="truncate text-[11px] text-ink-secondary">
                  Dasbor Jan–Nov 2026
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              aria-expanded={!collapsed}
              className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-surface-hover hover:text-ink"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {renderNavLinks(false)}

          {!collapsed && (
            <div className="border-t border-border-hairline px-3.5 py-3 text-[11px] leading-relaxed text-ink-secondary">
              <div className="font-medium text-ink">Cakupan Laporan</div>
              <div>16 Des 2025 – 15 Nov 2026</div>
              <div className="truncate" title={datasetSourceLabel}>
                Sumber: {datasetSourceLabel}
              </div>
            </div>
          )}
        </motion.aside>

        {/* Mobile / Tablet Slide-over Navigation */}
        <AnimatePresence>
          {mobileNavOpen && (
            <div className="z-layer-modal fixed inset-0 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileNavOpen(false)}
                className="fixed inset-0 bg-black/45"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border-hairline bg-canvas shadow-xl"
              >
                <div className="flex h-14 items-center justify-between border-b border-border-hairline px-4">
                  <div>
                    <div className="font-display text-[14px] font-semibold text-ink">
                      Analitik Bisnis
                    </div>
                    <div className="text-[11px] text-ink-secondary">Dasbor Jan–Nov 2026</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Tutup menu navigasi"
                    className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-surface-hover hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {renderNavLinks(true)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Analytical Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="apple-chrome z-layer-sticky sticky top-0 border-b border-border-hairline px-4 py-3 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1440px] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(true)}
                    aria-label="Buka menu navigasi"
                    className="pressable inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-border-hairline bg-surface text-ink lg:hidden"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-ink sm:text-[20px]">
                        {activeNav.label}
                      </h1>
                      <span className="hidden text-[12px] text-ink-secondary sm:inline">
                        · {activeNav.shortDesc}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Scope Readout + Theme Switch */}
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-secondary tnum">
                  <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-border-hairline bg-surface px-2.5 py-1 font-medium text-ink">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        filtersActive ? 'bg-konsul' : 'bg-deal',
                      )}
                      aria-hidden="true"
                    />
                    <span>
                      {formatInteger(analytics.summary.konsul)} Konsul ·{' '}
                      {formatInteger(analytics.summary.survey)} Survey ·{' '}
                      {formatInteger(analytics.summary.deal)} Deal ·{' '}
                      {formatCurrencyCompact(analytics.summary.omzetNet)}
                    </span>
                  </span>
                  <ThemeSwitch />
                </div>
              </div>

              <GlobalFilterBar />
            </div>
          </header>

          <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1440px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
