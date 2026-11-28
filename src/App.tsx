import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { WorkbookDataset } from '@/data/schemas';
import { DashboardProvider, useDashboard } from '@/state/dashboardStore';
import { ThemeProvider } from '@/state/themeStore';
import { TooltipProvider } from '@/components/ui/RadixPrimitives';
import { AppShell } from '@/components/layout/AppShell';

const OverviewPage = lazy(() =>
  import('@/pages/OverviewPage').then((m) => ({ default: m.OverviewPage })),
);
const RegionalPage = lazy(() =>
  import('@/pages/RegionalPage').then((m) => ({ default: m.RegionalPage })),
);
const TargetRegionsPage = lazy(() =>
  import('@/pages/TargetRegionsPage').then((m) => ({ default: m.TargetRegionsPage })),
);
const AccountsPage = lazy(() =>
  import('@/pages/AccountsPage').then((m) => ({ default: m.AccountsPage })),
);
const CategoryPage = lazy(() =>
  import('@/pages/CategoryPage').then((m) => ({ default: m.CategoryPage })),
);
const FullhomePage = lazy(() =>
  import('@/pages/FullhomePage').then((m) => ({ default: m.FullhomePage })),
);
const TrendsPage = lazy(() =>
  import('@/pages/TrendsPage').then((m) => ({ default: m.TrendsPage })),
);
const ExplorerPage = lazy(() =>
  import('@/pages/ExplorerPage').then((m) => ({ default: m.ExplorerPage })),
);
const AuditPage = lazy(() =>
  import('@/pages/AuditPage').then((m) => ({ default: m.AuditPage })),
);

class PageErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-[12px] border border-negative/30 bg-surface p-6 text-[13px]">
          <h2 className="font-semibold text-negative">Terjadi kesalahan tampilan modul</h2>
          <p className="mt-1 text-ink-secondary">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-3 rounded-[8px] bg-konsul-solid px-3 py-1.5 text-[12.5px] font-medium text-white"
          >
            Muat ulang modul
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ActivePageView() {
  const { state } = useDashboard();
  const route = state.route;

  const fallback = (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-[12px] bg-surface/80" />
      <div className="h-72 animate-pulse rounded-[12px] bg-surface/80" />
    </div>
  );

  return (
    <PageErrorBoundary>
      <Suspense fallback={fallback}>
        {route === 'overview' && <OverviewPage />}
        {route === 'regional' && <RegionalPage />}
        {route === 'jabar_focus' && <TargetRegionsPage />}
        {route === 'accounts' && <AccountsPage />}
        {route === 'categories' && <CategoryPage />}
        {route === 'fullhome' && <FullhomePage />}
        {route === 'trends' && <TrendsPage />}
        {route === 'explorer' && <ExplorerPage />}
        {route === 'audit' && <AuditPage />}
      </Suspense>
    </PageErrorBoundary>
  );
}

export function App() {
  const [dataset, setDataset] = useState<WorkbookDataset | null>(null);
  const [sourceLabel, setSourceLabel] = useState('REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/workbook-dataset.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} saat memuat dataset`);
        return res.json() as Promise<WorkbookDataset>;
      })
      .then((data) => {
        if (!cancelled) setDataset(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Gagal memuat dataset workbook.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="max-w-md rounded-[12px] border border-negative/30 bg-surface p-6">
          <h1 className="text-[16px] font-semibold text-ink">Gagal Memuat Data</h1>
          <p className="mt-1 text-[13px] text-ink-secondary">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-konsul border-t-transparent" />
          <p className="mt-3 text-[13px] font-medium text-ink-secondary">
            Memuat data 9 sheet konsolidasi (13.158 baris)...
          </p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <DashboardProvider
            dataset={dataset}
            datasetSourceLabel={sourceLabel}
            onReplaceDataset={(next, label) => {
              setDataset(next);
              setSourceLabel(label);
            }}
          >
            <AppShell>
              <ActivePageView />
            </AppShell>
          </DashboardProvider>
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}

export default App;
