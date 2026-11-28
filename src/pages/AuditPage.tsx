import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Search, Upload } from 'lucide-react';
import { computeDashboardAnalytics, DEFAULT_GLOBAL_FILTER } from '@/data/aggregator';
import { parseWorkbookBuffer } from '@/data/workbookParser';
import { formatCurrencyFull, formatInteger } from '@/lib/formatters';
import { useDashboard } from '@/state/dashboardStore';
import { ContextNotice, SectionHeader } from '@/components/ui/MetricDisplay';
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

export function AuditPage() {
  const { dataset, datasetSourceLabel, onReplaceDataset } = useDashboard();
  const { audit, benchmarks } = dataset;

  const [saldoQuery, setSaldoQuery] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Live parity check against Sheet 01 official summary
  const liveParity = useMemo(() => {
    const baseline = computeDashboardAnalytics(dataset, DEFAULT_GLOBAL_FILTER).summary;
    const checks = [
      {
        label: 'Total Konsul',
        computed: baseline.konsul,
        official: benchmarks.totalKonsul,
        ok: baseline.konsul === benchmarks.totalKonsul,
      },
      {
        label: 'Total Survey',
        computed: baseline.survey,
        official: benchmarks.totalSurvey,
        ok: baseline.survey === benchmarks.totalSurvey,
      },
      {
        label: 'Total Deal',
        computed: baseline.deal,
        official: benchmarks.totalDeal,
        ok: baseline.deal === benchmarks.totalDeal,
      },
      {
        label: 'Omzet Net Deal',
        computed: baseline.omzetNet,
        official: benchmarks.omzetNet,
        ok: Math.abs(baseline.omzetNet - benchmarks.omzetNet) < 1,
        isCurrency: true,
      },
      {
        label: 'Konsumen Unik Konsul',
        computed: baseline.uniqueKonsul,
        official: benchmarks.uniqueKonsul,
        ok: baseline.uniqueKonsul === benchmarks.uniqueKonsul,
      },
    ];
    return checks;
  }, [dataset, benchmarks]);

  const filteredSaldo = useMemo(() => {
    const q = saldoQuery.trim().toLowerCase();
    if (!q) return audit.saldoReconciliation;
    return audit.saldoReconciliation.filter(
      (s) =>
        s.akun.toLowerCase().includes(q) ||
        s.noQuotation.toLowerCase().includes(q) ||
        s.hasil.toLowerCase().includes(q) ||
        s.pasanganDbLeads.toLowerCase().includes(q),
    );
  }, [audit.saldoReconciliation, saldoQuery]);

  const handleWorkbookUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ab = await file.arrayBuffer();
      const parsed = parseWorkbookBuffer(ab);
      onReplaceDataset(parsed, `${file.name} (dimuat langsung)`);
      setUploadStatus({
        tone: 'ok',
        message: `Berhasil memparsing ${file.name}: ${formatInteger(parsed.consolidatedRows.length)} baris konsolidasi & 9 sheet terverifikasi.`,
      });
    } catch (err) {
      setUploadStatus({
        tone: 'error',
        message:
          err instanceof Error
            ? `Gagal membaca workbook: ${err.message}`
            : 'Gagal memvalidasi struktur 9 sheet Excel.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Deduplication Pipeline Strip */}
      <section
        aria-label="Ringkasan Deduplikasi Sumber"
        className="grid grid-cols-1 divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x"
      >
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Baris Sumber Dibaca
          </div>
          <div className="font-display mt-1 text-[22px] font-semibold text-ink tnum">
            {formatInteger(audit.usedTotals.barisDibaca)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-secondary">
            Dari {audit.usedSources.length} sumber aktif
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Baris Lead Valid
          </div>
          <div className="font-display mt-1 text-[22px] font-semibold text-ink tnum">
            {formatInteger(audit.usedTotals.barisLeadValid)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-secondary">Lolos validasi struktur</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-konsul-text">
            Dipakai Unik
          </div>
          <div className="font-display mt-1 text-[22px] font-semibold text-konsul-text tnum">
            {formatInteger(audit.usedTotals.dipakaiUnik)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-secondary">Termasuk 17 deal Rekap Saldo</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-warning-text">
            Duplikat Dilewati
          </div>
          <div className="font-display mt-1 text-[22px] font-semibold text-warning-text tnum">
            {formatInteger(audit.usedTotals.duplikatSkip)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-secondary">Kunci WA + Tgl Konsul</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-deal-text">
            Baris Konsolidasi (S09)
          </div>
          <div className="font-display mt-1 text-[22px] font-semibold text-deal-text tnum">
            {formatInteger(dataset.consolidatedRows.length)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-secondary">13.077 konsul + 81 non-konsul</div>
        </div>
      </section>

      {/* Live Parity Check + Optional SheetJS Reload */}
      <section className="rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-3">
          <div>
            <h2 className="text-[14.5px] font-semibold text-ink">
              Verifikasi Paritas Kalkulasi vs Ringkasan Resmi Workbook
            </h2>
            <p className="text-[12px] text-ink-secondary">
              Sumber aktif: <span className="font-medium text-ink">{datasetSourceLabel}</span>
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleWorkbookUpload}
              className="hidden"
              id="workbook-upload-input"
            />
            <label
              htmlFor="workbook-upload-input"
              className="pressable inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface-muted px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-hover"
            >
              <Upload className="h-3.5 w-3.5 text-konsul" />
              <span>Muat / Verifikasi File .xlsx</span>
            </label>
          </div>
        </div>

        {uploadStatus && (
          <ContextNotice
            tone={uploadStatus.tone === 'ok' ? 'info' : 'warning'}
            className="mt-3"
          >
            {uploadStatus.message}
          </ContextNotice>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {liveParity.map((chk) => (
            <div
              key={chk.label}
              className="flex items-start gap-2 rounded-[9px] border border-border-hairline bg-surface-muted p-3 text-[12px]"
            >
              <CheckCircle2
                className={chk.ok ? 'mt-0.5 h-4 w-4 shrink-0 text-deal' : 'mt-0.5 h-4 w-4 shrink-0 text-negative'}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-ink-secondary">{chk.label}</div>
                <div className="truncate font-semibold text-ink tnum">
                  {chk.isCurrency ? formatCurrencyFull(chk.computed) : formatInteger(chk.computed)}
                </div>
                <div className={chk.ok ? 'text-[10.5px] text-deal-text' : 'text-[10.5px] text-negative-text'}>
                  {chk.ok ? 'Cocok 100% dgn Sheet 01' : 'Selisih terdeteksi'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Detail Tabs */}
      <SegmentedTabs defaultValue="used" className="space-y-4">
        <SegmentedTabsList>
          <SegmentedTabsTrigger value="used">
            Sumber Dipakai ({audit.usedSources.length})
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="excluded">
            Dikecualikan ({audit.excludedSources.length})
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="gaps">
            Celah &amp; Aturan ({audit.gaps.length})
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="swaps">
            Koreksi Tanggal ({audit.dateSwaps.length})
          </SegmentedTabsTrigger>
          <SegmentedTabsTrigger value="saldo">
            Rekonsiliasi Saldo ({audit.saldoReconciliation.length})
          </SegmentedTabsTrigger>
        </SegmentedTabsList>

        <SegmentedTabsContent value="used">
          <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
            <table className="w-full min-w-[840px] border-collapse text-left text-[12px]">
              <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-4 py-2.5">Label Sumber</th>
                  <th className="px-3 py-2.5">Lokasi Arsip (Disanitasi)</th>
                  <th className="px-3 py-2.5 text-right">Dibaca</th>
                  <th className="px-3 py-2.5 text-right">Lead Valid</th>
                  <th className="px-3 py-2.5 text-right">Dipakai Unik</th>
                  <th className="px-3 py-2.5 text-right">Duplikat Dilewati</th>
                  <th className="px-4 py-2.5">Keputusan Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle tnum">
                {audit.usedSources.map((src, idx) => (
                  <tr key={`${src.label}-${idx}`} className="hover:bg-surface-muted">
                    <td className="px-4 py-2.5 font-semibold text-ink">{src.label}</td>
                    <td className="max-w-[260px] px-3 py-2.5 text-[11.5px] text-ink-secondary">
                      {src.sourceDisplay}
                    </td>
                    <td className="px-3 py-2.5 text-right text-ink">{formatInteger(src.barisDibaca)}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{formatInteger(src.barisLeadValid)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-konsul-text">
                      {formatInteger(src.dipakaiUnik)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-warning-text">
                      {formatInteger(src.duplikatSkip)}
                    </td>
                    <td className="max-w-[260px] px-4 py-2.5 text-ink-secondary">{src.keputusan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SegmentedTabsContent>

        <SegmentedTabsContent value="excluded">
          <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
            <table className="w-full min-w-[720px] border-collapse text-left text-[12px]">
              <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-4 py-2.5">Arsip / File</th>
                  <th className="px-3 py-2.5">Sheet</th>
                  <th className="px-4 py-2.5">Alasan Pengecualian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {audit.excludedSources.map((src, idx) => (
                  <tr key={idx} className="hover:bg-surface-muted">
                    <td className="px-4 py-2.5 font-medium text-ink">{src.sourceDisplay}</td>
                    <td className="px-3 py-2.5 text-ink-secondary">{src.sheet}</td>
                    <td className="px-4 py-2.5 text-ink-secondary">{src.alasan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SegmentedTabsContent>

        <SegmentedTabsContent value="gaps">
          <div className="divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface">
            {audit.gaps.map((g, idx) => (
              <div key={idx} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[13px] text-ink">{g.jenis}</span>
                  <span className="rounded-[5px] bg-track px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {g.lokasi}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-ink-secondary">{g.catatan}</p>
              </div>
            ))}
          </div>
        </SegmentedTabsContent>

        <SegmentedTabsContent value="swaps">
          <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
            <table className="w-full min-w-[640px] border-collapse text-left text-[12px] tnum">
              <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-4 py-2.5">File Sumber</th>
                  <th className="px-3 py-2.5 text-right">Baris</th>
                  <th className="px-3 py-2.5">Kolom</th>
                  <th className="px-3 py-2.5">Tanggal Asli</th>
                  <th className="px-4 py-2.5">Tanggal Dipakai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {audit.dateSwaps.map((sw, idx) => (
                  <tr key={idx} className="hover:bg-surface-muted">
                    <td className="px-4 py-2.5 font-medium text-ink">{sw.file}</td>
                    <td className="px-3 py-2.5 text-right text-ink-secondary">{sw.baris}</td>
                    <td className="px-3 py-2.5 text-ink">{sw.kolom}</td>
                    <td className="px-3 py-2.5 text-negative-text line-through">{sw.tanggalAsli}</td>
                    <td className="px-4 py-2.5 font-semibold text-deal-text">{sw.tanggalDipakai}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SegmentedTabsContent>

        <SegmentedTabsContent value="saldo" className="space-y-3">
          <SectionHeader
            title="Log Rekonsiliasi Deal Rekap Saldo vs Database Leads"
            subtitle="Mencegah double-count antara catatan keuangan Rekap Saldo dan DB Leads."
            rightSlot={
              <div className="flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-ink-secondary" />
                <input
                  type="search"
                  value={saldoQuery}
                  onChange={(e) => setSaldoQuery(e.target.value)}
                  placeholder="Cari quotation, akun, hasil..."
                  aria-label="Cari log Rekap Saldo"
                  className="w-52 bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
                />
              </div>
            }
          />
          <div className="max-h-[500px] overflow-auto rounded-[12px] border border-border-hairline bg-surface">
            <table className="w-full min-w-[820px] border-collapse text-left text-[12px] tnum">
              <thead className="sticky top-0 bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-4 py-2.5">Quotation</th>
                  <th className="px-3 py-2.5">Akun</th>
                  <th className="px-3 py-2.5 text-right">Harga Jual Net</th>
                  <th className="px-3 py-2.5">Hasil</th>
                  <th className="px-3 py-2.5">Metode Cocok</th>
                  <th className="px-4 py-2.5">Pasangan DB Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredSaldo.map((s, idx) => (
                  <tr key={`${s.noQuotation}-${idx}`} className="hover:bg-surface-muted">
                    <td className="px-4 py-2 font-mono text-[11.5px] text-ink">
                      {s.noQuotation}
                    </td>
                    <td className="px-3 py-2 font-medium text-ink">{s.akun}</td>
                    <td className="px-3 py-2 text-right font-medium text-ink">
                      {formatCurrencyFull(s.hargaJualNet)}
                    </td>
                    <td className="px-3 py-2 text-ink">{s.hasil}</td>
                    <td className="px-3 py-2 text-ink-secondary">{s.metodeCocok}</td>
                    <td className="px-4 py-2 text-ink-secondary">{s.pasanganDbLeads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SegmentedTabsContent>
      </SegmentedTabs>
    </div>
  );
}
