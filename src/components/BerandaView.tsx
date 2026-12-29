import { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Grid3X3,
  TableProperties,
  ClipboardCheck,
  Building2,
  BookOpen,
  FileSpreadsheet,
  ArrowRight,
  Plus,
  ShieldAlert,
  CheckCircle2,
  Layers,
  Activity,
} from 'lucide-react';
import type { NavTab, RiskItem, UnitProfile } from '../types/risk';

interface BerandaViewProps {
  units: UnitProfile[];
  allRisks: RiskItem[];
  onNavigate: (tab: NavTab) => void;
  onJumpToUnit: (unitId: string) => void;
  onAddRisk: () => void;
}

const HERO_IMAGE = '/src/assets/images/beranda_hero_water_utility_1798529567460.jpg';

export function BerandaView({
  units,
  allRisks,
  onNavigate,
  onJumpToUnit,
  onAddRisk,
}: BerandaViewProps) {
  const [heroError, setHeroError] = useState(false);

  const stats = useMemo(() => {
    const activeUnits = units.filter((u) => !u.isDuplicateTemplate);
    const activeIds = new Set(activeUnits.map((u) => u.id));
    const uniqueRisks = allRisks.filter((r) => activeIds.has(r.unitId));
    const inhEkstrim = uniqueRisks.filter((r) => r.inhLevel === 'Ekstrim').length;
    const inhTinggi = uniqueRisks.filter((r) => r.inhLevel === 'Tinggi').length;
    const resPriority = uniqueRisks.filter(
      (r) => r.resLevel === 'Ekstrim' || r.resLevel === 'Tinggi'
    ).length;
    const rtpDone = uniqueRisks.filter((r) => r.statusPemantauan === 'Dilaksanakan').length;
    const rtpPct = uniqueRisks.length > 0 ? Math.round((rtpDone / uniqueRisks.length) * 100) : 0;
    const unassessedRes = uniqueRisks.filter((r) => !r.resScore).length;
    const draftUnits = units.filter((u) => u.isDuplicateTemplate).length;
    const totalKejadian = uniqueRisks.reduce(
      (sum, r) =>
        sum +
        (r.kejadianTw1 || 0) +
        (r.kejadianTw2 || 0) +
        (r.kejadianTw3 || 0) +
        (r.kejadianTw4 || 0),
      0
    );

    return {
      activeUnitCount: activeUnits.length,
      draftUnits,
      totalUnique: uniqueRisks.length,
      inhEkstrim,
      inhTinggi,
      resPriority,
      rtpDone,
      rtpPct,
      unassessedRes,
      totalKejadian,
    };
  }, [units, allRisks]);

  const shortcuts: {
    id: NavTab;
    title: string;
    description: string;
    metric: string;
    icon: typeof LayoutDashboard;
    accentBg: string;
    accentText: string;
    hoverBorder: string;
  }[] = [
    {
      id: 'dashboard',
      title: 'Ringkasan Eksekutif',
      description: 'Grafik tren risiko, perbandingan unit, dan daftar risiko prioritas utama.',
      metric: `${stats.totalUnique} risiko unik`,
      icon: LayoutDashboard,
      accentBg: 'bg-sky-50',
      accentText: 'text-sky-700',
      hoverBorder: 'hover:border-sky-300',
    },
    {
      id: 'peta',
      title: 'Peta Risiko 5×5',
      description: 'Matriks non-perkalian interaktif Inherent, Residual, Treated & Selera Risiko.',
      metric: `${stats.resPriority} residual tinggi/ekstrim`,
      icon: Grid3X3,
      accentBg: 'bg-rose-50',
      accentText: 'text-rose-700',
      hoverBorder: 'hover:border-rose-300',
    },
    {
      id: 'register',
      title: 'Register & Analisis',
      description: 'Tabel identifikasi, penilaian skor otomatis, serta rencana tindak pengendalian.',
      metric: `${stats.unassessedRes} perlu skor residual`,
      icon: TableProperties,
      accentBg: 'bg-indigo-50',
      accentText: 'text-indigo-700',
      hoverBorder: 'hover:border-indigo-300',
    },
    {
      id: 'pemantauan',
      title: 'Pemantauan RTP',
      description: 'Lacak realisasi mitigasi dan rekap keterjadian risiko Triwulan I–IV.',
      metric: `${stats.rtpDone} / ${stats.totalUnique} selesai · ${stats.totalKejadian} kejadian`,
      icon: ClipboardCheck,
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      hoverBorder: 'hover:border-emerald-300',
    },
    {
      id: 'konteks',
      title: 'Unit & Konteks',
      description: 'Kelola pemilik risiko, sasaran strategis, pemangku kepentingan & jadwal lapor.',
      metric: `${stats.activeUnitCount} aktif · ${stats.draftUnits} draf template`,
      icon: Building2,
      accentBg: 'bg-teal-50',
      accentText: 'text-teal-700',
      hoverBorder: 'hover:border-teal-300',
    },
    {
      id: 'kriteria',
      title: 'Kriteria & Matriks',
      description: 'Standar skala Dampak (1a), Probabilitas (1b), Matriks 5×5 (1c) & Peringkat (1d).',
      metric: 'Referensi ISO 31000',
      icon: BookOpen,
      accentBg: 'bg-amber-50',
      accentText: 'text-amber-700',
      hoverBorder: 'hover:border-amber-300',
    },
  ];

  const activeUnits = useMemo(
    () => units.filter((u) => !u.isDuplicateTemplate),
    [units]
  );
  const draftUnitsList = useMemo(
    () => units.filter((u) => u.isDuplicateTemplate),
    [units]
  );

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="relative rounded-xl overflow-hidden bg-gradient-to-br from-[#0b223f] via-[#0e325c] to-[#125578] min-h-[250px] flex items-end shadow-sm">
        {!heroError && (
          <img
            src={HERO_IMAGE}
            alt="Arsitektur modern pengelolaan infrastruktur air"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#07192f]/92 via-[#0a2545]/78 to-[#0a2545]/28"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-sky-200 tracking-wide">
              ISO 31000 · {units.length} Bagian & Cabang · Matriks 5×5 Non-Perkalian
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold tracking-tight text-white leading-tight text-balance">
              Pusat Kendali & Pintasan Manajemen Risiko
            </h2>
            <p className="mt-2.5 text-sm text-slate-200/95 leading-relaxed max-w-xl">
              Akses cepat ke seluruh modul evaluasi, pemetaan risiko, pemantauan RTP triwulanan,
              hingga register masing-masing bagian dan cabang dari satu beranda terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#0b223f] bg-white rounded-lg hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              Buka Ringkasan
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onAddRisk}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah Risiko
            </button>
          </div>
        </div>
      </section>

      {/* 4-column Live KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Risiko Unik</div>
            <div className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 font-mono tabular-nums leading-none">
              {stats.totalUnique}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              dari {stats.activeUnitCount} unit aktif
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Ekstrim & Tinggi</div>
            <div className="mt-2 text-2xl sm:text-3xl font-semibold text-rose-700 font-mono tabular-nums leading-none">
              {stats.inhEkstrim + stats.inhTinggi}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {stats.inhEkstrim} Ekstrim · {stats.inhTinggi} Tinggi
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Realisasi RTP</div>
            <div className="mt-2 text-2xl sm:text-3xl font-semibold text-emerald-700 font-mono tabular-nums leading-none">
              {stats.rtpPct}%
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {stats.rtpDone} / {stats.totalUnique} dilaksanakan
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Kejadian</div>
            <div className="mt-2 text-2xl sm:text-3xl font-semibold text-indigo-700 font-mono tabular-nums leading-none">
              {stats.totalKejadian}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              tercatat TW I–IV
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Main Sub-Module Shortcut Grid */}
      <section>
        <div className="mb-3.5 flex items-baseline justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Pintasan Modul Utama</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih menu di bawah ini untuk langsung bekerja di tiap bagian aplikasi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group text-left bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 hover:shadow-md hover:-translate-y-0.5 ${item.hoverBorder} flex flex-col justify-between min-h-[164px]`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-11 h-11 rounded-lg ${item.accentBg} ${item.accentText} flex items-center justify-center shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-slate-900 shrink-0 mt-1" />
                </div>

                <div className="mt-4">
                  <div className="text-base font-semibold text-slate-900">{item.title}</div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{item.description}</p>
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-medium text-slate-700 font-mono tabular-nums">
                    {item.metric}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Utility shortcut bar for Import & Export */}
        <button
          type="button"
          onClick={() => onNavigate('import-export')}
          className="mt-4 w-full group bg-gradient-to-r from-[#0d2d52] to-[#13517a] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:opacity-95 transition-opacity text-left shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-sky-100" />
            </div>
            <div>
              <div className="text-sm font-semibold">Import & Export Excel (.xlsx)</div>
              <div className="text-xs text-sky-100/85 mt-0.5">
                Unggah banyak file Excel unit sekaligus, unduh laporan konsolidasi 4 sheet, atau cadangkan data JSON.
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white shrink-0 group-hover:translate-x-0.5 transition-transform">
            Buka Menu
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </section>

      {/* Quick Shortcuts per Unit / Bagian / Cabang */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Akses Cepat per Bagian & Cabang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik salah satu unit untuk membuka langsung register risiko bagian tersebut.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('konteks')}
            className="text-xs font-medium text-[#0f3d6e] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Kelola profil unit →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {activeUnits.map((u) => {
            const rs = allRisks.filter((r) => r.unitId === u.id);
            const highCount = rs.filter(
              (r) => r.inhLevel === 'Ekstrim' || r.inhLevel === 'Tinggi'
            ).length;
            const doneCount = rs.filter((r) => r.statusPemantauan === 'Dilaksanakan').length;
            const pct = rs.length > 0 ? Math.round((doneCount / rs.length) * 100) : 0;

            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onJumpToUnit(u.id)}
                className="group text-left p-3.5 rounded-lg border border-slate-200 hover:border-[#0f3d6e] hover:bg-sky-50/40 transition-all duration-150"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 group-hover:text-[#0f3d6e] leading-snug">
                    {u.shortName}
                  </span>
                  <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                    {rs.length}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {u.group} · <span className={highCount > 0 ? 'text-rose-700 font-medium' : ''}>{highCount} prioritas</span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
                    {pct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {draftUnitsList.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500 mb-2.5">
              Unit Draf Template (belum diisi skor residual):
            </div>
            <div className="flex flex-wrap gap-2">
              {draftUnitsList.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onJumpToUnit(u.id)}
                  className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-md transition-colors whitespace-nowrap"
                >
                  {u.shortName} · Lengkapi data
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
