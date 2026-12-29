import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  LayoutDashboard,
  Grid3X3,
  TableProperties,
  ClipboardCheck,
  Building2,
  BookOpen,
  FileSpreadsheet,
  Menu,
  X,
  ShieldCheck,
  Plus,
  Users,
  LogOut,
} from 'lucide-react';
import initialDataRaw from './data/initialRiskData.json';
import type { NavTab, RiskItem, RiskWorkbookDataset, ScopeMode, UnitProfile } from './types/risk';
import { ADMIN_EMAIL, INITIAL_USERS, ROLE_LABELS, type AppUser } from './types/auth';
import { recalculateRiskScores } from './lib/riskMatrix';
import type { ParsedWorkbookResult } from './lib/excelUtils';
import { BerandaView } from './components/BerandaView';
import { DashboardView } from './components/DashboardView';
import { PetaRisikoView } from './components/PetaRisikoView';
import { RegisterView, type RegisterFilterPreset } from './components/RegisterView';
import { PemantauanView } from './components/PemantauanView';
import { KonteksUnitView } from './components/KonteksUnitView';
import { KriteriaView } from './components/KriteriaView';
import { ImportExportView } from './components/ImportExportView';
import { UsersRolesView } from './components/UsersRolesView';
import { LoginView } from './components/LoginView';
import { UnitSelectView } from './components/UnitSelectView';
import { RiskDetailDrawer, type DrawerSection } from './components/RiskDetailDrawer';

const STORAGE_KEY = 'sistem_mr_dataset_v1';
const USERS_STORAGE_KEY = 'sistem_mr_users_v1';
const CURRENT_USER_STORAGE_KEY = 'sistem_mr_current_user_v1';
const initialDataset = initialDataRaw as RiskWorkbookDataset;

function loadStoredDataset(): RiskWorkbookDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.units) && Array.isArray(parsed.risks) && parsed.units.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors and fall back to bundled dataset
  }
  return initialDataset;
}

function loadStoredUsers(): AppUser[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hasAdmin = parsed.some(
          (u: AppUser) => u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
        );
        const normalized = parsed.map((u: AppUser) =>
          u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
            ? { ...u, role: 'admin' as const, unitId: null }
            : u.role === 'admin'
            ? { ...u, role: 'atasan' as const }
            : u
        );
        return hasAdmin ? normalized : [INITIAL_USERS[0], ...normalized];
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_USERS;
}

function loadStoredCurrentUserId(): string | null {
  try {
    return localStorage.getItem(CURRENT_USER_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'peta', label: 'Peta Risiko 5×5', icon: Grid3X3 },
  { id: 'register', label: 'Register & Analisis', icon: TableProperties },
  { id: 'pemantauan', label: 'Pemantauan RTP', icon: ClipboardCheck },
  { id: 'konteks', label: 'Unit & Konteks', icon: Building2 },
  { id: 'kriteria', label: 'Kriteria & Matriks', icon: BookOpen },
  { id: 'import-export', label: 'Import & Export', icon: FileSpreadsheet },
  { id: 'users', label: 'Kelola Role', icon: Users },
];

const PAGE_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  beranda: {
    title: 'Beranda',
    subtitle: 'Pusat pintasan ke seluruh modul dan register risiko tiap bagian & cabang.',
  },
  dashboard: {
    title: 'Ringkasan Eksekutif',
    subtitle: 'Gambaran menyeluruh profil risiko, prioritas mitigasi, dan realisasi pengendalian.',
  },
  peta: {
    title: 'Peta Risiko 5×5',
    subtitle: 'Matriks non-perkalian untuk memantau pergeseran Inherent, Residual, dan Treated Risk.',
  },
  register: {
    title: 'Register & Analisis Risiko',
    subtitle: 'Identifikasi, penilaian skor otomatis, serta rencana tindak pengendalian (RTP).',
  },
  pemantauan: {
    title: 'Pemantauan Pengendalian',
    subtitle: 'Pelacakan realisasi RTP dan pencatatan kejadian risiko Triwulan I–IV.',
  },
  konteks: {
    title: 'Unit & Penetapan Konteks',
    subtitle: 'Profil pemilik risiko, sasaran strategis, pemangku kepentingan, dan jadwal pelaporan.',
  },
  kriteria: {
    title: 'Kriteria & Referensi Matriks',
    subtitle: 'Standar penilaian Dampak (1a), Probabilitas (1b), Matriks 5×5 (1c), dan Peringkat (1d).',
  },
  'import-export': {
    title: 'Import & Export Excel',
    subtitle: 'Tambahkan data dari file Excel baru atau unduh laporan konsolidasi.',
  },
  users: {
    title: 'Kelola Pengguna & Role',
    subtitle: 'Tentukan peran dan akses bagian atau cabang setiap akun pengguna.',
  },
};

export default function App() {
  const [dataset, setDataset] = useState<RiskWorkbookDataset>(loadStoredDataset);
  const [users, setUsers] = useState<AppUser[]>(loadStoredUsers);
  const [currentUserId, setCurrentUserId] = useState<string | null>(loadStoredCurrentUserId);
  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [scope, setScope] = useState<ScopeMode>('unique');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskItem | null>(null);
  const [drawerSection, setDrawerSection] = useState<DrawerSection>('identifikasi');
  const [isNewRisk, setIsNewRisk] = useState(false);

  const openRiskDrawer = (risk: RiskItem, section: DrawerSection = 'identifikasi') => {
    setIsNewRisk(false);
    setDrawerSection(section);
    setEditingRisk(risk);
  };
  const [registerPreset, setRegisterPreset] = useState<RegisterFilterPreset | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const isAdmin =
    currentUser?.role === 'admin' &&
    currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const isUnitRole = currentUser?.role === 'unit';
  const assignedUnit = useMemo(
    () =>
      isUnitRole && currentUser?.unitId
        ? dataset.units.find((u) => u.id === currentUser.unitId) || null
        : null,
    [isUnitRole, currentUser?.unitId, dataset.units]
  );

  const effectiveScope: ScopeMode =
    isUnitRole && currentUser?.unitId ? currentUser.unitId : scope;

  const visibleUnits = useMemo(
    () => (isUnitRole && assignedUnit ? [assignedUnit] : dataset.units),
    [isUnitRole, assignedUnit, dataset.units]
  );

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.id === 'users') return isAdmin;
        if (item.id === 'import-export') return !isUnitRole;
        return true;
      }),
    [isAdmin, isUnitRole]
  );

  const effectiveTab: NavTab =
    (activeTab === 'users' && !isAdmin) || (activeTab === 'import-export' && isUnitRole)
      ? 'beranda'
      : activeTab;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // ignore quota errors
    }
  }, [dataset]);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch {
      // ignore quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(CURRENT_USER_STORAGE_KEY, currentUserId);
      } else {
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const uniqueUnitIds = useMemo(
    () => new Set(dataset.units.filter((u) => !u.isDuplicateTemplate).map((u) => u.id)),
    [dataset.units]
  );

  const scopedRisks = useMemo(() => {
    if (effectiveScope === 'all') return dataset.risks;
    if (effectiveScope === 'unique') return dataset.risks.filter((r) => uniqueUnitIds.has(r.unitId));
    return dataset.risks.filter((r) => r.unitId === effectiveScope);
  }, [dataset.risks, effectiveScope, uniqueUnitIds]);

  const scopeLabel = useMemo(() => {
    if (isUnitRole && assignedUnit) return assignedUnit.shortName;
    if (effectiveScope === 'unique') return `${uniqueUnitIds.size} unit aktif`;
    if (effectiveScope === 'all') return `Semua ${dataset.units.length} unit`;
    return dataset.units.find((u) => u.id === effectiveScope)?.shortName || 'Unit';
  }, [isUnitRole, assignedUnit, effectiveScope, uniqueUnitIds.size, dataset.units]);

  const handleSignInExisting = (user: AppUser) => {
    setCurrentUserId(user.id);
    setActiveTab('beranda');
    setRegisterPreset(null);
    setScope(user.role === 'unit' && user.unitId ? user.unitId : 'unique');
    setToast(`Masuk sebagai ${user.name}.`);
  };

  const handleSignInNewEmail = (name: string, email: string) => {
    const newUser: AppUser = {
      id: `user-${Date.now()}`,
      name,
      email,
      role: 'unit',
      unitId: null,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    setActiveTab('beranda');
    setRegisterPreset(null);
  };

  const handlePickUnit = (unitId: string) => {
    if (!currentUser) return;
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, unitId } : u)));
    setScope(unitId);
    setActiveTab('beranda');
    const unitName = dataset.units.find((u) => u.id === unitId)?.shortName || 'unit';
    setToast(`Masuk ke dashboard ${unitName}.`);
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setMobileMenuOpen(false);
    setEditingRisk(null);
    setIsNewRisk(false);
    setRegisterPreset(null);
  };

  const handleAddUser = (payload: Omit<AppUser, 'id' | 'createdAt'>) => {
    const exists = users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      setToast('Email tersebut sudah terdaftar.');
      return;
    }
    const safeRole = payload.role === 'admin' ? 'unit' : payload.role;
    const nextUser: AppUser = {
      ...payload,
      role: safeRole,
      unitId: safeRole === 'unit' ? payload.unitId : null,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setUsers((prev) => [...prev, nextUser]);
    setToast(`Akun ${nextUser.email} ditambahkan.`);
  };

  const handleUpdateUser = (userId: string, patch: Partial<AppUser>) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const isPrimary = u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        if (isPrimary) return u;
        const safeRole = patch.role === 'admin' ? u.role : (patch.role ?? u.role);
        return {
          ...u,
          ...patch,
          role: safeRole,
          unitId: safeRole === 'unit' ? (patch.unitId !== undefined ? patch.unitId : u.unitId) : null,
        };
      })
    );
    setToast('Perubahan akses pengguna disimpan.');
  };

  const handleDeleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    setToast(`Akun ${target.email} dihapus.`);
  };

  const handleSaveRisk = (risk: RiskItem, isNew: boolean) => {
    const clean = recalculateRiskScores(risk);
    setDataset((prev) => {
      const nextRisks = isNew
        ? [clean, ...prev.risks]
        : prev.risks.map((item) => (item.id === clean.id ? clean : item));
      const nextUnits = prev.units.map((u) => {
        if (u.id === clean.unitId) {
          return {
            ...u,
            isDuplicateTemplate: false,
            riskCount: nextRisks.filter((r) => r.unitId === u.id).length,
          };
        }
        return u;
      });
      return { ...prev, units: nextUnits, risks: nextRisks };
    });
    setEditingRisk(null);
    setIsNewRisk(false);
    setToast(isNew ? `Risiko ${clean.code} berhasil ditambahkan.` : `Perubahan pada ${clean.code} disimpan.`);
  };

  const handleDeleteRisk = (riskId: string) => {
    setDataset((prev) => {
      const nextRisks = prev.risks.filter((r) => r.id !== riskId);
      const nextUnits = prev.units.map((u) => ({
        ...u,
        riskCount: nextRisks.filter((r) => r.unitId === u.id).length,
      }));
      return { ...prev, units: nextUnits, risks: nextRisks };
    });
    setEditingRisk(null);
    setToast('Risiko berhasil dihapus.');
  };

  const handleQuickUpdateRisk = (riskId: string, patch: Partial<RiskItem>) => {
    setDataset((prev) => ({
      ...prev,
      risks: prev.risks.map((r) => (r.id === riskId ? { ...r, ...patch } : r)),
    }));
  };

  const handleUpdateUnit = (updated: UnitProfile) => {
    setDataset((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.id === updated.id ? updated : u)),
    }));
    setToast(`Konteks unit ${updated.shortName} berhasil diperbarui.`);
  };

  const handleAddNewRisk = () => {
    const defaultUnit =
      isUnitRole && assignedUnit
        ? assignedUnit
        : effectiveScope !== 'all' && effectiveScope !== 'unique'
        ? dataset.units.find((u) => u.id === effectiveScope) || dataset.units[0]
        : dataset.units.find((u) => !u.isDuplicateTemplate) || dataset.units[0];
    const nextNum = dataset.risks.filter((r) => r.unitId === defaultUnit.id).length + 1;
    const prefix = defaultUnit.shortName
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 3) || 'MR';

    setIsNewRisk(true);
    setDrawerSection('identifikasi');
    setEditingRisk({
      id: `${defaultUnit.id}-${Date.now()}`,
      code: `R-${prefix}-${String(nextNum).padStart(2, '0')}`,
      unitId: defaultUnit.id,
      unitName: defaultUnit.shortName,
      no: nextNum,
      sasaran: '',
      indikator: '',
      kategori: 'Risiko Operasional',
      pernyataan: '',
      sebab: '',
      ucc: 'C',
      dampakKet: '',
      inhProb: 3,
      inhDampak: 3,
      inhScore: 13,
      inhLevel: 'Sedang',
      pengendalianAda: '',
      efektifitas: 'Kurang Efektif',
      resProb: 2,
      resDampak: 3,
      resScore: 11,
      resLevel: 'Rendah',
      strategi: 'Mengurangi Dampak dan Kemungkinan',
      uraianRtp: '',
      indikatorKeluaran: 'Laporan',
      jadwalRtp: 'Setiap Bulan',
      penanggungJawab: '',
      treatProb: 2,
      treatDampak: 2,
      treatScore: 6,
      treatLevel: 'Rendah',
      realisasiRtp: '',
      statusPemantauan: 'Belum Dilaporkan',
      waktuRealisasi: '',
      dokumenPendukung: '',
      kendala: '',
      kejadianTw1: 0,
      kejadianTw2: 0,
      kejadianTw3: 0,
      kejadianTw4: 0,
    });
  };

  const handleImportWorkbooks = (results: ParsedWorkbookResult[]) => {
    setDataset((prev) => {
      let nextUnits = [...prev.units];
      let nextRisks = [...prev.risks];

      for (const res of results) {
        const existsIdx = nextUnits.findIndex((u) => u.id === res.unit.id);
        if (existsIdx >= 0) {
          nextUnits[existsIdx] = res.unit;
        } else {
          nextUnits.push(res.unit);
        }
        nextRisks = nextRisks.filter((r) => r.unitId !== res.unit.id).concat(res.risks);
      }

      return {
        ...prev,
        sourceUpdatedAt: new Date().toISOString().slice(0, 10),
        units: nextUnits,
        risks: nextRisks,
      };
    });
    setToast(`${results.length} file Excel berhasil diimpor.`);
  };

  const handleResetToInitial = () => {
    localStorage.removeItem(STORAGE_KEY);
    setDataset(initialDataset);
    setScope('unique');
    setToast('Data dikembalikan ke kondisi awal.');
  };

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab !== 'register') {
      setRegisterPreset(null);
    }
  };

  // Auth Gate 1: Simulated Google Sign-In
  if (!currentUser) {
    return (
      <LoginView
        users={users}
        units={dataset.units}
        onSignInExisting={handleSignInExisting}
        onSignInNewEmail={handleSignInNewEmail}
      />
    );
  }

  // Auth Gate 2: First-time unit user picks their Bagian / Bidang / Cabang
  if (currentUser.role === 'unit' && !currentUser.unitId) {
    return (
      <UnitSelectView
        user={currentUser}
        units={dataset.units}
        onPickUnit={handlePickUnit}
        onLogout={handleLogout}
      />
    );
  }

  const pageMeta = PAGE_TITLES[effectiveTab];

  return (
    <div className="min-h-screen bg-[#f3f6fb] flex">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-[#0b1f3a] via-[#0e2849] to-[#08172b] text-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigate('beranda')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-white rounded"
          >
            <span className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5" />
            </span>
            <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap block">
              Manajemen Risiko
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white lg:hidden"
            aria-label="Tutup navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300/85 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/10 text-xs text-slate-300/85 space-y-3">
          <div className="min-w-0">
            <div className="text-white font-semibold truncate">{currentUser.name}</div>
            <div className="text-[11px] text-sky-200/80 truncate mt-0.5">
              {ROLE_LABELS[currentUser.role]}
              {isUnitRole && assignedUnit ? ` · ${assignedUnit.shortName}` : ''}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {currentUser.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar / Ganti Akun
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top Bar (Clean 3-zone contract) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate whitespace-nowrap">
                {pageMeta.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAddNewRisk}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f3d6e] rounded-lg hover:bg-[#0c3159] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Risiko
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1440px] w-full mx-auto">
          {/* Workspace Context Header & Scope Selector */}
          {effectiveTab !== 'beranda' && (
            <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
                  {pageMeta.title}
                </h1>
                <p className="text-sm text-slate-500 mt-1">{pageMeta.subtitle}</p>
              </div>

              {effectiveTab !== 'konteks' &&
                effectiveTab !== 'kriteria' &&
                effectiveTab !== 'import-export' &&
                effectiveTab !== 'users' && (
                  isUnitRole ? (
                    <div className="text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2 shrink-0 whitespace-nowrap">
                      Unit: <span className="text-slate-900 font-semibold">{assignedUnit?.shortName || '-'}</span>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 text-xs shrink-0 no-print">
                      <span className="text-slate-500 font-medium whitespace-nowrap">Cakupan Data:</span>
                      <select
                        value={effectiveScope}
                        onChange={(e) => setScope(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0f3d6e] focus:outline-none min-w-[210px]"
                      >
                        <option value="unique">Konsolidasi ({uniqueUnitIds.size} Unit)</option>
                        <option value="all">Semua Unit ({dataset.units.length})</option>
                        <optgroup label="Per Bagian / Cabang">
                          {dataset.units.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.shortName} ({u.riskCount})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </label>
                  )
                )}
            </div>
          )}

          {effectiveTab === 'beranda' && (
            <BerandaView
              scopedRisks={scopedRisks}
              scopeLabel={scopeLabel}
              onNavigate={handleNavigate}
              onJumpToRegister={(opts) => {
                setRegisterPreset({
                  colMode: opts?.mode === 'analisis' ? 'analisis' : opts?.mode === 'evaluasi' ? 'evaluasi' : 'ringkas',
                });
                setActiveTab('register');
              }}
              onSelectRisk={openRiskDrawer}
              onQuickUpdateRisk={(riskId, patch) => {
                handleQuickUpdateRisk(riskId, patch);
                if (patch.statusPemantauan === 'Dilaksanakan') {
                  setToast('Progres ditandai selesai.');
                } else if (patch.statusPemantauan) {
                  setToast(`Status diubah ke ${patch.statusPemantauan}.`);
                }
              }}
            />
          )}

          {effectiveTab === 'dashboard' && (
            <DashboardView
              units={visibleUnits}
              scopedRisks={scopedRisks}
              allRisks={isUnitRole ? scopedRisks : dataset.risks}
              scope={effectiveScope}
              onSelectRisk={openRiskDrawer}
              onNavigate={handleNavigate}
              onJumpToRegister={(preset) => {
                setRegisterPreset(preset || null);
                setActiveTab('register');
              }}
            />
          )}

          {effectiveTab === 'peta' && (
            <PetaRisikoView
              scopedRisks={scopedRisks}
              onSelectRisk={openRiskDrawer}
            />
          )}

          {effectiveTab === 'register' && (
            <RegisterView
              units={visibleUnits}
              scopedRisks={scopedRisks}
              filterPreset={registerPreset}
              onClearPreset={() => setRegisterPreset(null)}
              onSelectRisk={openRiskDrawer}
              onAddRisk={handleAddNewRisk}
              onDeleteRisk={handleDeleteRisk}
            />
          )}

          {effectiveTab === 'pemantauan' && (
            <PemantauanView
              scopedRisks={scopedRisks}
              onQuickUpdateRisk={handleQuickUpdateRisk}
              onSelectRisk={openRiskDrawer}
              onAddRisk={handleAddNewRisk}
            />
          )}

          {effectiveTab === 'konteks' && (
            <KonteksUnitView
              units={visibleUnits}
              allRisks={isUnitRole ? scopedRisks : dataset.risks}
              onUpdateUnit={handleUpdateUnit}
              onSelectUnitScope={(unitId) => {
                if (!isUnitRole) setScope(unitId);
                setActiveTab('register');
              }}
            />
          )}

          {effectiveTab === 'kriteria' && <KriteriaView />}

          {effectiveTab === 'import-export' && !isUnitRole && (
            <ImportExportView
              units={dataset.units}
              allRisks={dataset.risks}
              onImportWorkbooks={handleImportWorkbooks}
              onResetToInitial={handleResetToInitial}
              onRestoreJson={(units, risks) => {
                setDataset({ ...dataset, units, risks });
                setToast('Data berhasil dipulihkan dari backup JSON.');
              }}
            />
          )}

          {effectiveTab === 'users' && isAdmin && (
            <UsersRolesView
              users={users}
              units={dataset.units}
              onUpdateUser={handleUpdateUser}
              onAddUser={handleAddUser}
              onDeleteUser={handleDeleteUser}
            />
          )}
        </main>
      </div>

      {/* Risk Detail & Edit Slide-over Drawer */}
      <RiskDetailDrawer
        risk={editingRisk}
        isNew={isNewRisk}
        initialSection={drawerSection}
        units={visibleUnits}
        onClose={() => {
          setEditingRisk(null);
          setIsNewRisk(false);
        }}
        onSave={handleSaveRisk}
        onDelete={handleDeleteRisk}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
