import { useMemo } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ShieldAlert,
  Layers,
} from 'lucide-react';
import type { MonitoringStatus, NavTab, RiskItem } from '../types/risk';
import { RISK_LEVEL_META } from '../lib/riskMatrix';

interface BerandaViewProps {
  scopedRisks: RiskItem[];
  scopeLabel: string;
  onNavigate: (tab: NavTab) => void;
  onJumpToRegister: (opts?: { mode?: 'identifikasi' | 'analisis' | 'evaluasi' }) => void;
  onSelectRisk: (risk: RiskItem, section?: 'identifikasi' | 'analisis' | 'evaluasi' | 'pemantauan') => void;
  onQuickUpdateRisk: (riskId: string, patch: Partial<RiskItem>) => void;
}

export function BerandaView({
  scopedRisks,
  scopeLabel,
  onNavigate,
  onJumpToRegister,
  onSelectRisk,
  onQuickUpdateRisk,
}: BerandaViewProps) {
  const stats = useMemo(() => {
    const inhPriority = scopedRisks.filter(
      (r) => r.inhLevel === 'Ekstrim' || r.inhLevel === 'Tinggi'
    ).length;
    const resPriority = scopedRisks.filter(
      (r) => r.resLevel === 'Ekstrim' || r.resLevel === 'Tinggi'
    ).length;
    const done = scopedRisks.filter((r) => r.statusPemantauan === 'Dilaksanakan').length;
    const inProgress = scopedRisks.length - done;
    const pendingList = scopedRisks
      .filter((r) => r.statusPemantauan !== 'Dilaksanakan')
      .sort((a, b) => (b.resScore || b.inhScore) - (a.resScore || a.inhScore))
      .slice(0, 5);
    const pct = scopedRisks.length > 0 ? Math.round((done / scopedRisks.length) * 100) : 0;

    return {
      total: scopedRisks.length,
      inhPriority,
      resPriority,
      done,
      inProgress,
      pendingList,
      pct,
    };
  }, [scopedRisks]);

  const steps = [
    {
      num: '1',
      label: 'Daftar Risiko',
      sub: `${stats.total} risiko`,
      accent: 'bg-sky-600 text-white',
      hover: 'hover:border-sky-400',
      onClick: () => onJumpToRegister({ mode: 'identifikasi' }),
    },
    {
      num: '2',
      label: 'Nilai & Kontrol',
      sub: `${stats.inhPriority} prioritas awal`,
      accent: 'bg-indigo-600 text-white',
      hover: 'hover:border-indigo-400',
      onClick: () => onJumpToRegister({ mode: 'analisis' }),
    },
    {
      num: '3',
      label: 'Rencana Mitigasi',
      sub: `${stats.resPriority} acuan RKAP`,
      accent: 'bg-[#0f3d6e] text-white',
      hover: 'hover:border-[#0f3d6e]',
      onClick: () => onJumpToRegister({ mode: 'evaluasi' }),
    },
    {
      num: '4',
      label: 'Update Progres',
      sub: `${stats.done}/${stats.total} selesai`,
      subTone: 'text-emerald-700',
      accent: 'bg-emerald-600 text-white',
      hover: 'hover:border-emerald-400',
      onClick: () => onNavigate('pemantauan'),
    },
    {
      num: '5',
      label: 'Peta & Laporan',
      sub: 'Grafik & Excel',
      accent: 'bg-rose-600 text-white',
      hover: 'hover:border-rose-400',
      onClick: () => onNavigate('dashboard'),
    },
  ];

  const markDone = (risk: RiskItem) => {
    const next: MonitoringStatus =
      risk.statusPemantauan === 'Dilaksanakan' ? 'Sebagian' : 'Dilaksanakan';
    onQuickUpdateRisk(risk.id, { statusPemantauan: next });
  };

  return (
    <div className="space-y-5">
      {/* Compact Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Ringkasan Progres
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {scopeLabel} · pilih langkah dari kiri ke kanan untuk mengisi atau memperbarui data.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-600 tabular-nums">
          Progres keseluruhan: <strong className="font-mono text-emerald-700">{stats.pct}%</strong>
        </div>
      </div>

      {/* 4 Compact Clickable Summary Numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onJumpToRegister({ mode: 'identifikasi' })}
          className="text-left bg-white border border-slate-200/80 hover:border-sky-300 rounded-xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-slate-500">Total Risiko</div>
            <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {stats.total}
            </div>
          </div>
          <Layers className="w-5 h-5 text-sky-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('peta')}
          className="text-left bg-white border border-slate-200/80 hover:border-rose-300 rounded-xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-slate-500">Prioritas (Acuan RKAP)</div>
            <div className="mt-1 text-2xl font-semibold text-rose-700 font-mono tabular-nums">
              {stats.resPriority}
            </div>
          </div>
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pemantauan')}
          className="text-left bg-white border border-slate-200/80 hover:border-amber-300 rounded-xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-slate-500">Dalam Proses</div>
            <div className="mt-1 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
              {stats.inProgress}
            </div>
          </div>
          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pemantauan')}
          className="text-left bg-white border border-slate-200/80 hover:border-emerald-300 rounded-xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-slate-500">Selesai Dikerjakan</div>
            <div className="mt-1 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
              {stats.done}
              <span className="text-xs font-sans font-normal text-slate-400 ml-1">/{stats.total}</span>
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        </button>
      </section>

      {/* Side-by-side 5-Step Ordered Bar */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {steps.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={s.onClick}
              className={`group flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-white transition-all text-left ${s.hover}`}
            >
              <span className={`w-7 h-7 rounded-md text-xs font-mono font-bold flex items-center justify-center shrink-0 ${s.accent}`}>
                {s.num}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900 truncate">{s.label}</div>
                <div className={`text-[11px] truncate tabular-nums ${s.subTone || 'text-slate-500'}`}>
                  {s.sub}
                </div>
              </div>
              {idx < steps.length - 1 ? (
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 shrink-0 hidden lg:block" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Compact Actionable Queue: Mark Progress in One Click */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Perlu Diupdate ({stats.inProgress} risiko belum selesai)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik <strong>Tandai Selesai</strong> jika mitigasinya sudah dikerjakan, atau <strong>Update</strong> untuk mengisi catatan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pemantauan')}
            className="text-xs font-medium text-[#0f3d6e] hover:underline whitespace-nowrap shrink-0"
          >
            Lihat semua →
          </button>
        </div>

        {stats.pendingList.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-emerald-700 font-medium">
            Semua risiko aktif sudah ditandai selesai dikerjakan.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {stats.pendingList.map((r) => (
              <div
                key={r.id}
                className="px-5 py-3 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono text-slate-600">{r.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.unitName}</span>
                    {r.resLevel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={RISK_LEVEL_META[r.resLevel].textClass}>
                          {r.resLevel}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{r.statusPemantauan}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRisk(r, 'pemantauan')}
                    className="text-left text-sm font-medium text-slate-900 hover:text-[#0f3d6e] hover:underline mt-0.5 line-clamp-1"
                  >
                    {r.pernyataan}
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectRisk(r, 'pemantauan')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap"
                  >
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={() => markDone(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md whitespace-nowrap transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Tandai Selesai
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
