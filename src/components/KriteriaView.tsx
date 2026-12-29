import {
  IMPACT_LABELS,
  PROBABILITY_LABELS,
  RISK_LEVEL_META,
  RISK_LEVEL_ORDER,
  RISK_MATRIX,
  calcRiskLevel,
} from '../lib/riskMatrix';

export function KriteriaView() {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-base font-semibold text-slate-900">
          Referensi Kriteria & Matriks Risiko 5×5 (Non-Perkalian)
        </h2>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-3xl">
          Seluruh perhitungan otomatis di aplikasi ini mengacu persis pada sheet{' '}
          <span className="font-mono">1a. Dampak</span>,{' '}
          <span className="font-mono">1b. Probability</span>,{' '}
          <span className="font-mono">1c. Matriks Risiko</span>, dan{' '}
          <span className="font-mono">1d. Peringkat Risiko</span> dari file Excel Anda.
          Skor risiko dihitung menggunakan matriks <strong>non-perkalian</strong> (bukan sekadar P × D).
        </p>
      </div>

      {/* 1c. Matriks Risiko & 1d. Peringkat Risiko */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            1c. Matriks Analisis Risiko 5 × 5 (Non-Perkalian)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center min-w-[440px]">
              <thead>
                <tr className="text-xs text-slate-600">
                  <th className="p-2 text-right w-32 font-medium">Probabilitas \ Dampak</th>
                  {[1, 2, 3, 4, 5].map((d) => (
                    <th key={d} className="p-2 border border-slate-200 bg-slate-50 font-medium">
                      <div className="font-mono font-semibold text-slate-900">{d}</div>
                      <div className="text-[11px] text-slate-500 font-normal">
                        {IMPACT_LABELS[d].short}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[5, 4, 3, 2, 1].map((p) => (
                  <tr key={p}>
                    <th className="p-2 text-right border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                      <span className="font-mono font-semibold text-slate-900 mr-1.5">{p}</span>
                      {PROBABILITY_LABELS[p].short}
                    </th>
                    {[1, 2, 3, 4, 5].map((d) => {
                      const score = RISK_MATRIX[p - 1][d - 1];
                      const lv = calcRiskLevel(score);
                      const meta = lv ? RISK_LEVEL_META[lv] : null;
                      return (
                        <td
                          key={d}
                          className={`p-3 border border-white font-mono text-sm font-bold tabular-nums ${
                            meta ? `${meta.cellBg} ${meta.cellText}` : ''
                          }`}
                        >
                          {score}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">1d. Peringkat & Prioritas Risiko</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {RISK_LEVEL_ORDER.map((lv) => {
              if (!lv) return null;
              const meta = RISK_LEVEL_META[lv];
              return (
                <div key={lv} className="px-5 py-3.5 flex items-start gap-3">
                  <span
                    className="w-4 h-4 rounded-sm mt-0.5 shrink-0"
                    style={{ backgroundColor: meta.dotColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{lv}</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        Skor {meta.scoreRange}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-700 mt-0.5">{meta.uraian}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{meta.tindakan}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 1a. Dampak & 1b. Probability */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">1a. Skala Skor Dampak</h3>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 w-16">Skala</th>
                <th className="py-2.5 px-3 w-44">Uraian</th>
                <th className="py-2.5 px-4">Penjelasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[5, 4, 3, 2, 1].map((n) => (
                <tr key={n}>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">{n}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{IMPACT_LABELS[n].label}</td>
                  <td className="py-3 px-4 text-slate-600">{IMPACT_LABELS[n].description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">1b. Skala Kemungkinan / Probability</h3>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 w-16">Skala</th>
                <th className="py-2.5 px-3 w-36">Kategori</th>
                <th className="py-2.5 px-4">Frekuensi Kejadian Berulang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[5, 4, 3, 2, 1].map((n) => (
                <tr key={n}>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">{n}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{PROBABILITY_LABELS[n].label}</td>
                  <td className="py-3 px-4 text-slate-600">{PROBABILITY_LABELS[n].berulang}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
