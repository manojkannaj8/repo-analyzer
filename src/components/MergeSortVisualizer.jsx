import { useState, useEffect, useRef } from 'react';
import { useMergeSortSteps } from '../hooks/useMergeSortSteps';
import { Play, Pause, StepForward, RotateCcw, Settings, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../lib/utils';

export function MergeSortVisualizer({ data }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [speed, setSpeed] = useState(500); // ms per step
  
  // Use file complexity scores as demo data, limit to max 30 for visualization
  const arrayData = data?.files?.slice(0, 30) || [];
  const steps = useMergeSortSteps(arrayData);
  
  const timerRef = useRef(null);

  useEffect(() => {
    if (isPlaying && currentStepIndex < steps.length - 1) {
      timerRef.current = setTimeout(() => {
        setCurrentStepIndex(prev => prev + 1);
      }, speed);
    } else if (currentStepIndex >= steps.length - 1) {
      setIsPlaying(false);
    }
    
    return () => clearTimeout(timerRef.current);
  }, [isPlaying, currentStepIndex, speed, steps.length]);

  if (!arrayData.length) return null;

  const currentStep = steps[currentStepIndex] || { array: arrayData, activeIndices: {}, phase: 'idle', description: 'Ready' };
  const maxScore = Math.max(...arrayData.map(f => f.complexity_score || 1));

  const handlePlayPause = () => {
    if (currentStepIndex >= steps.length - 1) {
      setCurrentStepIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleStep = () => {
    setIsPlaying(false);
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  return (
    <div className="w-full mt-8 fade-in-up" style={{ animationDelay: '0.4s' }}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 glass-card rounded-t-xl hover:bg-white/10 transition-colors border-b-0"
      >
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-accent animate-spin-slow" />
          <h3 className="font-sans font-bold text-lg text-white">⚙ See How Data Was Sorted (Merge Sort)</h3>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
      </button>

      {isOpen && (
        <div className="glass-card p-6 rounded-b-xl border-t border-white/10 animate-fade-in">
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            {/* Controls */}
            <div className="flex flex-col gap-4 bg-navy-bg/50 p-4 rounded-xl border border-white/5 md:w-64 shrink-0">
              <div className="flex justify-center gap-2">
                <button
                  onClick={handlePlayPause}
                  className="p-2 rounded-lg bg-cyan-accent/20 text-cyan-accent hover:bg-cyan-accent/30 transition-colors"
                  title={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleStep}
                  className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                  title="Step Forward"
                >
                  <StepForward className="w-5 h-5" />
                </button>
                <button
                  onClick={handleReset}
                  className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                  title="Reset"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono text-gray-400">
                  <span>Speed</span>
                  <span>{speed === 1000 ? 'Slow' : speed === 500 ? 'Normal' : 'Fast'}</span>
                </div>
                <input 
                  type="range" 
                  min="50" max="1000" step="50"
                  value={1050 - speed} // Invert so right is faster
                  onChange={(e) => setSpeed(1050 - parseInt(e.target.value))}
                  className="w-full accent-cyan-accent"
                />
              </div>

              <div className="mt-4 pt-4 border-t border-white/10 text-center">
                <p className="font-mono text-cyan-accent text-sm font-bold min-h-[40px] flex items-center justify-center">
                  {currentStep.description}
                </p>
                <p className="font-mono text-xs text-gray-500 mt-2">
                  Step {currentStepIndex + 1} of {steps.length}
                </p>
              </div>
            </div>

            {/* Visualization Area */}
            <div className="flex-1 flex items-end gap-1 h-64 bg-navy-bg/30 p-4 rounded-xl border border-white/5 overflow-x-auto relative min-w-0">
              {currentStep.array.map((item, idx) => {
                const isLeft = idx === currentStep.activeIndices.left;
                const isRight = idx === currentStep.activeIndices.right;
                const isComparing = currentStep.phase === 'comparing' && (isLeft || isRight);
                const isSwapping = currentStep.phase === 'swapping' && isLeft;
                const isDividing = currentStep.phase === 'dividing' && idx >= currentStep.activeIndices.left && idx <= currentStep.activeIndices.right;
                const isMerged = currentStep.phase === 'merging' && idx >= currentStep.activeIndices.left && idx <= currentStep.activeIndices.right;
                const isDone = currentStep.phase === 'done';

                const heightPercent = Math.max((item.complexity_score / maxScore) * 100, 5); // min 5% height

                return (
                  <div
                    key={`${item.path}-${idx}`}
                    className="group relative flex-1 min-w-[12px] flex flex-col justify-end"
                    style={{ height: '100%' }}
                  >
                    {/* Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-md px-2 py-1 rounded text-[10px] font-mono whitespace-nowrap z-10 pointer-events-none transition-opacity">
                      {item.complexity_score}
                    </div>
                    
                    {/* Bar */}
                    <div 
                      className={cn(
                        "w-full rounded-t-sm transition-all duration-300",
                        isComparing ? "bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.5)]" :
                        isSwapping ? "bg-green-accent shadow-[0_0_10px_rgba(57,255,20,0.5)]" :
                        isDividing ? "bg-red-500/50" :
                        isMerged ? "bg-cyan-accent/80" :
                        isDone ? "bg-green-accent/60 shadow-[0_0_15px_rgba(57,255,20,0.3)] delay-" + (idx*50) :
                        "bg-cyan-accent/30 hover:bg-cyan-accent/50"
                      )}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="flex gap-4 text-xs font-mono justify-center border-t border-white/10 pt-4">
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500/50 rounded-sm"></div> Dividing</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-400 rounded-sm"></div> Comparing</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-accent rounded-sm"></div> Placing</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 bg-cyan-accent/80 rounded-sm"></div> Merged</div>
          </div>
        </div>
      )}
    </div>
  );
}
