export type UserRole = 'admin' | 'atasan' | 'unit';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  unitId: string | null; // required for 'unit' role; null for global 'admin' / 'atasan'
  createdAt: string;
}

export const ADMIN_EMAIL = 'AdjiePambudhi@gmail.com';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin Utama',
  atasan: 'Atasan (Akses Global)',
  unit: 'Staf Bagian / Cabang',
};

export const INITIAL_USERS: AppUser[] = [
  {
    id: 'user-admin',
    name: 'Adjie Pambudhi',
    email: ADMIN_EMAIL,
    role: 'admin',
    unitId: null,
    createdAt: '2026-12-29',
  },
  {
    id: 'user-direktur',
    name: 'Direksi / Pimpinan',
    email: 'direksi@pdam.go.id',
    role: 'atasan',
    unitId: null,
    createdAt: '2026-12-29',
  },
  {
    id: 'user-cabang-a',
    name: 'Kepala Cabang A',
    email: 'cabang.a@pdam.go.id',
    role: 'unit',
    unitId: 'cabang-a',
    createdAt: '2026-12-29',
  },
  {
    id: 'user-keuangan',
    name: 'Staf Adm & Keuangan',
    email: 'keuangan@pdam.go.id',
    role: 'unit',
    unitId: 'adm-keuangan',
    createdAt: '2026-12-29',
  },
];
