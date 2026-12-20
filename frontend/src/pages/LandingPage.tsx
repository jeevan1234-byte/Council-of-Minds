import { useEffect } from 'react';
import { AgentShowcase } from '../components/landing/AgentShowcase';
import { CtaBand, Footer } from '../components/landing/CtaBand';
import { DemoSection } from '../components/landing/DemoSection';
import { Hero } from '../components/landing/Hero';
import { Navbar } from '../components/landing/Navbar';
import { ProcessSection, ValueSection } from '../components/landing/ProcessSection';

export function LandingPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'Council of Minds — Five Minds. One Decision.';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-night-950 text-slate-200">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <Hero />
        <ValueSection />
        <AgentShowcase />
        <ProcessSection />
        <DemoSection />
        <CtaBand />
      </main>
      <Footer />
    </div>
  );
}
