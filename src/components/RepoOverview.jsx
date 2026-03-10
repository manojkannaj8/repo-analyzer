import { useEffect, useState } from 'react';
import { Star, GitFork, Code, Calendar, Download } from 'lucide-react';

function AnimatedNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime;
    const duration = 1500; // ms
    const target = parseInt(value, 10);
    if (isNaN(target)) return;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      
      if (progress < duration) {
        setDisplayValue(Math.floor((progress / duration) * target));
        requestAnimationFrame(animate);
      } else {
        setDisplayValue(target);
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return <span>{displayValue.toLocaleString()}</span>;
}

export function RepoOverview({ info, fullData }) {
  if (!info) return null;

  const handleExport = () => {
    if (!fullData) return;
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${info.name || 'repo'}-analysis.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const dateStr = new Date(info.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="w-full glass-card rounded-2xl p-6 md:p-8 fade-in-up border-green-accent/20 relative overflow-hidden group">
      {/* Subtle background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-green-accent/10 blur-[80px] rounded-full group-hover:bg-green-accent/20 transition-all duration-700 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-4 flex-1">
          <div>
            <h2 className="text-3xl font-extrabold font-sans text-white mb-2 tracking-tight">
              {info.name}
            </h2>
            <p className="text-gray-400 font-mono text-sm leading-relaxed max-w-2xl">
              {info.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm font-mono pt-4 sm:pr-8">
            <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10 glass-card-hover">
              <Star className="w-4 h-4 text-[#e3b341]" />
              <span className="text-gray-200 font-bold"><AnimatedNumber value={info.stars} /></span>
            </div>
            
            <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10 glass-card-hover">
              <GitFork className="w-4 h-4 text-cyan-accent" />
              <span className="text-gray-200 font-bold"><AnimatedNumber value={info.forks} /></span>
            </div>
            
            <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10 glass-card-hover">
              <Code className="w-4 h-4 text-green-accent" />
              <span className="text-gray-200">{info.language || 'Mixed'}</span>
            </div>
            
            <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-lg border border-white/10 glass-card-hover">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-gray-300">Created: {dateStr}</span>
            </div>
          </div>
        </div>

        {/* Export Button */}
        <div className="mt-4 md:mt-0 md:absolute md:top-6 md:right-8 z-20">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 bg-cyan-accent/10 hover:bg-cyan-accent/20 text-cyan-accent px-4 py-2 rounded-lg border border-cyan-accent/30 transition-all font-mono text-sm shadow-[0_0_10px_rgba(0,217,255,0.1)] hover:shadow-[0_0_15px_rgba(0,217,255,0.3)] w-full justify-center md:w-auto"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>
    </div>
  );
}
