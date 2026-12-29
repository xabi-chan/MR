import { useState } from 'react';
import { UserPlus, Trash2, Shield } from 'lucide-react';
import type { AppUser, UserRole } from '../types/auth';
import { ADMIN_EMAIL, ROLE_LABELS } from '../types/auth';
import type { UnitProfile } from '../types/risk';

interface UsersRolesViewProps {
  users: AppUser[];
  units: UnitProfile[];
  onUpdateUser: (userId: string, patch: Partial<AppUser>) => void;
  onAddUser: (user: Omit<AppUser, 'id' | 'createdAt'>) => void;
  onDeleteUser: (userId: string) => void;
}

export function UsersRolesView({
  users,
  units,
  onUpdateUser,
  onAddUser,
  onDeleteUser,
}: UsersRolesViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('unit');
  const [unitId, setUnitId] = useState<string>(units[0]?.id || '');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onAddUser({
      name: name.trim() || email.trim().split('@')[0],
      email: email.trim(),
      role,
      unitId: role === 'unit' ? unitId || units[0]?.id || null : null,
    });
    setName('');
    setEmail('');
    setRole('unit');
  };

  return (
    <div className="space-y-6">
      {/* Add User Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Tambah Pengguna & Atur Role
        </h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Nama</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama pengguna"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f3d6e] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Email Google</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@gmail.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f3d6e] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#0f3d6e] focus:outline-none"
            >
              <option value="unit">Staf Bagian / Cabang</option>
              <option value="atasan">Atasan (Akses Global)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Unit / Cabang</span>
            <select
              disabled={role !== 'unit'}
              value={role === 'unit' ? unitId : ''}
              onChange={(e) => setUnitId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#0f3d6e] focus:outline-none"
            >
              {role !== 'unit' ? (
                <option value="">Semua Unit (Global)</option>
              ) : (
                units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName}
                  </option>
                ))
              )}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0f3d6e] hover:bg-[#0c3159] rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Tambah
          </button>
        </form>
      </section>

      {/* Users Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Pengguna ({users.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hanya Admin Utama yang dapat menentukan role dan akses unit setiap pengguna.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-5">Pengguna</th>
                <th className="py-2.5 px-3 w-[220px]">Role</th>
                <th className="py-2.5 px-3 w-[220px]">Akses Bagian / Cabang</th>
                <th className="py-2.5 px-5 w-[90px] text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.map((u) => {
                const isPrimaryAdmin = u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900 flex items-center gap-1.5">
                        {u.name}
                        {isPrimaryAdmin && (
                          <Shield className="w-3.5 h-3.5 text-[#0f3d6e]" aria-label="Admin Utama" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      {isPrimaryAdmin ? (
                        <span className="text-xs font-medium text-[#0f3d6e]">
                          {ROLE_LABELS.admin}
                        </span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => {
                            const nextRole = e.target.value as UserRole;
                            onUpdateUser(u.id, {
                              role: nextRole,
                              unitId:
                                nextRole === 'unit'
                                  ? u.unitId || units[0]?.id || null
                                  : null,
                            });
                          }}
                          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium bg-white focus:border-[#0f3d6e] focus:outline-none"
                        >
                          <option value="unit">Staf Bagian / Cabang</option>
                          <option value="atasan">Atasan (Akses Global)</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {u.role !== 'unit' ? (
                        <span className="text-xs text-slate-500">Semua Unit (Global)</span>
                      ) : (
                        <select
                          value={u.unitId || ''}
                          onChange={(e) => onUpdateUser(u.id, { unitId: e.target.value || null })}
                          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:border-[#0f3d6e] focus:outline-none"
                        >
                          <option value="">Belum memilih unit</option>
                          {units.map((unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.shortName}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right">
                      {isPrimaryAdmin ? (
                        <span className="text-xs text-slate-400">Tetap</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteUser(u.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          aria-label={`Hapus ${u.email}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
