import { cn } from '../lib/utils';
import { Terminal, Database, Code2, Server } from 'lucide-react';

export function SkeletonCard({ className }) {
  return (
    <div className={cn("glass-card p-6 rounded-xl animate-pulse flex flex-col gap-4", className)}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-cyan-accent/10" />
        <div className="h-5 w-1/3 bg-white/10 rounded" />
      </div>
      <div className="space-y-2 mt-2">
        <div className="h-4 w-full bg-white/5 rounded" />
        <div className="h-4 w-5/6 bg-white/5 rounded" />
        <div className="h-4 w-4/6 bg-white/5 rounded" />
      </div>
    </div>
  );
}

export function LoadingState({ step }) {
  const steps = [
    { label: "Cloning repository metadata...", icon: Terminal },
    { label: "Parsing dependency manifests...", icon: Database },
    { label: "Running complexity analysis...", icon: Code2 },
    { label: "Aggregating module metrics...", icon: Server },
  ];

  const currentStepInfo = steps[Math.min(step, steps.length - 1)];
  const Icon = currentStepInfo.icon;

  return (
    <div className="w-full max-w-4xl mx-auto mt-12 space-y-8 fade-in-up">
      <div className="flex flex-col items-center justify-center p-12 glass-card rounded-2xl border-cyan-accent/30 text-center relative overflow-hidden">
        {/* Animated background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-cyan-accent/20 blur-[100px] rounded-full animate-pulse-slow" />
        
        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="p-4 rounded-2xl bg-cyan-accent/10 border border-cyan-accent/20">
            <Icon className="w-10 h-10 text-cyan-accent animate-bounce" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold font-sans text-white">Analysis in Progress</h3>
            <p className="terminal-text text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-accent animate-pulse" />
              {currentStepInfo.label}
            </p>
          </div>

          <div className="w-full max-w-md h-2 bg-white/5 rounded-full overflow-hidden mt-4">
            <div 
              className="h-full bg-linear-to-r from-cyan-accent to-green-accent transition-all duration-500 ease-out"
              style={{ width: `${Math.min(((step + 1) / steps.length) * 100, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-50">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard className="hidden lg:flex" />
      </div>
    </div>
  );
}
