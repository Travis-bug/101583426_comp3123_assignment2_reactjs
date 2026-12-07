import { Link } from 'react-router-dom';
import { Activity, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useHealthStatus } from '../hooks/useEmployees';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { data: health, isError } = useHealthStatus();

  const isHealthy = !isError && health?.status === 'ok';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/employees" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30 transition group-hover:bg-indigo-500/25">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">
              StaffVault
            </span>
            <span className="ml-2 hidden rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-400 sm:inline-block">
              COMP 3123
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <div
            title={
              isHealthy
                ? `API Online • DB: ${health?.database?.name || 'connected'}`
                : 'API unreachable or degraded'
            }
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 sm:flex ${
              isHealthy
                ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25'
                : 'bg-amber-500/10 text-amber-300 ring-amber-500/25'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>{isHealthy ? 'API Healthy' : 'API Check'}</span>
          </div>

          {user && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
              <span className="font-medium text-white">{user.username}</span>
            </div>
          )}

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
