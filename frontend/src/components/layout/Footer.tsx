import { BrandMark } from '../common/BrandMark';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800/70 bg-obsidian-950/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-5 w-5 opacity-85" />
          <span className="font-display font-semibold text-slate-300">Council of Minds</span>
          <span className="text-slate-700">·</span>
          <span>Multi-Agent Decision Intelligence Platform</span>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px]">
          <span>React + TypeScript + Tailwind</span>
          <span className="text-slate-700">·</span>
          <span>API: POST /api/debate</span>
        </div>
      </div>
    </footer>
  );
}
