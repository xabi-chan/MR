import type { RiskItem } from '../types/risk';
import {
  IMPACT_LABELS,
  PROBABILITY_LABELS,
  RISK_LEVEL_META,
  RISK_MATRIX,
  calcRiskLevel,
} from '../lib/riskMatrix';

export type HeatmapStage = 'inherent' | 'residual' | 'treated';

interface RiskHeatmapProps {
  risks: RiskItem[];
  stage: HeatmapStage;
  selectedCell?: { prob: number; dampak: number } | null;
  onSelectCell?: (prob: number, dampak: number) => void;
  showAppetiteLine?: boolean;
  appetiteThreshold?: number;
  compact?: boolean;
  title?: string;
  subtitle?: string;
}

export function getStageCoords(risk: RiskItem, stage: HeatmapStage): { prob: number; dampak: number; score: number } {
  if (stage === 'inherent') {
    return { prob: risk.inhProb, dampak: risk.inhDampak, score: risk.inhScore };
  }
  if (stage === 'residual') {
    return { prob: risk.resProb, dampak: risk.resDampak, score: risk.resScore };
  }
  return { prob: risk.treatProb, dampak: risk.treatDampak, score: risk.treatScore };
}

export function RiskHeatmap({
  risks,
  stage,
  selectedCell,
  onSelectCell,
  showAppetiteLine = false,
  appetiteThreshold = 12,
  compact = false,
  title,
  subtitle,
}: RiskHeatmapProps) {
  const cellCounts = new Map<string, RiskItem[]>();
  let unmapped = 0;

  for (const r of risks) {
    const { prob, dampak } = getStageCoords(r, stage);
    if (prob >= 1 && prob <= 5 && dampak >= 1 && dampak <= 5) {
      const key = `${prob}-${dampak}`;
      const list = cellCounts.get(key) || [];
      list.push(r);
      cellCounts.set(key, list);
    } else {
      unmapped++;
    }
  }

  const probs = [5, 4, 3, 2, 1];
  const impacts = [1, 2, 3, 4, 5];

  return (
    <div className="w-full">
      {(title || subtitle) && (
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <div>
            {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {unmapped > 0 && (
            <span className="text-xs text-slate-500 tabular-nums shrink-0">
              {unmapped} belum dinilai
            </span>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <div className={compact ? 'min-w-[300px]' : 'min-w-[440px]'}>
          <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1.5 items-stretch">
            {/* Rows: Probabilitas 5 down to 1 */}
            {probs.map((prob) => (
              <div key={prob} className="contents">
                <div
                  className={`flex flex-col justify-center items-end pr-2 text-right select-none ${
                    compact ? 'w-[76px]' : 'w-[104px]'
                  }`}
                >
                  <span className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums leading-none">
                    P{prob}
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate max-w-full">
                    {PROBABILITY_LABELS[prob].short}
                  </span>
                </div>

                {impacts.map((dampak) => {
                  const score = RISK_MATRIX[prob - 1][dampak - 1];
                  const level = calcRiskLevel(score);
                  const meta = level ? RISK_LEVEL_META[level] : null;
                  const items = cellCounts.get(`${prob}-${dampak}`) || [];
                  const isSelected =
                    selectedCell?.prob === prob && selectedCell?.dampak === dampak;
                  const isAboveAppetite = showAppetiteLine && score >= appetiteThreshold;

                  return (
                    <button
                      key={`${prob}-${dampak}`}
                      type="button"
                      onClick={() => onSelectCell?.(prob, dampak)}
                      title={`Probabilitas ${prob} (${PROBABILITY_LABELS[prob].short}) · Dampak ${dampak} (${IMPACT_LABELS[dampak].short}) · Skor ${score} (${level}) · ${items.length} risiko`}
                      className={[
                        'relative flex flex-col justify-between rounded-md transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 text-left',
                        compact ? 'h-14 p-1.5' : 'h-20 p-2',
                        meta ? `${meta.cellBg} ${meta.cellHover} ${meta.cellText}` : 'bg-slate-200 text-slate-700',
                        onSelectCell ? 'cursor-pointer' : 'cursor-default',
                        isSelected ? 'ring-2 ring-slate-900 ring-offset-2 z-10' : '',
                        isAboveAppetite ? 'ring-2 ring-inset ring-slate-950/60' : '',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between w-full">
                        <span
                          className={`font-mono font-medium tabular-nums opacity-85 ${
                            compact ? 'text-[10px]' : 'text-[11px]'
                          }`}
                        >
                          {score}
                        </span>
                        {showAppetiteLine && isAboveAppetite && (
                          <span className="text-[9px] font-semibold uppercase tracking-wide opacity-90">
                            Mitigasi
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between w-full">
                        {items.length > 0 ? (
                          <span
                            className={`inline-flex items-center justify-center font-mono font-bold tabular-nums rounded bg-slate-950/25 backdrop-blur-[1px] ${
                              compact ? 'text-xs px-1.5 py-0.5 min-w-[22px]' : 'text-sm px-2 py-0.5 min-w-[28px]'
                            }`}
                          >
                            {items.length}
                          </span>
                        ) : (
                          <span className="text-[11px] opacity-35 tabular-nums">—</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}

            {/* Bottom axis labels: Dampak 1 to 5 */}
            <div className="h-8 flex items-center justify-end pr-2 text-[10px] font-medium text-slate-400">
              P \ D
            </div>
            {impacts.map((dampak) => (
              <div key={dampak} className="pt-1.5 text-center leading-tight">
                <div className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
                  D{dampak}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {IMPACT_LABELS[dampak].short}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {(['Sangat Rendah', 'Rendah', 'Sedang', 'Tinggi', 'Ekstrim'] as const).map((lv) => (
              <span key={lv} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-[2px]"
                  style={{ backgroundColor: RISK_LEVEL_META[lv].dotColor }}
                  aria-hidden="true"
                />
                <span>{lv}</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {RISK_LEVEL_META[lv].scoreRange}
                </span>
              </span>
            ))}
          </div>
          {showAppetiteLine && (
            <span className="text-[11px] text-slate-600">
              Batas Selera Risiko: Skor &ge; {appetiteThreshold} wajib dimitigasi
            </span>
          )}
        </div>
      )}
    </div>
  );
}
