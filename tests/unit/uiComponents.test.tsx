import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseWorkbookBuffer } from '@/data/workbookParser';
import { DashboardProvider, useDashboard } from '@/state/dashboardStore';
import { ThemeProvider } from '@/state/themeStore';
import { TooltipProvider } from '@/components/ui/RadixPrimitives';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { GlobalFilterBar } from '@/components/layout/GlobalFilterBar';

const XLSX_PATH = path.resolve(process.cwd(), 'REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');
const raw = fs.readFileSync(XLSX_PATH);
const dataset = parseWorkbookBuffer(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
);

function ProbeHarness() {
  const { analytics, dispatch } = useDashboard();
  return (
    <div>
      <GlobalFilterBar />
      <div data-testid="summary-konsul">{analytics.summary.konsul}</div>
      <div data-testid="summary-deal">{analytics.summary.deal}</div>
      <button
        type="button"
        onClick={() => dispatch({ type: 'SET_PROVINSI', provinsi: 'Jawa Barat' })}
      >
        Filter Jabar
      </button>
    </div>
  );
}

describe('DashboardProvider + GlobalFilterBar integration', () => {
  it('updates aggregated metrics dynamically on cascading region filter and resets cleanly', () => {
    render(
      <ThemeProvider>
        <TooltipProvider>
          <DashboardProvider
            dataset={dataset}
            datasetSourceLabel="test.xlsx"
            onReplaceDataset={() => {}}
          >
            <ProbeHarness />
          </DashboardProvider>
        </TooltipProvider>
      </ThemeProvider>,
    );

    expect(screen.getByTestId('summary-konsul')).toHaveTextContent('13077');
    expect(screen.getByTestId('summary-deal')).toHaveTextContent('559');

    fireEvent.click(screen.getByRole('button', { name: 'Filter Jabar' }));
    expect(screen.getByTestId('summary-konsul')).toHaveTextContent('6839');
    expect(screen.getByTestId('summary-deal')).toHaveTextContent('375');

    // Active filter chip + Reset Filter button should appear
    const resetBtn = screen.getByRole('button', { name: /Reset Filter/i });
    fireEvent.click(resetBtn);

    expect(screen.getByTestId('summary-konsul')).toHaveTextContent('13077');
    expect(screen.getByTestId('summary-deal')).toHaveTextContent('559');
  });

  it('toggles dark class on documentElement and persists theme choice in localStorage', () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');

    render(
      <ThemeProvider>
        <ThemeSwitch />
      </ThemeProvider>,
    );

    const toggle = screen.getByRole('switch', { name: 'Aktifkan Mode Gelap' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('putra-bi-theme')).toBe('dark');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('putra-bi-theme')).toBe('light');
  });
});
