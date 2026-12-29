import type { RiskLevel, RiskItem, MonitoringStatus } from '../types/risk';

/**
 * Official 5 x 5 Non-Perkalian Risk Analysis Matrix
 * Verified directly from Excel sheet `1c. Matriks Risiko` & formulas in `3. Analisis Risiko`.
 * Indexed by MATRIX[probabilitas - 1][dampak - 1].
 */
export const RISK_MATRIX: readonly (readonly number[])[] = [
  [1, 5, 10, 15, 20],  // Prob 1: Sangat Jarang
  [2, 6, 11, 16, 21],  // Prob 2: Jarang
  [3, 8, 13, 18, 23],  // Prob 3: Sedang
  [4, 9, 14, 19, 24],  // Prob 4: Sering
  [7, 12, 17, 22, 25], // Prob 5: Sangat Sering
];

export const PROBABILITY_LABELS: Record<number, { short: string; label: string; tunggal: string; berulang: string }> = {
  1: {
    short: 'Sangat Jarang',
    label: 'Sangat Jarang',
    tunggal: 'Kemungkinan sangat kecil terjadi (<20%)',
    berulang: 'Kemungkinan terjadi sekali dalam 10–20 tahun',
  },
  2: {
    short: 'Jarang',
    label: 'Jarang',
    tunggal: 'Kemungkinan kecil terjadi (20–40%)',
    berulang: 'Kemungkinan terjadi sekali dalam 5–10 tahun',
  },
  3: {
    short: 'Sedang',
    label: 'Moderat / Sedang',
    tunggal: 'Kemungkinan moderat terjadi (40–60%)',
    berulang: 'Kemungkinan terjadi sekali dalam 1–5 tahun',
  },
  4: {
    short: 'Sering',
    label: 'Sering',
    tunggal: 'Kemungkinan besar terjadi (60–80%)',
    berulang: 'Kemungkinan terjadi sekali dalam 1 tahun',
  },
  5: {
    short: 'Sangat Sering',
    label: 'Sangat Sering',
    tunggal: 'Hampir pasti terjadi (probabilitas >80%)',
    berulang: 'Dapat terjadi beberapa kali dalam 1 tahun',
  },
};

export const IMPACT_LABELS: Record<number, { short: string; label: string; description: string }> = {
  1: {
    short: 'Tidak Signifikan',
    label: 'Tidak Signifikan / Sangat Kecil',
    description: 'Pengaruh terhadap pencapaian tujuan tidak signifikan.',
  },
  2: {
    short: 'Ringan',
    label: 'Kurang Signifikan / Kecil',
    description: 'Pengaruh terhadap pencapaian tujuan rendah atau kurang signifikan.',
  },
  3: {
    short: 'Sedang',
    label: 'Sedang / Medium',
    description: 'Pengaruh terhadap pencapaian tujuan berada pada tingkat sedang.',
  },
  4: {
    short: 'Berat',
    label: 'Signifikan / Besar',
    description: 'Pengaruh terhadap pencapaian tujuan tinggi atau signifikan.',
  },
  5: {
    short: 'Fatal',
    label: 'Sangat Signifikan / Sangat Besar',
    description: 'Pengaruh terhadap pencapaian tujuan sangat signifikan.',
  },
};

export const RISK_LEVEL_ORDER: RiskLevel[] = [
  'Ekstrim',
  'Tinggi',
  'Sedang',
  'Rendah',
  'Sangat Rendah',
];

export const RISK_LEVEL_META: Record<
  Exclude<RiskLevel, ''>,
  {
    scoreRange: string;
    uraian: string;
    tindakan: string;
    cellBg: string;
    cellHover: string;
    cellText: string;
    textClass: string;
    softBgClass: string;
    dotColor: string;
    chartColor: string;
    excelHex: string;
  }
> = {
  Ekstrim: {
    scoreRange: '20 – 25',
    uraian: 'Prioritas Utama Ditangani',
    tindakan: 'Diperlukan tindakan segera & pemantauan pimpinan',
    cellBg: 'bg-red-600',
    cellHover: 'hover:bg-red-700',
    cellText: 'text-white',
    textClass: 'text-red-700',
    softBgClass: 'bg-red-50',
    dotColor: '#DC2626',
    chartColor: '#DC2626',
    excelHex: '#FF0000',
  },
  Tinggi: {
    scoreRange: '16 – 19',
    uraian: 'Prioritas Utama Ditangani',
    tindakan: 'Perlu rencana tindak pengendalian (RTP) terukur',
    cellBg: 'bg-amber-500',
    cellHover: 'hover:bg-amber-600',
    cellText: 'text-white',
    textClass: 'text-amber-700',
    softBgClass: 'bg-amber-50',
    dotColor: '#F59E0B',
    chartColor: '#EA580C',
    excelHex: '#FFC000',
  },
  Sedang: {
    scoreRange: '12 – 15',
    uraian: 'Ditangani setelah Prioritas Utama',
    tindakan: 'Perlu pengendalian terjadwal & pemantauan berkala',
    cellBg: 'bg-yellow-300',
    cellHover: 'hover:bg-yellow-400',
    cellText: 'text-slate-900',
    textClass: 'text-yellow-800',
    softBgClass: 'bg-yellow-50',
    dotColor: '#CA8A04',
    chartColor: '#EAB308',
    excelHex: '#FFFF00',
  },
  Rendah: {
    scoreRange: '6 – 11',
    uraian: 'Diterima',
    tindakan: 'Dikelola melalui prosedur rutin yang berlaku',
    cellBg: 'bg-emerald-500',
    cellHover: 'hover:bg-emerald-600',
    cellText: 'text-white',
    textClass: 'text-emerald-700',
    softBgClass: 'bg-emerald-50',
    dotColor: '#16A34A',
    chartColor: '#16A34A',
    excelHex: '#00B050',
  },
  'Sangat Rendah': {
    scoreRange: '1 – 5',
    uraian: 'Diterima',
    tindakan: 'Dapat diterima tanpa perlakuan tambahan',
    cellBg: 'bg-sky-500',
    cellHover: 'hover:bg-sky-600',
    cellText: 'text-white',
    textClass: 'text-sky-700',
    softBgClass: 'bg-sky-50',
    dotColor: '#0284C7',
    chartColor: '#0284C7',
    excelHex: '#00B0F0',
  },
};

export const RISK_CATEGORIES = [
  'Risiko Operasional',
  'Risiko Hukum',
  'Risiko Kebijakan',
  'Risiko Kepatuhan',
  'Risiko Reputasi',
  'Risiko Keuangan',
  'Risiko Strategis',
  'Risiko Kecurangan (Fraud)',
];

export const RISK_STRATEGIES = [
  'Mengurangi Dampak dan Kemungkinan',
  'Mengurangi Kemungkinan',
  'Mengurangi Dampak',
  'Membagi / Mentransfer Risiko',
  'Menghindari Risiko',
  'Menerima Risiko',
];

export const EFFECTIVENESS_OPTIONS = [
  'Sangat Efektif',
  'Efektif',
  'Kurang Efektif',
  'Tidak Efektif',
];

export const MONITORING_STATUS_OPTIONS: MonitoringStatus[] = [
  'Dilaksanakan',
  'Sebagian',
  'Tidak Dilaksanakan',
  'Belum Dilaporkan',
];

export function calcRiskScore(prob: number, dampak: number): number {
  const p = Math.round(Number(prob));
  const d = Math.round(Number(dampak));
  if (p >= 1 && p <= 5 && d >= 1 && d <= 5) {
    return RISK_MATRIX[p - 1][d - 1];
  }
  return 0;
}

export function calcRiskLevel(score: number): RiskLevel {
  if (score >= 20) return 'Ekstrim';
  if (score >= 16) return 'Tinggi';
  if (score >= 12) return 'Sedang';
  if (score >= 6) return 'Rendah';
  if (score >= 1) return 'Sangat Rendah';
  return '';
}

export function recalculateRiskScores(risk: RiskItem): RiskItem {
  const inhScore = calcRiskScore(risk.inhProb, risk.inhDampak);
  const resScore = calcRiskScore(risk.resProb, risk.resDampak);
  const treatScore = calcRiskScore(risk.treatProb, risk.treatDampak);
  return {
    ...risk,
    inhScore,
    inhLevel: calcRiskLevel(inhScore),
    resScore,
    resLevel: calcRiskLevel(resScore),
    treatScore,
    treatLevel: calcRiskLevel(treatScore),
  };
}

export function getStatusColorClass(status: MonitoringStatus): string {
  switch (status) {
    case 'Dilaksanakan':
      return 'text-emerald-700';
    case 'Sebagian':
      return 'text-amber-700';
    case 'Tidak Dilaksanakan':
      return 'text-red-700';
    default:
      return 'text-slate-500';
  }
}

export function getLevelTextClass(level: RiskLevel): string {
  if (!level) return 'text-slate-400';
  return RISK_LEVEL_META[level].textClass;
}
