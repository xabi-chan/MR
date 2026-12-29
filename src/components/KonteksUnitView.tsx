import { useState } from 'react';
import { Building2, FileText, ArrowRight, Save } from 'lucide-react';
import type { RiskItem, UnitProfile } from '../types/risk';

interface KonteksUnitViewProps {
  units: UnitProfile[];
  allRisks: RiskItem[];
  onUpdateUnit: (unit: UnitProfile) => void;
  onSelectUnitScope: (unitId: string) => void;
}

export function KonteksUnitView({
  units,
  allRisks,
  onUpdateUnit,
  onSelectUnitScope,
}: KonteksUnitViewProps) {
  const [selectedId, setSelectedId] = useState<string>(units[0]?.id || '');
  const [editing, setEditing] = useState(false);

  const selectedUnit = units.find((u) => u.id === selectedId) || units[0];
  const [draft, setDraft] = useState<UnitProfile | null>(null);

  if (!selectedUnit) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
        Belum ada data unit yang terdaftar.
      </div>
    );
  }

  const startEdit = () => {
    setDraft({ ...selectedUnit });
    setEditing(true);
  };

  const saveEdit = () => {
    if (!draft) return;
    onUpdateUnit({ ...draft, isDuplicateTemplate: false });
    setEditing(false);
    setDraft(null);
  };

  const unitRisks = allRisks.filter((r) => r.unitId === selectedUnit.id);
  const tinggiPlus = unitRisks.filter((r) => r.inhLevel === 'Ekstrim' || r.inhLevel === 'Tinggi').length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Unit Directory */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-semibold text-slate-900">
            Daftar Unit ({units.length} Bagian & Cabang)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih unit untuk melihat penetapan konteks & pelaporan.
          </p>
        </div>
        <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
          {units.map((u) => {
            const count = allRisks.filter((r) => r.unitId === u.id).length;
            const isActive = u.id === selectedUnit.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedId(u.id);
                  setEditing(false);
                  setDraft(null);
                }}
                className={`w-full px-4 py-3 text-left transition-colors flex items-center justify-between gap-3 ${
                  isActive ? 'bg-[#0f3d6e] text-white' : 'hover:bg-sky-50/50 text-slate-900'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{u.shortName}</div>
                  <div className={`text-[11px] mt-0.5 truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                    {u.group}
                    {u.isDuplicateTemplate ? ' · Draf Template' : ' · Aktif'}
                  </div>
                </div>
                <span className={`font-mono text-xs tabular-nums shrink-0 ${isActive ? 'text-slate-200' : 'text-slate-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right: Unit Detail (01. Penetapan Konteks & 6. Pelaporan) */}
      <section className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Building2 className="w-3.5 h-3.5" />
                <span>{selectedUnit.group}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{selectedUnit.sourceFile}</span>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mt-1">{selectedUnit.fullName}</h2>
              {selectedUnit.isDuplicateTemplate && (
                <p className="text-xs text-amber-800 mt-1.5">
                  Catatan: File Excel asal unit ini masih berisi salinan identik draf cabang yang belum diisi skor residual.
                  Ubah konteks atau perbarui skor risikonya untuk menandainya sebagai data aktif.
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!editing ? (
                <>
                  <button
                    type="button"
                    onClick={startEdit}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                  >
                    Ubah Konteks
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectUnitScope(selectedUnit.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#0f3d6e] rounded-lg hover:bg-[#0c3159] whitespace-nowrap"
                  >
                    Filter Risiko
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setDraft(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan
                  </button>
                </>
              )}
            </div>
          </div>

          {editing && draft ? (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Nama Pemilik Risiko</span>
                <input
                  type="text"
                  value={draft.pemilikRisiko}
                  onChange={(e) => setDraft({ ...draft, pemilikRisiko: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Jabatan Pemilik Risiko</span>
                <input
                  type="text"
                  value={draft.jabatanPemilik}
                  onChange={(e) => setDraft({ ...draft, jabatanPemilik: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Koordinator Pengelola Risiko</span>
                <input
                  type="text"
                  value={draft.koordinator}
                  onChange={(e) => setDraft({ ...draft, koordinator: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Periode Penerapan</span>
                <input
                  type="text"
                  value={draft.periode}
                  onChange={(e) => setDraft({ ...draft, periode: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Pemilik Risiko</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{selectedUnit.pemilikRisiko || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Jabatan / Koordinator</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {selectedUnit.koordinator || selectedUnit.jabatanPemilik || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Periode</dt>
                <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                  {selectedUnit.periode || '2026'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Ringkasan Risiko</dt>
                <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                  {unitRisks.length} total · {tinggiPlus} tinggi/ekstrim
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Sasaran Strategis */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              1. Sasaran Strategis & Indikator Kinerja
            </h3>
          </div>
          {selectedUnit.sasaranList.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              Belum ada daftar sasaran strategis yang diisi pada sheet Penetapan Konteks.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4 w-12">No</th>
                    <th className="py-2.5 px-3">Sasaran Strategis / Program</th>
                    <th className="py-2.5 px-4">Indikator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {selectedUnit.sasaranList.map((s) => (
                    <tr key={s.no}>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">{s.no}</td>
                      <td className="py-2.5 px-3 text-slate-900">{s.sasaran}</td>
                      <td className="py-2.5 px-4 text-slate-600 text-xs">{s.indikator || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Stakeholders & Reporting */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              2. Pemangku Kepentingan
            </h3>
            {selectedUnit.stakeholders.length === 0 ? (
              <p className="text-xs text-slate-500">Belum dicantumkan.</p>
            ) : (
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                {selectedUnit.stakeholders.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3 inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-slate-500" />
              Jadwal Pelaporan MR (Sheet 6)
            </h3>
            {selectedUnit.reports.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada dokumen pelaporan.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {selectedUnit.reports.map((rep) => (
                  <li key={rep.no} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="font-medium text-slate-900">{rep.dokumen}</div>
                    {rep.uraian && <div className="text-slate-600 mt-0.5">{rep.uraian}</div>}
                    <div className="text-slate-400 mt-0.5">{rep.periode}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
