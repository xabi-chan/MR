import { useMemo, useState } from 'react';
import { X, ClipboardEdit, RefreshCw } from 'lucide-react';
import type { RiskItem } from '../types/risk';
import { RISK_LEVEL_META } from '../lib/riskMatrix';
import { RiskHeatmap, getStageCoords, type HeatmapStage } from './RiskHeatmap';
import type { DrawerSection } from './RiskDetailDrawer';

interface PetaRisikoViewProps {
  scopedRisks: RiskItem[];
  onSelectRisk: (risk: RiskItem, section?: DrawerSection) => void;
}

export function PetaRisikoView({ scopedRisks, onSelectRisk }: PetaRisikoViewProps) {
  const [selected, setSelected] = useState<{
    stage: HeatmapStage;
    prob: number;
    dampak: number;
  } | null>(null);
  const [showAppetite, setShowAppetite] = useState(true);
  const [appetiteThreshold, setAppetiteThreshold] = useState(12);

  const selectedRisks = useMemo(() => {
    if (!selected) return [];
    return scopedRisks.filter((r) => {
      const c = getStageCoords(r, selected.stage);
      return c.prob === selected.prob && c.dampak === selected.dampak;
    });
  }, [scopedRisks, selected]);

  const migrationStats = useMemo(() => {
    const withInhRes = scopedRisks.filter((r) => r.inhScore > 0 && r.resScore > 0);
    const reducedRes = withInhRes.filter((r) => r.resScore < r.inhScore).length;
    const avgInh =
      withInhRes.length > 0
        ? (withInhRes.reduce((acc, r) => acc + r.inhScore, 0) / withInhRes.length).toFixed(1)
        : '—';
    const avgRes =
      withInhRes.length > 0
        ? (withInhRes.reduce((acc, r) => acc + r.resScore, 0) / withInhRes.length).toFixed(1)
        : '—';

    const withTreat = scopedRisks.filter((r) => r.treatScore > 0);
    const avgTreat =
      withTreat.length > 0
        ? (withTreat.reduce((acc, r) => acc + r.treatScore, 0) / withTreat.length).toFixed(1)
        : '—';

    const aboveAppetite = scopedRisks.filter((r) => r.resScore >= appetiteThreshold).length;
    return {
      compared: withInhRes.length,
      reducedRes,
      avgInh,
      avgRes,
      avgTreat,
      aboveAppetite,
    };
  }, [scopedRisks, appetiteThreshold]);

  return (
    <div className="space-y-6">
      {/* Controls & summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Perbandingan Peta Risiko & Selera Risiko
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualisasi penurunan posisi risiko dari Inherent (awal) → Residual (kontrol berjalan) → Treated (setelah RTP).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showAppetite}
              onChange={(e) => setShowAppetite(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span className="font-medium text-slate-700">Tandai Area Selera Risiko</span>
          </label>
          {showAppetite && (
            <label className="inline-flex items-center gap-2">
              <span className="text-slate-500">Batas Wajib Mitigasi:</span>
              <select
                value={appetiteThreshold}
                onChange={(e) => setAppetiteThreshold(Number(e.target.value))}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs font-mono bg-white text-slate-900"
              >
                <option value={12}>&ge; 12 (Sedang+)</option>
                <option value={16}>&ge; 16 (Tinggi+)</option>
                <option value={20}>&ge; 20 (Ekstrim)</option>
              </select>
            </label>
          )}
        </div>
      </section>

      {/* Average shift summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Rata-rata Skor Inherent</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {migrationStats.avgInh}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Rata-rata Skor Residual</div>
          <div className="text-2xl font-mono font-semibold text-amber-700 tabular-nums mt-1">
            {migrationStats.avgRes}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Rata-rata Target Treated</div>
          <div className="text-2xl font-mono font-semibold text-emerald-700 tabular-nums mt-1">
            {migrationStats.avgTreat}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Residual &ge; Batas Selera ({appetiteThreshold})</div>
          <div className="text-2xl font-mono font-semibold text-red-700 tabular-nums mt-1">
            {migrationStats.aboveAppetite}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">risiko</span>
          </div>
        </div>
      </section>

      {/* 3 side-by-side heatmaps */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(
          [
            ['inherent', '1. Inherent Risk', 'Sebelum pengendalian internal'],
            ['residual', '2. Residual Risk', 'Setelah pengendalian existing'],
            ['treated', '3. Treated Risk', 'Target setelah RTP dijalankan'],
          ] as const
        ).map(([stageKey, title, subtitle]) => (
          <div key={stageKey} className="bg-white border border-slate-200 rounded-lg p-4">
            <RiskHeatmap
              risks={scopedRisks}
              stage={stageKey}
              title={title}
              subtitle={subtitle}
              compact
              showAppetiteLine={showAppetite}
              appetiteThreshold={appetiteThreshold}
              selectedCell={selected?.stage === stageKey ? { prob: selected.prob, dampak: selected.dampak } : null}
              onSelectCell={(prob, dampak) => {
                if (selected?.stage === stageKey && selected.prob === prob && selected.dampak === dampak) {
                  setSelected(null);
                } else {
                  setSelected({ stage: stageKey, prob, dampak });
                }
              }}
            />
          </div>
        ))}
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 px-1">
        {(['Sangat Rendah', 'Rendah', 'Sedang', 'Tinggi', 'Ekstrim'] as const).map((lv) => (
          <span key={lv} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-2.5 h-2.5 rounded-[2px]"
              style={{ backgroundColor: RISK_LEVEL_META[lv].dotColor }}
            />
            <span className="font-medium text-slate-700">{lv}</span>
            <span className="font-mono text-slate-400 tabular-nums">{RISK_LEVEL_META[lv].scoreRange}</span>
          </span>
        ))}
      </div>

      {/* Selected cell drilldown */}
      {selected ? (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
            <div className="text-sm font-semibold text-slate-900">
              Daftar Risiko — <span className="capitalize">{selected.stage}</span>{' '}
              <span className="font-mono text-xs text-slate-600">
                (P{selected.prob} × D{selected.dampak} · {selectedRisks.length} risiko)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-200/60"
              aria-label="Hapus pilihan sel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {selectedRisks.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              Tidak ada risiko yang berada pada koordinat ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {selectedRisks.map((r) => (
                <div
                  key={r.id}
                  className="w-full px-5 py-3.5 hover:bg-slate-50 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-mono">
                      {r.code} <span className="font-sans">· {r.unitName} · {r.kategori}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectRisk(r, 'identifikasi')}
                      className="text-left text-sm font-medium text-slate-900 hover:text-[#0f3d6e] hover:underline mt-0.5"
                    >
                      {r.pernyataan}
                    </button>
                    {r.uraianRtp && (
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        RTP: {r.uraianRtp}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                      <div>
                        <span className="text-slate-400">INH</span>{' '}
                        <strong className="text-slate-900">{r.inhScore || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">RES</span>{' '}
                        <strong className="text-slate-900">{r.resScore || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">TRT</span>{' '}
                        <strong className="text-emerald-700">{r.treatScore || '—'}</strong>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectRisk(r, 'evaluasi')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f3d6e] bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 whitespace-nowrap"
                      >
                        <ClipboardEdit className="w-3 h-3" />
                        Evaluasi
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectRisk(r, 'pemantauan')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Update
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="border border-dashed border-slate-300 rounded-lg py-6 px-4 text-center text-xs text-slate-500">
          Klik salah satu kotak pada peta risiko di atas untuk menelusuri daftar risiko pada koordinat tersebut.
        </div>
      )}
    </div>
  );
}
