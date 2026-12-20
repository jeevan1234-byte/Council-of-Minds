import { FlaskConical, Plus, Radio, Settings2 } from 'lucide-react';
import type { AppRoute, DataSourceMode } from '../../types/council';
import { BrandMark } from '../common/BrandMark';

interface NavbarProps {
  route: AppRoute;
  mode: DataSourceMode;
  onNavigate: (route: AppRoute) => void;
  onToggleMode: (next: DataSourceMode) => void;
  onOpenSettings: () => void;
}

export function Navbar({
  route,
  mode,
  onNavigate,
  onToggleMode,
  onOpenSettings,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/75 bg-obsidian-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <BrandMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-wide text-white sm:text-base">
                Council of Minds
              </span>
              <span className="hidden rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-widest text-cyan-300 sm:inline-block">
                v1.0
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Multi-Agent Decision Intelligence
            </p>
          </div>
        </button>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Live / Demo Toggle */}
          <div
            className="inline-flex rounded-xl border border-slate-800 bg-obsidian-900/90 p-0.5"
            role="group"
            aria-label="Data source mode"
          >
            <button
              type="button"
              onClick={() => onToggleMode('live')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition sm:px-3 ${
                mode === 'live'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Send requests to POST /api/debate"
            >
              <Radio className={`h-3.5 w-3.5 ${mode === 'live' ? 'text-cyan-300' : ''}`} />
              <span>Live</span>
              <span className="hidden sm:inline">API</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleMode('demo')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition sm:px-3 ${
                mode === 'demo'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Use clearly labelled simulated demo sessions"
            >
              <FlaskConical className={`h-3.5 w-3.5 ${mode === 'demo' ? 'text-amber-300' : ''}`} />
              <span>Demo</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-obsidian-900/80 text-slate-400 transition hover:border-slate-600 hover:text-white"
            aria-label="API configuration"
            title="Configure API endpoint & inspect contract"
          >
            <Settings2 className="h-4 w-4" />
          </button>

          {route !== 'submit' && (
            <button
              type="button"
              onClick={() => onNavigate('submit')}
              className="btn-primary !px-3.5 !py-2 !text-xs sm:!px-4 sm:!text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Session</span>
              <span className="sm:hidden">New</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
