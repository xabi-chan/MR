import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { ArrowRight, ClipboardEdit } from 'lucide-react';
import type { NavTab, RiskItem, RiskLevel, ScopeMode, UnitProfile } from '../types/risk';
import { RISK_LEVEL_META, RISK_LEVEL_ORDER } from '../lib/riskMatrix';
import { RiskHeatmap, type HeatmapStage } from './RiskHeatmap';
import type { DrawerSection } from './RiskDetailDrawer';

interface DashboardViewProps {
  units: UnitProfile[];
  scopedRisks: RiskItem[];
  allRisks: RiskItem[];
  scope: ScopeMode;
  onSelectRisk: (risk: RiskItem, section?: DrawerSection) => void;
  onNavigate: (tab: NavTab) => void;
  onJumpToRegister: (opts?: { level?: RiskLevel; stage?: HeatmapStage; prob?: number; dampak?: number }) => void;
}

export function DashboardView({
  units,
  scopedRisks,
  allRisks,
  scope,
  onSelectRisk,
  onNavigate,
  onJumpToRegister,
}: DashboardViewProps) {
  const [stage, setStage] = useState<HeatmapStage>('inherent');

  const stats = useMemo(() => {
    const total = scopedRisks.length;
    const inhEkstrim = scopedRisks.filter((r) => r.inhLevel === 'Ekstrim').length;
    const inhTinggi = scopedRisks.filter((r) => r.inhLevel === 'Tinggi').length;
    const resEkstrim = scopedRisks.filter((r) => r.resLevel === 'Ekstrim').length;
    const resTinggi = scopedRisks.filter((r) => r.resLevel === 'Tinggi').length;
    const rtpDone = scopedRisks.filter((r) => r.statusPemantauan === 'Dilaksanakan').length;
    const rtpPct = total > 0 ? Math.round((rtpDone / total) * 100) : 0;
    const unassessedRes = scopedRisks.filter((r) => !r.resScore).length;
    return { total, inhEkstrim, inhTinggi, resEkstrim, resTinggi, rtpDone, rtpPct, unassessedRes };
  }, [scopedRisks]);

  const levelComparisonData = useMemo(() => {
    return RISK_LEVEL_ORDER.map((level) => ({
      level: level === 'Sangat Rendah' ? 'Sgt Rendah' : level,
      Inherent: scopedRisks.filter((r) => r.inhLevel === level).length,
      Residual: scopedRisks.filter((r) => r.resLevel === level).length,
      Treated: scopedRisks.filter((r) => r.treatLevel === level).length,
    }));
  }, [scopedRisks]);

  const unitBreakdownData = useMemo(() => {
    const activeUnits = scope === 'all' ? units : units.filter((u) => !u.isDuplicateTemplate);
    return activeUnits
      .map((u) => {
        const rs = scopedRisks.filter((r) => r.unitId === u.id);
        return {
          id: u.id,
          unit: u.shortName.length > 14 ? `${u.shortName.slice(0, 13)}…` : u.shortName,
          fullName: u.shortName,
          Ekstrim: rs.filter((r) => r.inhLevel === 'Ekstrim').length,
          Tinggi: rs.filter((r) => r.inhLevel === 'Tinggi').length,
          Sedang: rs.filter((r) => r.inhLevel === 'Sedang').length,
          Rendah: rs.filter((r) => r.inhLevel === 'Rendah' || r.inhLevel === 'Sangat Rendah').length,
          total: rs.length,
        };
      })
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [units, scopedRisks, scope]);

  const categorySummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of scopedRisks) {
      const k = r.kategori || 'Lainnya';
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: scopedRisks.length > 0 ? Math.round((count / scopedRisks.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [scopedRisks]);

  const priorityRisks = useMemo(() => {
    return [...scopedRisks]
      .sort((a, b) => b.resScore - a.resScore || b.inhScore - a.inhScore)
      .slice(0, 8);
  }, [scopedRisks]);

  const activeUnitCount = useMemo(
    () => units.filter((u) => !u.isDuplicateTemplate).length,
    [units]
  );

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Risiko Terdaftar</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-slate-500">
              {scope === 'unique' ? `${activeUnitCount} unit aktif` : scope === 'all' ? `${units.length} unit` : 'unit terpilih'}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Selaras dengan konsolidasi register risiko ISO 31000
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Prioritas Inherent (Ekstrim & Tinggi)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold tracking-tight text-red-700 font-mono tabular-nums">
              {stats.inhEkstrim + stats.inhTinggi}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {stats.inhEkstrim} Ekstrim · {stats.inhTinggi} Tinggi
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Skor matriks non-perkalian &ge; 16 sebelum kontrol
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Residual (Ekstrim & Tinggi)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold tracking-tight text-amber-700 font-mono tabular-nums">
              {stats.resEkstrim + stats.resTinggi}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {stats.resEkstrim} Ekstrim · {stats.resTinggi} Tinggi
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Setelah pengendalian berjalan diterapkan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Realisasi Tindak Pengendalian (RTP)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold tracking-tight text-emerald-700 font-mono tabular-nums">
              {stats.rtpPct}%
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {stats.rtpDone} / {stats.total} risiko
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${stats.rtpPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Heatmap + Level Comparison Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Peta Risiko 5×5 (Non-Perkalian)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik sel berwarna untuk menyaring risiko pada koordinat tersebut.
              </p>
            </div>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start sm:self-auto">
              {(
                [
                  ['inherent', 'Inherent'],
                  ['residual', 'Residual'],
                  ['treated', 'Treated'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStage(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    stage === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <RiskHeatmap
              risks={scopedRisks}
              stage={stage}
              onSelectCell={(prob, dampak) => onJumpToRegister({ stage, prob, dampak })}
            />
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Pergeseran Level Risiko
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan distribusi skor Inherent, Residual, dan Treated.
            </p>
          </div>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelComparisonData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Inherent" fill="#0f3d6e" radius={[3, 3, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Residual" fill="#0284c7" radius={[3, 3, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Treated" fill="#16a34a" radius={[3, 3, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Unit Distribution + Category Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Sebaran Risiko per Bagian & Cabang
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Jumlah risiko inherent berdasarkan tingkat keparahan di setiap unit.
            </p>
          </div>
          <div className="h-[290px]">
            {unitBreakdownData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unitBreakdownData} margin={{ top: 6, right: 8, left: -16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="unit"
                    tick={{ fontSize: 10.5, fill: '#475569' }}
                    angle={-22}
                    textAnchor="end"
                    interval={0}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    formatter={(val, name) => [`${val} risiko`, name]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '14px' }} />
                  <Bar dataKey="Ekstrim" stackId="a" fill="#dc2626" maxBarSize={38} />
                  <Bar dataKey="Tinggi" stackId="a" fill="#f59e0b" maxBarSize={38} />
                  <Bar dataKey="Sedang" stackId="a" fill="#eab308" maxBarSize={38} />
                  <Bar dataKey="Rendah" stackId="a" fill="#16a34a" radius={[3, 3, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Tidak ada data unit untuk cakupan ini.
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Komposisi Kategori</h2>
            <p className="text-xs text-slate-500 mt-0.5">Klasifikasi risiko berdasarkan jenisnya.</p>
          </div>
          <div className="space-y-3.5 flex-1">
            {categorySummary.map((cat) => (
              <div key={cat.name}>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800 truncate pr-2">{cat.name}</span>
                  <span className="font-mono text-slate-500 tabular-nums shrink-0">
                    {cat.count} ({cat.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-slate-800 rounded-sm transition-all duration-300"
                    style={{ width: `${Math.max(cat.pct, 2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top Priority Risks */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Risiko Prioritas Teratas</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Diurutkan berdasarkan nilai risiko residual dan inherent tertinggi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToRegister()}
            className="text-xs font-medium text-slate-900 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            Buka seluruh register
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto table-scroll">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 w-[104px]">Kode</th>
                <th className="py-2.5 px-3 w-[145px]">Unit</th>
                <th className="py-2.5 px-3">Pernyataan Risiko</th>
                <th className="py-2.5 px-3 w-[100px] text-right">Inherent</th>
                <th className="py-2.5 px-3 w-[100px] text-right">Residual</th>
                <th className="py-2.5 px-3 w-[125px]">Status RTP</th>
                <th className="py-2.5 px-4 w-[115px] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {priorityRisks.map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {r.code}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                    {r.unitName}
                  </td>
                  <td className="py-3 px-3 text-slate-900">
                    <button
                      type="button"
                      onClick={() => onSelectRisk(r, 'identifikasi')}
                      className="text-left font-medium hover:text-[#0f3d6e] hover:underline leading-snug line-clamp-2"
                    >
                      {r.pernyataan}
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5 truncate max-w-xl">
                      {r.kategori}
                      {r.penanggungJawab ? ` · PIC: ${r.penanggungJawab}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {r.inhScore || '—'}
                    </div>
                    <div className={`text-[11px] font-medium ${r.inhLevel ? RISK_LEVEL_META[r.inhLevel].textClass : 'text-slate-400'}`}>
                      {r.inhLevel || 'Kosong'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {r.resScore || '—'}
                    </div>
                    <div className={`text-[11px] font-medium ${r.resLevel ? RISK_LEVEL_META[r.resLevel].textClass : 'text-slate-400'}`}>
                      {r.resLevel || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                    {r.statusPemantauan}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectRisk(r, 'evaluasi')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f3d6e] bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 whitespace-nowrap"
                    >
                      <ClipboardEdit className="w-3 h-3" />
                      Evaluasi
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
