export type RiskLevel = 'Ekstrim' | 'Tinggi' | 'Sedang' | 'Rendah' | 'Sangat Rendah' | '';

export type MonitoringStatus =
  | 'Dilaksanakan'
  | 'Sebagian'
  | 'Tidak Dilaksanakan'
  | 'Belum Dilaporkan';

export type NavTab =
  | 'beranda'
  | 'dashboard'
  | 'peta'
  | 'register'
  | 'pemantauan'
  | 'konteks'
  | 'kriteria'
  | 'import-export'
  | 'users';

export type ScopeMode = 'unique' | 'all' | string; // 'unique' | 'all' | unitId

export interface SasaranItem {
  no: number;
  sasaran: string;
  indikator: string;
}

export interface ReportDoc {
  no: number;
  dokumen: string;
  uraian: string;
  periode: string;
  link: string;
}

export interface UnitProfile {
  id: string;
  shortName: string;
  fullName: string;
  group: 'Bagian' | 'Cabang' | 'Pengawas' | string;
  sourceFile: string;
  isDuplicateTemplate: boolean;
  pemilikRisiko: string;
  jabatanPemilik: string;
  koordinator: string;
  jabatanKoordinator: string;
  periode: string;
  sasaranList: SasaranItem[];
  stakeholders: string[];
  reports: ReportDoc[];
  riskCount: number;
}

export interface RiskItem {
  id: string;
  code: string;
  unitId: string;
  unitName: string;
  no: number;
  sasaran: string;
  indikator: string;
  kategori: string;
  pernyataan: string;
  sebab: string;
  ucc: 'C' | 'UC';
  dampakKet: string;
  // Inherent Risk
  inhProb: number;
  inhDampak: number;
  inhScore: number;
  inhLevel: RiskLevel;
  // Existing Control
  pengendalianAda: string;
  efektifitas: string;
  // Residual Risk
  resProb: number;
  resDampak: number;
  resScore: number;
  resLevel: RiskLevel;
  // Evaluasi / RTP
  strategi: string;
  uraianRtp: string;
  indikatorKeluaran: string;
  jadwalRtp: string;
  penanggungJawab: string;
  // Treated Risk
  treatProb: number;
  treatDampak: number;
  treatScore: number;
  treatLevel: RiskLevel;
  // Pemantauan
  realisasiRtp: string;
  statusPemantauan: MonitoringStatus;
  waktuRealisasi: string;
  dokumenPendukung: string;
  kendala: string;
  kejadianTw1: number;
  kejadianTw2: number;
  kejadianTw3: number;
  kejadianTw4: number;
}

export interface RiskWorkbookDataset {
  sourceUpdatedAt: string;
  totalSourceFiles: number;
  units: UnitProfile[];
  risks: RiskItem[];
}
