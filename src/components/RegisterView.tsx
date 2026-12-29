import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, ArrowUpDown, RotateCcw, Pencil, ClipboardEdit, RefreshCw, Trash2 } from 'lucide-react';
import type { RiskItem, RiskLevel, UnitProfile } from '../types/risk';
import { RISK_LEVEL_META, RISK_LEVEL_ORDER } from '../lib/riskMatrix';
import type { HeatmapStage } from './RiskHeatmap';
import type { DrawerSection } from './RiskDetailDrawer';

type RegisterColumnMode = 'ringkas' | 'analisis' | 'evaluasi';
type SortField = 'code' | 'unit' | 'inhScore' | 'resScore' | 'treatScore';

export interface RegisterFilterPreset {
  level?: RiskLevel | 'unassessed';
  stage?: HeatmapStage;
  prob?: number;
  dampak?: number;
  colMode?: RegisterColumnMode;
}

interface RegisterViewProps {
  units: UnitProfile[];
  scopedRisks: RiskItem[];
  filterPreset?: RegisterFilterPreset | null;
  onClearPreset?: () => void;
  onSelectRisk: (risk: RiskItem, section?: DrawerSection) => void;
  onAddRisk: () => void;
  onDeleteRisk: (riskId: string) => void;
}

export function RegisterView({
  scopedRisks,
  filterPreset,
  onClearPreset,
  onSelectRisk,
  onAddRisk,
  onDeleteRisk,
}: RegisterViewProps) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>(filterPreset?.level || 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [colMode, setColMode] = useState<RegisterColumnMode>(filterPreset?.colMode || 'ringkas');
  const [sortField, setSortField] = useState<SortField>('resScore');
  const [sortAsc, setSortAsc] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (filterPreset?.level) setLevelFilter(filterPreset.level);
    else if (filterPreset && !filterPreset.level) setLevelFilter('all');
    if (filterPreset?.colMode) setColMode(filterPreset.colMode);
  }, [filterPreset]);

  const categories = useMemo(
    () => Array.from(new Set(scopedRisks.map((r) => r.kategori).filter(Boolean))).sort(),
    [scopedRisks]
  );

  const filteredRisks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedRisks
      .filter((r) => {
        if (filterPreset?.prob && filterPreset?.dampak && filterPreset?.stage) {
          if (filterPreset.stage === 'inherent' && (r.inhProb !== filterPreset.prob || r.inhDampak !== filterPreset.dampak)) return false;
          if (filterPreset.stage === 'residual' && (r.resProb !== filterPreset.prob || r.resDampak !== filterPreset.dampak)) return false;
          if (filterPreset.stage === 'treated' && (r.treatProb !== filterPreset.prob || r.treatDampak !== filterPreset.dampak)) return false;
        }
        if (levelFilter !== 'all') {
          if (levelFilter === 'unassessed') {
            if (r.resScore > 0) return false;
          } else if (r.inhLevel !== levelFilter) {
            return false;
          }
        }
        if (categoryFilter !== 'all' && r.kategori !== categoryFilter) return false;
        if (q) {
          const hay = `${r.code} ${r.unitName} ${r.pernyataan} ${r.sasaran} ${r.sebab} ${r.penanggungJawab} ${r.uraianRtp}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'code') cmp = a.code.localeCompare(b.code);
        else if (sortField === 'unit') cmp = a.unitName.localeCompare(b.unitName);
        else cmp = (a[sortField] || 0) - (b[sortField] || 0);
        return sortAsc ? cmp : -cmp;
      });
  }, [scopedRisks, query, levelFilter, categoryFilter, filterPreset, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'code' || field === 'unit');
    }
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    levelFilter !== 'all' ||
    categoryFilter !== 'all' ||
    Boolean(filterPreset?.prob);

  const resetFilters = () => {
    setQuery('');
    setLevelFilter('all');
    setCategoryFilter('all');
    onClearPreset?.();
  };

  return (
    <div className="space-y-4">
      {/* Filter & Toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pernyataan risiko, penyebab, kode, atau PIC..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">Semua Level</option>
              {RISK_LEVEL_ORDER.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onAddRisk}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f3d6e] rounded-lg hover:bg-[#0c3159] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Tambah Risiko
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start">
            {(
              [
                ['ringkas', 'Ringkasan'],
                ['analisis', '2. Nilai Awal & Kontrol'],
                ['evaluasi', '3. Rencana Mitigasi (RTP)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setColMode(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  colMode === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            {filterPreset?.prob && filterPreset?.dampak && (
              <span className="font-mono text-slate-800">
                Filter Peta: {filterPreset.stage} P{filterPreset.prob}×D{filterPreset.dampak}
              </span>
            )}
            <span className="tabular-nums">
              Menampilkan <strong className="text-slate-900">{filteredRisks.length}</strong> dari {scopedRisks.length} risiko
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Dense Data Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-4 py-2.5 bg-sky-50/50 border-b border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Gunakan tombol <strong className="text-slate-900">Edit</strong> (identifikasi & skor),{' '}
            <strong className="text-slate-900">Evaluasi</strong> (strategi & RTP), atau{' '}
            <strong className="text-slate-900">Update</strong> (realisasi triwulan) di setiap baris.
          </span>
        </div>
        <div className="overflow-x-auto table-scroll">
          <table className="w-full text-left border-collapse min-w-[1120px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4 w-[104px]">
                  <button type="button" onClick={() => toggleSort('code')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Kode <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 w-[135px]">
                  <button type="button" onClick={() => toggleSort('unit')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Unit <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 min-w-[230px]">Pernyataan Risiko</th>

                {colMode === 'ringkas' && (
                  <>
                    <th className="py-2.5 px-3 w-[135px]">Kategori</th>
                    <th className="py-2.5 px-3 w-[95px] text-right">
                      <button type="button" onClick={() => toggleSort('inhScore')} className="inline-flex items-center gap-1 hover:text-slate-900">
                        Inherent <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 w-[95px] text-right">
                      <button type="button" onClick={() => toggleSort('resScore')} className="inline-flex items-center gap-1 hover:text-slate-900">
                        Residual <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 w-[95px] text-right">
                      <button type="button" onClick={() => toggleSort('treatScore')} className="inline-flex items-center gap-1 hover:text-slate-900">
                        Treated <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 w-[125px]">Status RTP</th>
                  </>
                )}

                {colMode === 'analisis' && (
                  <>
                    <th className="py-2.5 px-3 min-w-[195px]">Penyebab & Sifat</th>
                    <th className="py-2.5 px-3 min-w-[195px]">Pengendalian Existing</th>
                    <th className="py-2.5 px-3 w-[95px] text-right">INH (P×D)</th>
                    <th className="py-2.5 px-3 w-[95px] text-right">RES (P×D)</th>
                  </>
                )}

                {colMode === 'evaluasi' && (
                  <>
                    <th className="py-2.5 px-3 w-[155px]">Strategi</th>
                    <th className="py-2.5 px-3 min-w-[210px]">Uraian RTP</th>
                    <th className="py-2.5 px-3 w-[155px]">Jadwal & PIC</th>
                    <th className="py-2.5 px-3 w-[95px] text-right">TRT (P×D)</th>
                  </>
                )}

                <th className="py-2.5 px-4 w-[240px] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredRisks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center text-sm text-slate-500">
                    Tidak ada risiko yang cocok dengan pencarian atau filter aktif.
                  </td>
                </tr>
              ) : (
                filteredRisks.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50/80 transition-colors align-top"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {r.code}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {r.unitName}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectRisk(r, 'identifikasi')}
                        className="text-left font-medium text-slate-900 hover:text-[#0f3d6e] hover:underline leading-snug"
                      >
                        {r.pernyataan}
                      </button>
                      {r.sasaran && (
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{r.sasaran}</div>
                      )}
                    </td>

                    {colMode === 'ringkas' && (
                      <>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {r.kategori}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                            {r.inhScore || '—'}
                          </div>
                          <div className={`text-[11px] font-medium ${r.inhLevel ? RISK_LEVEL_META[r.inhLevel].textClass : 'text-slate-400'}`}>
                            {r.inhLevel || '—'}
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
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                            {r.treatScore || '—'}
                          </div>
                          <div className={`text-[11px] font-medium ${r.treatLevel ? RISK_LEVEL_META[r.treatLevel].textClass : 'text-slate-400'}`}>
                            {r.treatLevel || '—'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                          {r.statusPemantauan}
                        </td>
                      </>
                    )}

                    {colMode === 'analisis' && (
                      <>
                        <td className="py-3 px-3 text-xs text-slate-600 leading-relaxed">
                          <div className="line-clamp-2">{r.sebab || '—'}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Sifat: {r.ucc === 'UC' ? 'Uncontrollable' : 'Controllable'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 leading-relaxed">
                          <div className="line-clamp-2">{r.pengendalianAda || '—'}</div>
                          {r.efektifitas && (
                            <div className="text-[11px] text-slate-400 mt-0.5">{r.efektifitas}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-xs tabular-nums">
                          <div className="font-semibold text-slate-900">{r.inhScore || '—'}</div>
                          <div className="text-[11px] text-slate-500">
                            {r.inhProb && r.inhDampak ? `${r.inhProb}×${r.inhDampak}` : '—'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-xs tabular-nums">
                          <div className="font-semibold text-slate-900">{r.resScore || '—'}</div>
                          <div className="text-[11px] text-slate-500">
                            {r.resProb && r.resDampak ? `${r.resProb}×${r.resDampak}` : '—'}
                          </div>
                        </td>
                      </>
                    )}

                    {colMode === 'evaluasi' && (
                      <>
                        <td className="py-3 px-3 text-xs text-slate-700">
                          {r.strategi || '—'}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 leading-relaxed">
                          <div className="line-clamp-2">{r.uraianRtp || '—'}</div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          <div>{r.jadwalRtp || '—'}</div>
                          {r.penanggungJawab && (
                            <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{r.penanggungJawab}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-xs tabular-nums">
                          <div className="font-semibold text-slate-900">{r.treatScore || '—'}</div>
                          <div className="text-[11px] text-slate-500">
                            {r.treatProb && r.treatDampak ? `${r.treatProb}×${r.treatDampak}` : '—'}
                          </div>
                        </td>
                      </>
                    )}

                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === r.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRisk(r.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 whitespace-nowrap"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectRisk(r, 'identifikasi')}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap"
                            title="Edit identifikasi & skor risiko"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectRisk(r, 'evaluasi')}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#0f3d6e] bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 whitespace-nowrap"
                            title="Evaluasi risiko & rencana tindak pengendalian (RTP)"
                          >
                            <ClipboardEdit className="w-3 h-3" />
                            Evaluasi
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectRisk(r, 'pemantauan')}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap"
                            title="Update realisasi & kejadian triwulan"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Update
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            aria-label={`Hapus ${r.code}`}
                            title="Hapus risiko"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
