import { useState, useEffect } from 'react';
import { X, Trash2, Save } from 'lucide-react';
import type { RiskItem, UnitProfile, MonitoringStatus } from '../types/risk';
import {
  EFFECTIVENESS_OPTIONS,
  IMPACT_LABELS,
  MONITORING_STATUS_OPTIONS,
  PROBABILITY_LABELS,
  RISK_CATEGORIES,
  RISK_LEVEL_META,
  RISK_STRATEGIES,
  calcRiskLevel,
  calcRiskScore,
} from '../lib/riskMatrix';

export type DrawerSection = 'identifikasi' | 'analisis' | 'evaluasi' | 'pemantauan';

interface RiskDetailDrawerProps {
  risk: RiskItem | null;
  isNew?: boolean;
  initialSection?: DrawerSection;
  units: UnitProfile[];
  onClose: () => void;
  onSave: (risk: RiskItem, isNew: boolean) => void;
  onDelete?: (riskId: string) => void;
}

export function RiskDetailDrawer({
  risk,
  isNew = false,
  initialSection = 'identifikasi',
  units,
  onClose,
  onSave,
  onDelete,
}: RiskDetailDrawerProps) {
  const [draft, setDraft] = useState<RiskItem | null>(risk);
  const [section, setSection] = useState<DrawerSection>(initialSection);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setDraft(risk);
    setSection(initialSection);
    setConfirmDelete(false);
  }, [risk, initialSection]);

  if (!draft) return null;

  const update = <K extends keyof RiskItem>(key: K, value: RiskItem[K]) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      if (key === 'unitId') {
        const u = units.find((item) => item.id === value);
        if (u) next.unitName = u.shortName;
      }
      next.inhScore = calcRiskScore(next.inhProb, next.inhDampak);
      next.inhLevel = calcRiskLevel(next.inhScore);
      next.resScore = calcRiskScore(next.resProb, next.resDampak);
      next.resLevel = calcRiskLevel(next.resScore);
      next.treatScore = calcRiskScore(next.treatProb, next.treatDampak);
      next.treatLevel = calcRiskLevel(next.treatScore);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.pernyataan.trim()) return;
    onSave(draft, isNew);
  };

  const renderScoreSummary = (label: string, prob: number, dampak: number, score: number, level: RiskItem['inhLevel']) => (
    <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-md bg-slate-50 border border-slate-200">
      <div>
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
          {prob > 0 && dampak > 0 ? `P${prob} × D${dampak}` : 'Belum dipilih'}
        </div>
      </div>
      <div className="text-right">
        <div className="text-lg font-mono font-bold tabular-nums text-slate-900 leading-none">
          {score > 0 ? score : '—'}
        </div>
        <div className={`text-xs font-semibold mt-0.5 ${level ? RISK_LEVEL_META[level].textClass : 'text-slate-400'}`}>
          {level || 'Kosong'}
        </div>
      </div>
    </div>
  );

  const totalKejadian =
    (draft.kejadianTw1 || 0) +
    (draft.kejadianTw2 || 0) +
    (draft.kejadianTw3 || 0) +
    (draft.kejadianTw4 || 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <span>{isNew ? 'RISIKO BARU' : draft.code}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">{draft.unitName}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-1 line-clamp-2">
              {isNew ? 'Tambah Identifikasi Risiko Baru' : draft.pernyataan}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Tutup panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live score strip */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 grid grid-cols-3 gap-3">
          {renderScoreSummary('Inherent', draft.inhProb, draft.inhDampak, draft.inhScore, draft.inhLevel)}
          {renderScoreSummary('Residual', draft.resProb, draft.resDampak, draft.resScore, draft.resLevel)}
          {renderScoreSummary('Treated', draft.treatProb, draft.treatDampak, draft.treatScore, draft.treatLevel)}
        </div>

        {/* Section Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
          {(
            [
              ['identifikasi', '1. Daftar Risiko'],
              ['analisis', '2. Nilai Awal & Kontrol'],
              ['evaluasi', '3. Mitigasi (RTP)'],
              ['pemantauan', '4. Pantau TW I–IV'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                section === id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {section === 'identifikasi' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Unit / Bagian / Cabang</span>
                    <select
                      value={draft.unitId}
                      onChange={(e) => update('unitId', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-slate-900 focus:outline-none"
                    >
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.shortName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Kategori Risiko</span>
                    <select
                      value={draft.kategori}
                      onChange={(e) => update('kategori', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-slate-900 focus:outline-none"
                    >
                      {Array.from(new Set([...RISK_CATEGORIES, draft.kategori].filter(Boolean))).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Pernyataan Risiko *</span>
                  <textarea
                    required
                    rows={2}
                    value={draft.pernyataan}
                    onChange={(e) => update('pernyataan', e.target.value)}
                    placeholder="Contoh: Keterlambatan penyusunan laporan keuangan bulanan"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Sasaran Strategis / Proses Bisnis</span>
                  <input
                    type="text"
                    value={draft.sasaran}
                    onChange={(e) => update('sasaran', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Indikator Kinerja</span>
                  <input
                    type="text"
                    value={draft.indikator}
                    onChange={(e) => update('indikator', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-medium text-slate-700">Penyebab Risiko</span>
                    <textarea
                      rows={3}
                      value={draft.sebab}
                      onChange={(e) => update('sebab', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Sifat (UC / C)</span>
                    <select
                      value={draft.ucc}
                      onChange={(e) => update('ucc', e.target.value as 'C' | 'UC')}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-slate-900 focus:outline-none"
                    >
                      <option value="C">C — Controllable</option>
                      <option value="UC">UC — Uncontrollable</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Dampak & Pihak yang Terkena</span>
                  <textarea
                    rows={3}
                    value={draft.dampakKet}
                    onChange={(e) => update('dampakKet', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </label>
              </>
            )}

            {section === 'analisis' && (
              <>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Skor Risiko Inherent (Sebelum Pengendalian)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs text-slate-600">Probabilitas (1–5)</span>
                      <select
                        value={draft.inhProb}
                        onChange={(e) => update('inhProb', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {PROBABILITY_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600">Dampak (1–5)</span>
                      <select
                        value={draft.inhDampak}
                        onChange={(e) => update('inhDampak', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {IMPACT_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-4">
                  <h3 className="text-xs font-semibold text-slate-900">Pengendalian yang Sudah Ada</h3>
                  <label className="block">
                    <span className="text-xs text-slate-600">Uraian Pengendalian Existing</span>
                    <textarea
                      rows={3}
                      value={draft.pengendalianAda}
                      onChange={(e) => update('pengendalianAda', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600">Efektifitas Pengendalian</span>
                    <select
                      value={draft.efektifitas}
                      onChange={(e) => update('efektifitas', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                    >
                      <option value="">— Pilih efektifitas —</option>
                      {Array.from(new Set([...EFFECTIVENESS_OPTIONS, draft.efektifitas].filter(Boolean))).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Skor Risiko Residual (Setelah Pengendalian Existing)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs text-slate-600">Probabilitas Residual (1–5)</span>
                      <select
                        value={draft.resProb}
                        onChange={(e) => update('resProb', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {PROBABILITY_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600">Dampak Residual (1–5)</span>
                      <select
                        value={draft.resDampak}
                        onChange={(e) => update('resDampak', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {IMPACT_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </>
            )}

            {section === 'evaluasi' && (
              <>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Strategi Penanganan Risiko</span>
                  <select
                    value={draft.strategi}
                    onChange={(e) => update('strategi', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                  >
                    <option value="">— Pilih strategi —</option>
                    {Array.from(new Set([...RISK_STRATEGIES, draft.strategi].filter(Boolean))).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Uraian Rencana Tindak Pengendalian (RTP)</span>
                  <textarea
                    rows={3}
                    value={draft.uraianRtp}
                    onChange={(e) => update('uraianRtp', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Indikator Keluaran</span>
                    <input
                      type="text"
                      value={draft.indikatorKeluaran}
                      onChange={(e) => update('indikatorKeluaran', e.target.value)}
                      placeholder="Laporan / SOP / Berita Acara"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Jadwal Pelaksanaan</span>
                    <input
                      type="text"
                      value={draft.jadwalRtp}
                      onChange={(e) => update('jadwalRtp', e.target.value)}
                      placeholder="Setiap Bulan / Triwulan III 2026"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Penanggung Jawab (PIC)</span>
                  <input
                    type="text"
                    value={draft.penanggungJawab}
                    onChange={(e) => update('penanggungJawab', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Target Treated Risk (Setelah RTP Dilaksanakan)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs text-slate-600">Probabilitas Treated (1–5)</span>
                      <select
                        value={draft.treatProb}
                        onChange={(e) => update('treatProb', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {PROBABILITY_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-600">Dampak Treated (1–5)</span>
                      <select
                        value={draft.treatDampak}
                        onChange={(e) => update('treatDampak', Number(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                      >
                        <option value={0}>— Belum dinilai —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} — {IMPACT_LABELS[n].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </>
            )}

            {section === 'pemantauan' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Status Realisasi RTP</span>
                    <select
                      value={draft.statusPemantauan}
                      onChange={(e) => update('statusPemantauan', e.target.value as MonitoringStatus)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-slate-900 focus:outline-none"
                    >
                      {MONITORING_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Waktu Realisasi</span>
                    <input
                      type="text"
                      value={draft.waktuRealisasi}
                      onChange={(e) => update('waktuRealisasi', e.target.value)}
                      placeholder="Triwulan III Tahun 2026"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">Catatan Realisasi Tindak Pengendalian</span>
                  <textarea
                    rows={3}
                    value={draft.realisasiRtp}
                    onChange={(e) => update('realisasiRtp', e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Dokumen Pendukung</span>
                    <input
                      type="text"
                      value={draft.dokumenPendukung}
                      onChange={(e) => update('dokumenPendukung', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Kendala</span>
                    <input
                      type="text"
                      value={draft.kendala}
                      onChange={(e) => update('kendala', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-baseline justify-between mb-2">
                    <h3 className="text-xs font-semibold text-slate-900">Keterjadian Risiko per Triwulan</h3>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      Total: {totalKejadian} kejadian
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {(
                      [
                        ['kejadianTw1', 'TW I'],
                        ['kejadianTw2', 'TW II'],
                        ['kejadianTw3', 'TW III'],
                        ['kejadianTw4', 'TW IV'],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="block">
                        <span className="text-xs text-slate-600">{label}</span>
                        <input
                          type="number"
                          min={0}
                          value={draft[field]}
                          onChange={(e) => update(field, Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-2 text-sm font-mono tabular-nums focus:border-slate-900 focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer actions */}
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            {!isNew && onDelete ? (
              confirmDelete ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(draft.id)}
                    className="px-3 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus Risiko
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0f3d6e] rounded-md hover:bg-[#0c3159] transition-colors whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                {isNew ? 'Simpan Risiko' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
