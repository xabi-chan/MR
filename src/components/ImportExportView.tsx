import { useRef, useState } from 'react';
import { Upload, Download, RotateCcw, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';
import type { RiskItem, UnitProfile } from '../types/risk';
import { exportRisksToExcel, parseExcelWorkbook, type ParsedWorkbookResult } from '../lib/excelUtils';

interface ImportExportViewProps {
  units: UnitProfile[];
  allRisks: RiskItem[];
  onImportWorkbooks: (results: ParsedWorkbookResult[]) => void;
  onResetToInitial: () => void;
  onRestoreJson: (units: UnitProfile[], risks: RiskItem[]) => void;
}

export function ImportExportView({
  units,
  allRisks,
  onImportWorkbooks,
  onResetToInitial,
  onRestoreJson,
}: ImportExportViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [logs, setLogs] = useState<{ file: string; ok: boolean; msg: string }[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImporting(true);
    const results: ParsedWorkbookResult[] = [];
    const nextLogs: { file: string; ok: boolean; msg: string }[] = [];

    for (const file of Array.from(fileList)) {
      if (!/\.xlsx?$/i.test(file.name)) {
        nextLogs.push({ file: file.name, ok: false, msg: 'Bukan file Excel (.xlsx / .xls).' });
        continue;
      }
      try {
        const parsed = await parseExcelWorkbook(file);
        results.push(parsed);
        nextLogs.push({
          file: file.name,
          ok: true,
          msg: `Berhasil membaca ${parsed.risks.length} risiko untuk unit "${parsed.unit.shortName}".`,
        });
      } catch (err) {
        nextLogs.push({
          file: file.name,
          ok: false,
          msg: err instanceof Error ? err.message : 'Gagal membaca file Excel.',
        });
      }
    }

    if (results.length > 0) {
      onImportWorkbooks(results);
    }
    setLogs(nextLogs);
    setImporting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExportUnique = () => {
    const activeUnits = units.filter((u) => !u.isDuplicateTemplate);
    const activeIds = new Set(activeUnits.map((u) => u.id));
    const activeRisks = allRisks.filter((r) => activeIds.has(r.unitId));
    exportRisksToExcel(activeUnits, activeRisks, 'Laporan_MR_Konsolidasi_Aktif.xlsx');
  };

  const handleExportAll = () => {
    exportRisksToExcel(units, allRisks, 'Laporan_MR_Seluruh_14_Unit.xlsx');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ units, risks: allRisks }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_manajemen_risiko_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.units) && Array.isArray(parsed.risks)) {
        onRestoreJson(parsed.units, parsed.risks);
        setLogs([{ file: file.name, ok: true, msg: `Berhasil memulihkan ${parsed.units.length} unit dan ${parsed.risks.length} risiko.` }]);
      } else {
        setLogs([{ file: file.name, ok: false, msg: 'Format backup JSON tidak valid.' }]);
      }
    } catch {
      setLogs([{ file: file.name, ok: false, msg: 'Gagal membaca file JSON.' }]);
    }
    if (jsonInputRef.current) jsonInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Multi-file Excel Importer */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Import Multi-File Excel (.xlsx)
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Seret dan lepas satu atau banyak file Excel Manajemen Risiko sekaligus. Sistem akan otomatis membaca sheet{' '}
          <span className="font-mono">01. Penetapan Konteks</span>,{' '}
          <span className="font-mono">2. Identifikasi</span>,{' '}
          <span className="font-mono">3. Analisis</span>,{' '}
          <span className="font-mono">4. Evaluasi</span>, dan{' '}
          <span className="font-mono">5. Pemantauan</span> lalu memperbarui data unit terkait.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`mt-4 border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragging ? 'border-slate-900 bg-slate-50' : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="mt-3 text-sm font-medium text-slate-800">
            {importing ? 'Sedang membaca file Excel...' : 'Tarik & lepas file .xlsx di sini'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Mendukung upload massal sekaligus untuk seluruh bagian dan cabang.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            Pilih File Excel
          </button>
        </div>

        {logs.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100 border border-slate-200 rounded-md">
            {logs.map((entry, idx) => (
              <div key={idx} className="px-4 py-2.5 flex items-start gap-2.5 text-xs">
                {entry.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-mono font-medium text-slate-900">{entry.file}</span>
                  <span className="text-slate-600 ml-2">{entry.msg}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Export Section */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Export Laporan Excel (.xlsx)</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Unduh file Excel rapi berisi 4 sheet: Ringkasan Unit, Register & Analisis Risiko,
              Pemantauan RTP Triwulanan, serta Matriks 5×5 Non-Perkalian.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportUnique}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export Konsolidasi Aktif
            </button>
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export Semua 14 Unit
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Cadangan & Pulihkan Data</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Semua perubahan disimpan otomatis di browser Anda. Anda dapat membuat salinan backup JSON
              atau mengembalikan data ke kondisi awal 15 file Excel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              Unduh Backup JSON
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              onChange={(e) => handleImportJson(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              Pulihkan JSON
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Data Awal
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetToInitial();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 whitespace-nowrap"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
