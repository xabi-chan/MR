import { Building2, ArrowRight, LogOut } from 'lucide-react';
import type { AppUser } from '../types/auth';
import type { UnitProfile } from '../types/risk';

interface UnitSelectViewProps {
  user: AppUser;
  units: UnitProfile[];
  onPickUnit: (unitId: string) => void;
  onLogout: () => void;
}

export function UnitSelectView({ user, units, onPickUnit, onLogout }: UnitSelectViewProps) {
  const groups = Array.from(new Set(units.map((u) => u.group)));

  return (
    <div className="min-h-screen bg-[#f3f6fb] flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-3xl w-full mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#0f3d6e]">
              Halo, {user.name} · {user.email}
            </div>
            <h1 className="mt-1 text-xl font-semibold text-slate-900">
              Pilih Bagian, Bidang, atau Cabang Anda
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Pilihan ini akan membuka dashboard khusus unit tersebut. Admin dapat mengubah peran atau unit Anda kapan saja.
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>

        <div className="p-6 space-y-6">
          {groups.map((grp) => {
            const groupUnits = units.filter((u) => u.group === grp);
            return (
              <div key={grp}>
                <h2 className="text-xs font-semibold text-slate-500 mb-2.5">{grp}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {groupUnits.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onPickUnit(u.id)}
                      className="group text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#0f3d6e] hover:bg-sky-50/50 transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-sky-100 text-slate-600 group-hover:text-[#0f3d6e] flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {u.shortName}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#0f3d6e] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
