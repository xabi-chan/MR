import { useState } from 'react';
import { ShieldCheck, ArrowRight, UserPlus } from 'lucide-react';
import type { AppUser } from '../types/auth';
import { ROLE_LABELS } from '../types/auth';
import type { UnitProfile } from '../types/risk';

interface LoginViewProps {
  users: AppUser[];
  units: UnitProfile[];
  onSignInExisting: (user: AppUser) => void;
  onSignInNewEmail: (name: string, email: string) => void;
}

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function LoginView({
  users,
  units,
  onSignInExisting,
  onSignInNewEmail,
}: LoginViewProps) {
  const [showChooser, setShowChooser] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const getUnitName = (unitId: string | null) =>
    unitId ? units.find((u) => u.id === unitId)?.shortName || unitId : 'Semua Unit';

  const handleNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.trim();
    const cleanName = newName.trim() || cleanEmail.split('@')[0] || 'Pengguna Baru';
    if (!cleanEmail) return;
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail.toLowerCase());
    if (existing) {
      onSignInExisting(existing);
    } else {
      onSignInNewEmail(cleanName, cleanEmail);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1f3a] via-[#0e2d52] to-[#124e73] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-white/20 overflow-hidden">
        {/* Header */}
        <div className="px-7 pt-8 pb-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#0f3d6e] text-white flex items-center justify-center mx-auto shadow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
            Manajemen Risiko
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Masuk dengan akun Google untuk membuka dashboard sesuai bagian, cabang, atau peran Anda.
          </p>
        </div>

        {/* Body */}
        <div className="px-7 pb-8">
          {!showChooser ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowChooser(true)}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors shadow-xs"
              >
                <GoogleMark />
                <span>Masuk dengan Google</span>
              </button>
              <p className="text-center text-xs text-slate-400">
                Simulasi login Google — pilih peran atau masukkan email baru untuk mencoba alur akses.
              </p>
            </div>
          ) : !customMode ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 pb-1">
                <GoogleMark />
                <span>Pilih akun Google (Simulasi)</span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-[270px] overflow-y-auto">
                {users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onSignInExisting(u)}
                    className="w-full px-4 py-3 text-left hover:bg-sky-50/60 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{u.name}</div>
                      <div className="text-xs text-slate-500 truncate">{u.email}</div>
                      <div className="text-[11px] font-medium text-[#0f3d6e] mt-0.5">
                        {ROLE_LABELS[u.role]} · {getUnitName(u.unitId)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCustomMode(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-slate-300 text-xs font-medium text-slate-700 hover:border-[#0f3d6e] hover:text-[#0f3d6e] transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Coba sebagai akun Google baru (pilih cabang)
              </button>

              <button
                type="button"
                onClick={() => setShowChooser(false)}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-800 pt-1"
              >
                Kembali
              </button>
            </div>
          ) : (
            <form onSubmit={handleNewSubmit} className="space-y-3.5">
              <div className="text-xs font-medium text-slate-600">
                Masukkan identitas akun Google baru
              </div>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Nama Lengkap</span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Misal: Budi Santoso"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f3d6e] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Email Google</span>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f3d6e] focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCustomMode(false)}
                  className="flex-1 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#0f3d6e] hover:bg-[#0c3159] rounded-lg transition-colors"
                >
                  Lanjutkan
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
