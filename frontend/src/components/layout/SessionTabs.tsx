import { Award, FlaskConical, MessageSquareText, Radio, Users } from 'lucide-react';
import type { AppRoute, CouncilSession } from '../../types/council';

interface SessionTabsProps {
  route: AppRoute;
  session: CouncilSession;
  onNavigate: (route: AppRoute) => void;
}

export function SessionTabs({ route, session, onNavigate }: SessionTabsProps) {
  const tabs: Array<{
    id: AppRoute;
    label: string;
    icon: typeof Users;
    badge: string;
  }> = [
    {
      id: 'council',
      label: 'AI Council',
      icon: Users,
      badge: `${session.response.agents.length}`,
    },
    {
      id: 'debate',
      label: 'Debate Room',
      icon: MessageSquareText,
      badge: `${session.response.debate.length}`,
    },
    {
      id: 'verdict',
      label: 'Final Verdict',
      icon: Award,
      badge: `${session.response.verdict.overall_confidence}%`,
    },
  ];

  return (
    <div className="border-b border-slate-800/70 bg-obsidian-900/55 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
              session.source === 'demo'
                ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {session.source === 'demo' ? (
              <>
                <FlaskConical className="h-3 w-3" />
                Demo Data
              </>
            ) : (
              <>
                <Radio className="h-3 w-3" />
                Live AI
              </>
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-200 sm:text-sm">
              {session.request.decision}
            </p>
            <p className="truncate font-mono text-[10px] text-slate-500">
              session_id: {session.response.session_id}
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0" aria-label="Session views">
          {tabs.map((tab) => {
            const active = route === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-100 shadow-sm shadow-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:border-slate-700/80 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-cyan-400/20 text-cyan-200' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
