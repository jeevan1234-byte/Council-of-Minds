import { useEffect, useState } from 'react';
import { ArrowRight, Menu, PlayCircle, X } from 'lucide-react';
import { cx } from '../../lib/council';
import { Logo } from '../ui/Logo';

const LINKS = [
  { href: '#council', label: 'The Council' },
  { href: '#process', label: 'How it works' },
  { href: '#demo', label: 'Demo' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className={cx(
        'sticky top-0 z-50 border-b transition-colors duration-300',
        scrolled || open
          ? 'border-white/[0.08] bg-night-950/80 backdrop-blur-xl'
          : 'border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#/" className="rounded-lg" aria-label="Council of Minds — home">
          <Logo />
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <a href="#/council?demo=1&autostart=1" className="btn btn-ghost btn-sm">
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            Watch Demo
          </a>
          <a href="#/council" className="btn btn-primary btn-sm">
            Convene
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-white/[0.07] bg-night-950/95 px-5 pb-5 pt-3 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[15px] font-medium text-slate-200 transition-colors hover:bg-white/[0.05]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <a
              href="#/council?demo=1&autostart=1"
              className="btn btn-ghost"
              onClick={() => setOpen(false)}
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Watch Demo
            </a>
            <a href="#/council" className="btn btn-primary" onClick={() => setOpen(false)}>
              Convene
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
