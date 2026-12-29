import * as XLSX from 'xlsx';
import type { RiskItem, UnitProfile, MonitoringStatus } from '../types/risk';
import { calcRiskLevel, calcRiskScore, RISK_MATRIX } from './riskMatrix';

function toInt1to5(val: unknown): number {
  const n = Math.round(Number(String(val ?? '').replace(',', '.')));
  return n >= 1 && n <= 5 ? n : 0;
}

function toNum(val: unknown): number {
  const n = Math.round(Number(String(val ?? '').replace(',', '.')));
  return Number.isFinite(n) ? n : 0;
}

function str(val: unknown): string {
  return String(val ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function isIndexRow(row: unknown[]): boolean {
  let numCount = 0;
  for (let i = 1; i <= 8; i++) {
    if (/^\d+$/.test(str(row[i]))) numCount++;
  }
  return numCount >= 5;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/aplikasi\s*mr/gi, '')
    .replace(/\.xlsx?$/gi, '')
    .replace(/\bfix\b/gi, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unit-baru';
}

function formatUnitShortName(fileName: string): string {
  const cleaned = fileName
    .replace(/aplikasi\s*mr/gi, '')
    .replace(/\.xlsx?$/gi, '')
    .replace(/\bfix\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Unit Baru';
  return cleaned
    .toLowerCase()
    .split(' ')
    .map((w) => {
      if (['spi', 'pka', 'dan'].includes(w)) {
        return w === 'dan' ? '&' : w.toUpperCase();
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function detectMonitoringStatus(raw: string): MonitoringStatus {
  if (!raw) return 'Belum Dilaporkan';
  const low = raw.toLowerCase();
  if (low.includes('tidak dilaksanakan')) return 'Tidak Dilaksanakan';
  if (low.includes('sebagian') || low.includes('proses')) return 'Sebagian';
  return 'Dilaksanakan';
}

export interface ParsedWorkbookResult {
  unit: UnitProfile;
  risks: RiskItem[];
  fileName: string;
  warnings: string[];
}

export async function parseExcelWorkbook(file: File): Promise<ParsedWorkbookResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const warnings: string[] = [];

  const findSheet = (keywords: string[]) =>
    wb.SheetNames.find((n) => keywords.some((k) => n.toLowerCase().includes(k)));

  const ctxName = findSheet(['penetapan konteks', 'konteks']);
  const s2Name = findSheet(['identifikasi risiko', 'identifikasi']);
  const s3Name = findSheet(['analisis risiko', 'analisis']);
  const s4Name = findSheet(['evaluasi risiko', 'evaluasi']);
  const s5Name = findSheet(['pematauan', 'pemantauan']);
  const s6Name = findSheet(['pelaporan']);

  if (!s2Name) {
    throw new Error(`Sheet "2. Identifikasi Risiko" tidak ditemukan pada ${file.name}.`);
  }

  const getRows = (name?: string): unknown[][] => {
    if (!name || !wb.Sheets[name]) return [];
    return XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' }) as unknown[][];
  };

  const ctxRows = getRows(ctxName);
  const s2Rows = getRows(s2Name);
  const s3Rows = getRows(s3Name);
  const s4Rows = getRows(s4Name);
  const s5Rows = getRows(s5Name);
  const s6Rows = getRows(s6Name);

  const unitId = slugify(file.name);
  const shortName = formatUnitShortName(file.name);
  const isCabang = file.name.toLowerCase().includes('cabang');
  const isSpi = file.name.toLowerCase().includes('spi');
  const group = isCabang ? 'Cabang' : isSpi ? 'Pengawas' : 'Bagian';

  const getCtxVal = (rIdx: number) => str(ctxRows[rIdx]?.[3]).replace(/^:\s*/, '');
  const sasaranList = [];
  const stakeholders: string[] = [];
  let mode: 'sasaran' | 'stakeholder' | 'done' = 'sasaran';
  for (let i = 0; i < Math.min(ctxRows.length, 80); i++) {
    const row = ctxRows[i] || [];
    const b = str(row[1]);
    const c = str(row[2]);
    const d = str(row[3]);
    if (b.includes('Daftar Pemangku Kepentingan')) {
      mode = 'stakeholder';
      continue;
    }
    if (b.includes('Selera Risiko')) {
      mode = 'done';
      continue;
    }
    if (mode === 'sasaran' && /^\d+$/.test(b) && c) {
      sasaranList.push({ no: Number(b), sasaran: c, indikator: d });
    } else if (mode === 'stakeholder' && /^\d+$/.test(b) && c) {
      stakeholders.push(c);
    }
  }

  // Sheet 2: Identifikasi Risiko (0-indexed: B=1, C=2, D=3, E=4, F=5, G=6, H=7, I=8)
  const s2Items = [];
  for (let i = 10; i < Math.min(s2Rows.length, 300); i++) {
    const r = s2Rows[i] || [];
    if (isIndexRow(r)) continue;
    const pernyataan = str(r[5]);
    if (!pernyataan) continue;
    s2Items.push({
      sasaran: str(r[2]),
      indikator: str(r[3]),
      kategori: str(r[4]) || 'Risiko Operasional',
      pernyataan,
      sebab: str(r[6]),
      ucc: (str(r[7]).toUpperCase().startsWith('U') ? 'UC' : 'C') as 'C' | 'UC',
      dampakKet: str(r[8]),
    });
  }

  if (s2Items.length === 0) {
    warnings.push('Tidak ditemukan baris pernyataan risiko yang terisi.');
  }

  // Sheet 3: Analisis Risiko (J=9, K=10, N=13, O=14, P=15, Q=16)
  const s3ByStmt = new Map<string, Record<string, string | number>>();
  const s3List: Record<string, string | number>[] = [];
  for (let i = 11; i < Math.min(s3Rows.length, 300); i++) {
    const r = s3Rows[i] || [];
    if (isIndexRow(r)) continue;
    const pernyataan = str(r[5]);
    if (!pernyataan) continue;
    const entry = {
      inhDampak: toInt1to5(r[9]),
      inhProb: toInt1to5(r[10]),
      pengendalianAda: str(r[13]),
      efektifitas: str(r[14]),
      resProb: toInt1to5(r[15]),
      resDampak: toInt1to5(r[16]),
    };
    s3ByStmt.set(pernyataan.toLowerCase(), entry);
    s3List.push(entry);
  }

  // Sheet 4: Evaluasi Risiko (M=12, N=13, O=14, P=15, Q=16, R=17, S=18)
  const s4ByStmt = new Map<string, Record<string, string | number>>();
  const s4List: Record<string, string | number>[] = [];
  for (let i = 10; i < Math.min(s4Rows.length, 300); i++) {
    const r = s4Rows[i] || [];
    if (isIndexRow(r)) continue;
    const pernyataan = str(r[5]);
    if (!pernyataan) continue;
    const entry = {
      strategi: str(r[12]),
      uraianRtp: str(r[13]),
      indikatorKeluaran: str(r[14]),
      jadwalRtp: str(r[15]),
      penanggungJawab: str(r[16]),
      treatProb: toInt1to5(r[17]),
      treatDampak: toInt1to5(r[18]),
    };
    s4ByStmt.set(pernyataan.toLowerCase(), entry);
    s4List.push(entry);
  }

  // Sheet 5: Pemantauan (C=2, D=3, E=4, F=5, G=6, H=7, I=8, J=9, K=10..N=13)
  const s5ByStmt = new Map<string, Record<string, string | number>>();
  const s5List: Record<string, string | number>[] = [];
  for (let i = 7; i < Math.min(s5Rows.length, 300); i++) {
    const r = s5Rows[i] || [];
    if (isIndexRow(r)) continue;
    const c = str(r[2]);
    if (!c || c.toLowerCase().startsWith('penjelasan') || c.toLowerCase().startsWith('catatan')) continue;
    const entry = {
      realisasiRtp: str(r[4]),
      waktuRealisasi: str(r[6]),
      dokumenPendukung: str(r[8]),
      kendala: str(r[9]),
      kejadianTw1: toNum(r[10]),
      kejadianTw2: toNum(r[11]),
      kejadianTw3: toNum(r[12]),
      kejadianTw4: toNum(r[13]),
    };
    s5ByStmt.set(c.toLowerCase(), entry);
    s5List.push(entry);
  }

  // Sheet 6: Pelaporan
  const reports = [];
  for (let i = 4; i < Math.min(s6Rows.length, 40); i++) {
    const r = s6Rows[i] || [];
    if (/^\d+$/.test(str(r[0])) && str(r[1])) {
      reports.push({
        no: Number(str(r[0])),
        dokumen: str(r[1]),
        uraian: str(r[2]),
        periode: str(r[3]),
        link: str(r[4]),
      });
    }
  }

  const codePrefix = shortName
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 3) || 'MR';

  const risks: RiskItem[] = s2Items.map((item, idx) => {
    const key = item.pernyataan.toLowerCase();
    const a = s3ByStmt.get(key) || s3List[idx] || {};
    const e = s4ByStmt.get(key) || s4List[idx] || {};
    const m = s5ByStmt.get(key) || s5List[idx] || {};

    const inhProb = Number(a.inhProb || 0);
    const inhDampak = Number(a.inhDampak || 0);
    const inhScore = calcRiskScore(inhProb, inhDampak);

    const resProb = Number(a.resProb || 0);
    const resDampak = Number(a.resDampak || 0);
    const resScore = calcRiskScore(resProb, resDampak);

    const treatProb = Number(e.treatProb || 0);
    const treatDampak = Number(e.treatDampak || 0);
    const treatScore = calcRiskScore(treatProb, treatDampak);

    const realisasiRtp = String(m.realisasiRtp || '');

    return {
      id: `${unitId}-${String(idx + 1).padStart(2, '0')}`,
      code: `R-${codePrefix}-${String(idx + 1).padStart(2, '0')}`,
      unitId,
      unitName: shortName,
      no: idx + 1,
      ...item,
      inhProb,
      inhDampak,
      inhScore,
      inhLevel: calcRiskLevel(inhScore),
      pengendalianAda: String(a.pengendalianAda || ''),
      efektifitas: String(a.efektifitas || ''),
      resProb,
      resDampak,
      resScore,
      resLevel: calcRiskLevel(resScore),
      strategi: String(e.strategi || ''),
      uraianRtp: String(e.uraianRtp || ''),
      indikatorKeluaran: String(e.indikatorKeluaran || ''),
      jadwalRtp: String(e.jadwalRtp || ''),
      penanggungJawab: String(e.penanggungJawab || ''),
      treatProb,
      treatDampak,
      treatScore,
      treatLevel: calcRiskLevel(treatScore),
      realisasiRtp,
      statusPemantauan: detectMonitoringStatus(realisasiRtp),
      waktuRealisasi: String(m.waktuRealisasi || ''),
      dokumenPendukung: String(m.dokumenPendukung || ''),
      kendala: String(m.kendala || ''),
      kejadianTw1: Number(m.kejadianTw1 || 0),
      kejadianTw2: Number(m.kejadianTw2 || 0),
      kejadianTw3: Number(m.kejadianTw3 || 0),
      kejadianTw4: Number(m.kejadianTw4 || 0),
    };
  });

  const unit: UnitProfile = {
    id: unitId,
    shortName,
    fullName: getCtxVal(2) || shortName,
    group,
    sourceFile: file.name,
    isDuplicateTemplate: false,
    pemilikRisiko: getCtxVal(2) || shortName,
    jabatanPemilik: getCtxVal(3),
    koordinator: getCtxVal(4),
    jabatanKoordinator: getCtxVal(5),
    periode: getCtxVal(6) || '2026',
    sasaranList,
    stakeholders,
    reports,
    riskCount: risks.length,
  };

  return { unit, risks, fileName: file.name, warnings };
}

export function exportRisksToExcel(
  units: UnitProfile[],
  risks: RiskItem[],
  fileName = 'Laporan_Manajemen_Risiko_Konsolidasi.xlsx'
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan Unit
  const summaryRows = units.map((u, i) => {
    const uRisks = risks.filter((r) => r.unitId === u.id);
    const countLevel = (lv: string) => uRisks.filter((r) => r.inhLevel === lv).length;
    const countRes = (lv: string) => uRisks.filter((r) => r.resLevel === lv).length;
    const done = uRisks.filter((r) => r.statusPemantauan === 'Dilaksanakan').length;
    return {
      No: i + 1,
      'Unit / Bagian / Cabang': u.shortName,
      Kelompok: u.group,
      'Pemilik Risiko': u.pemilikRisiko,
      Periode: u.periode,
      'Total Risiko': uRisks.length,
      'Inherent Ekstrim': countLevel('Ekstrim'),
      'Inherent Tinggi': countLevel('Tinggi'),
      'Inherent Sedang': countLevel('Sedang'),
      'Inherent Rendah': countLevel('Rendah'),
      'Inherent Sgt Rendah': countLevel('Sangat Rendah'),
      'Residual Ekstrim': countRes('Ekstrim'),
      'Residual Tinggi': countRes('Tinggi'),
      'RTP Dilaksanakan': done,
      'Status Data': u.isDuplicateTemplate ? 'Draf Template' : 'Aktif',
    };
  });
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Unit');

  // Sheet 2: Register & Analisis Risiko
  const registerRows = risks.map((r, i) => ({
    No: i + 1,
    Kode: r.code,
    Unit: r.unitName,
    'Sasaran Strategis': r.sasaran,
    Indikator: r.indikator,
    'Kategori Risiko': r.kategori,
    'Pernyataan Risiko': r.pernyataan,
    Penyebab: r.sebab,
    'UC/C': r.ucc,
    'Dampak (Keterangan)': r.dampakKet,
    'Inherent P': r.inhProb || '',
    'Inherent D': r.inhDampak || '',
    'Inherent Nilai': r.inhScore || '',
    'Inherent Level': r.inhLevel || '',
    'Pengendalian yang Ada': r.pengendalianAda,
    Efektifitas: r.efektifitas,
    'Residual P': r.resProb || '',
    'Residual D': r.resDampak || '',
    'Residual Nilai': r.resScore || '',
    'Residual Level': r.resLevel || '',
    'Strategi Mitigasi': r.strategi,
    'Uraian RTP': r.uraianRtp,
    'Indikator Keluaran': r.indikatorKeluaran,
    'Jadwal RTP': r.jadwalRtp,
    Penanggungjawab: r.penanggungJawab,
    'Treated P': r.treatProb || '',
    'Treated D': r.treatDampak || '',
    'Treated Nilai': r.treatScore || '',
    'Treated Level': r.treatLevel || '',
  }));
  const wsRegister = XLSX.utils.json_to_sheet(registerRows);
  XLSX.utils.book_append_sheet(wb, wsRegister, 'Register Risiko');

  // Sheet 3: Pemantauan Pengendalian
  const monitoringRows = risks.map((r, i) => ({
    No: i + 1,
    Kode: r.code,
    Unit: r.unitName,
    'Risiko Prioritas': r.pernyataan,
    'Rencana RTP': r.uraianRtp,
    'Status Realisasi': r.statusPemantauan,
    'Catatan Realisasi RTP': r.realisasiRtp,
    'Jadwal Rencana': r.jadwalRtp,
    'Waktu Realisasi': r.waktuRealisasi,
    Penanggungjawab: r.penanggungJawab,
    'Dokumen Pendukung': r.dokumenPendukung,
    Kendala: r.kendala,
    'Kejadian TW I': r.kejadianTw1,
    'Kejadian TW II': r.kejadianTw2,
    'Kejadian TW III': r.kejadianTw3,
    'Kejadian TW IV': r.kejadianTw4,
    'Total Kejadian': r.kejadianTw1 + r.kejadianTw2 + r.kejadianTw3 + r.kejadianTw4,
  }));
  const wsMonitoring = XLSX.utils.json_to_sheet(monitoringRows);
  XLSX.utils.book_append_sheet(wb, wsMonitoring, 'Pemantauan RTP');

  // Sheet 4: Matriks 5x5 Non-Perkalian
  const matrixData: (string | number)[][] = [
    ['MATRIKS ANALISIS RISIKO 5 x 5 (NON-PERKALIAN)'],
    [],
    ['Probabilitas', 'Label', 'D=1 Tidak Signifikan', 'D=2 Ringan', 'D=3 Sedang', 'D=4 Berat', 'D=5 Fatal'],
    [5, 'Sangat Sering', ...RISK_MATRIX[4]],
    [4, 'Sering', ...RISK_MATRIX[3]],
    [3, 'Sedang', ...RISK_MATRIX[2]],
    [2, 'Jarang', ...RISK_MATRIX[1]],
    [1, 'Sangat Jarang', ...RISK_MATRIX[0]],
  ];
  const wsMatrix = XLSX.utils.aoa_to_sheet(matrixData);
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'Matriks 5x5');

  XLSX.writeFile(wb, fileName);
}
