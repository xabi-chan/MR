import { useMemo, useState } from 'react';
import { Search, Plus, RefreshCw, Check } from 'lucide-react';
import type { MonitoringStatus, RiskItem } from '../types/risk';
import { MONITORING_STATUS_OPTIONS, getStatusColorClass } from '../lib/riskMatrix';
import type { DrawerSection } from './RiskDetailDrawer';

interface PemantauanViewProps {
  scopedRisks: RiskItem[];
  onQuickUpdateRisk: (riskId: string, patch: Partial<RiskItem>) => void;
  onSelectRisk: (risk: RiskItem, section?: DrawerSection) => void;
  onAddRisk: () => void;
}

export function PemantauanView({
  scopedRisks,
  onQuickUpdateRisk,
  onSelectRisk,
  onAddRisk,
}: PemantauanViewProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const summary = useMemo(() => {
    const counts: Record<MonitoringStatus, number> = {
      Dilaksanakan: 0,
      Sebagian: 0,
      'Tidak Dilaksanakan': 0,
      'Belum Dilaporkan': 0,
    };
    let totalKejadian = 0;
    for (const r of scopedRisks) {
      counts[r.statusPemantauan] = (counts[r.statusPemantauan] || 0) + 1;
      totalKejadian +=
        (r.kejadianTw1 || 0) +
        (r.kejadianTw2 || 0) +
        (r.kejadianTw3 || 0) +
        (r.kejadianTw4 || 0);
    }
    return { counts, totalKejadian };
  }, [scopedRisks]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedRisks.filter((r) => {
      if (statusFilter !== 'all' && r.statusPemantauan !== statusFilter) return false;
      if (q) {
        const hay = `${r.code} ${r.unitName} ${r.pernyataan} ${r.uraianRtp} ${r.realisasiRtp} ${r.penanggungJawab}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRisks, statusFilter, query]);

  return (
    <div className="space-y-6">
      {/* Status KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Dilaksanakan</div>
          <div className="text-2xl font-mono font-semibold text-emerald-700 tabular-nums mt-1">
            {summary.counts.Dilaksanakan}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Dilaksanakan Sebagian</div>
          <div className="text-2xl font-mono font-semibold text-amber-700 tabular-nums mt-1">
            {summary.counts.Sebagian}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Tidak Dilaksanakan</div>
          <div className="text-2xl font-mono font-semibold text-red-700 tabular-nums mt-1">
            {summary.counts['Tidak Dilaksanakan']}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Belum Dilaporkan</div>
          <div className="text-2xl font-mono font-semibold text-slate-600 tabular-nums mt-1">
            {summary.counts['Belum Dilaporkan']}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500">Total Kejadian TW I–IV</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {summary.totalKejadian}
          </div>
        </div>
      </section>

      {/* Filter toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari risiko, realisasi RTP, atau penanggung jawab..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:border-slate-900 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(['all', ...MONITORING_STATUS_OPTIONS] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'Semua' : st === 'Tidak Dilaksanakan' ? 'Tidak Jalan' : st === 'Belum Dilaporkan' ? 'Belum Lapor' : st}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onAddRisk}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0f3d6e] rounded-lg hover:bg-[#0c3159] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Risiko
          </button>
        </div>
      </section>

      {/* Inline Monitoring Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto table-scroll">
          <table className="w-full text-left border-collapse min-w-[1080px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4 w-[100px]">Kode</th>
                <th className="py-2.5 px-3 w-[130px]">Unit</th>
                <th className="py-2.5 px-3 min-w-[230px]">Risiko & Rencana RTP</th>
                <th className="py-2.5 px-3 w-[165px]">Status Realisasi</th>
                <th className="py-2.5 px-3 w-[135px]">Waktu Realisasi</th>
                <th className="py-2.5 px-2 w-[60px] text-center">TW I</th>
                <th className="py-2.5 px-2 w-[60px] text-center">TW II</th>
                <th className="py-2.5 px-2 w-[60px] text-center">TW III</th>
                <th className="py-2.5 px-2 w-[60px] text-center">TW IV</th>
                <th className="py-2.5 px-3 w-[60px] text-right">Total</th>
                <th className="py-2.5 px-4 w-[210px] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((r) => {
                const total =
                  (r.kejadianTw1 || 0) +
                  (r.kejadianTw2 || 0) +
                  (r.kejadianTw3 || 0) +
                  (r.kejadianTw4 || 0);

                return (
                  <tr key={r.id} className="hover:bg-slate-50 align-top">
                    <td className="py-3 px-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      <button type="button" onClick={() => onSelectRisk(r, 'pemantauan')} className="hover:underline text-left">
                        {r.code}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{r.unitName}</td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectRisk(r, 'pemantauan')}
                        className="text-left font-medium text-slate-900 hover:underline leading-snug"
                      >
                        {r.pernyataan}
                      </button>
                      {r.uraianRtp && (
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                          RTP: {r.uraianRtp}
                        </div>
                      )}
                      {r.realisasiRtp && (
                        <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-1 italic">
                          Catatan: {r.realisasiRtp}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={r.statusPemantauan}
                        onChange={(e) =>
                          onQuickUpdateRisk(r.id, { statusPemantauan: e.target.value as MonitoringStatus })
                        }
                        className={`w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-medium bg-white focus:border-slate-900 focus:outline-none ${getStatusColorClass(
                          r.statusPemantauan
                        )}`}
                      >
                        {MONITORING_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {r.waktuRealisasi || r.jadwalRtp || '—'}
                    </td>
                    {(['kejadianTw1', 'kejadianTw2', 'kejadianTw3', 'kejadianTw4'] as const).map((field) => (
                      <td key={field} className="py-2.5 px-1.5 text-center">
                        <input
                          type="number"
                          min={0}
                          value={r[field]}
                          onChange={(e) =>
                            onQuickUpdateRisk(r.id, { [field]: Math.max(0, Number(e.target.value) || 0) })
                          }
                          aria-label={`${r.code} ${field}`}
                          className="w-12 text-center rounded border border-slate-200 px-1 py-1 font-mono text-xs tabular-nums focus:border-slate-900 focus:outline-none bg-white"
                        />
                      </td>
                    ))}
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {total}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {r.statusPemantauan === 'Dilaksanakan' ? (
                          <button
                            type="button"
                            onClick={() => onQuickUpdateRisk(r.id, { statusPemantauan: 'Sebagian' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap"
                            title="Klik untuk membuka kembali progres"
                          >
                            <Check className="w-3 h-3" />
                            Selesai
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onQuickUpdateRisk(r.id, { statusPemantauan: 'Dilaksanakan' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700 whitespace-nowrap"
                          >
                            <Check className="w-3 h-3" />
                            Tandai Selesai
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectRisk(r, 'pemantauan')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Update
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
