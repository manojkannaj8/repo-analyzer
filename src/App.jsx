import { useAnalysis } from './hooks/useAnalysis';
import { RepoInput } from './components/RepoInput';
import { RepoOverview } from './components/RepoOverview';
import { TabNav } from './components/TabNav';
import { LoadingState } from './components/LoadingState';
import { MergeSortVisualizer } from './components/MergeSortVisualizer';
import { AlertCircle, ArrowLeft } from 'lucide-react';

const BACKGROUND_SHAPES = [
  { id: 1, type: 'cube', size: '100px', left: '10%', duration: '25s', delay: '0s', rx: '360deg', ry: '720deg', rz: '180deg', rotDur: '15s' },
  { id: 2, type: 'tetra', size: '90px', left: '25%', duration: '30s', delay: '-5s', rx: '-360deg', ry: '360deg', rz: '0deg', rotDur: '20s' },
  { id: 3, type: 'orb', size: '150px', left: '40%', duration: '35s', delay: '-12s', rotDur: '4s' },
  { id: 4, type: 'cube', size: '120px', left: '60%', duration: '40s', delay: '-20s', rx: '720deg', ry: '-360deg', rz: '360deg', rotDur: '25s' },
  { id: 5, type: 'tetra', size: '80px', left: '75%', duration: '28s', delay: '-8s', rx: '360deg', ry: '180deg', rz: '-360deg', rotDur: '18s' },
  { id: 6, type: 'orb', size: '200px', left: '85%', duration: '45s', delay: '-25s', rotDur: '6s' },
  { id: 7, type: 'cube', size: '85px', left: '15%', duration: '32s', delay: '-15s', rx: '-180deg', ry: '-720deg', rz: '360deg', rotDur: '22s' },
  { id: 8, type: 'tetra', size: '105px', left: '50%', duration: '38s', delay: '-2s', rx: '360deg', ry: '360deg', rz: '360deg', rotDur: '30s' },
  { id: 9, type: 'cube', size: '140px', left: '80%', duration: '35s', delay: '-10s', rx: '360deg', ry: '-180deg', rz: '720deg', rotDur: '20s' },
  { id: 10, type: 'tetra', size: '110px', left: '35%', duration: '42s', delay: '-18s', rx: '-720deg', ry: '360deg', rz: '-360deg', rotDur: '28s' },
  { id: 11, type: 'orb', size: '130px', left: '5%', duration: '28s', delay: '-4s', rotDur: '5s' },
  { id: 12, type: 'cube', size: '95px', left: '45%', duration: '30s', delay: '-22s', rx: '180deg', ry: '360deg', rz: '-720deg', rotDur: '16s' },
  { id: 13, type: 'tetra', size: '130px', left: '65%', duration: '45s', delay: '-7s', rx: '-360deg', ry: '-360deg', rz: '180deg', rotDur: '24s' },
  { id: 14, type: 'cube', size: '75px', left: '90%', duration: '26s', delay: '-14s', rx: '360deg', ry: '360deg', rz: '360deg', rotDur: '12s' },
  { id: 15, type: 'orb', size: '250px', left: '20%', duration: '50s', delay: '-30s', rotDur: '8s' },
  { id: 16, type: 'tetra', size: '85px', left: '55%', duration: '33s', delay: '-11s', rx: '360deg', ry: '-720deg', rz: '180deg', rotDur: '19s' },
  { id: 17, type: 'cube', size: '110px', left: '30%', duration: '48s', delay: '-16s', rx: '180deg', ry: '-360deg', rz: '360deg', rotDur: '27s' },
  { id: 18, type: 'orb', size: '160px', left: '70%', duration: '36s', delay: '-8s', rotDur: '7s' },
  { id: 19, type: 'cube', size: '130px', left: '5%', duration: '55s', delay: '-40s', rx: '-360deg', ry: '180deg', rz: '-360deg', rotDur: '35s' },
  { id: 20, type: 'tetra', size: '120px', left: '95%', duration: '40s', delay: '-2s', rx: '720deg', ry: '360deg', rz: '180deg', rotDur: '22s' },
];

function App() {
  const { status, progressStep, data, error, analyzeRepo, resetAnalysis } = useAnalysis();

  return (
    <div className="min-h-screen bg-navy-bg relative w-full selection:bg-cyan-accent selection:text-navy-bg font-sans">
      {/* 1. Animated Dot Grid */}
      <div className="fixed inset-0 bg-dot-grid opacity-30 animate-grid pointer-events-none z-0" />
      
      {/* 2. Floating 3D Geometric Shapes */}
      <div className="shape-scene">
        {BACKGROUND_SHAPES.map((shape) => (
          <div
            key={shape.id}
            className="shape-wrapper"
            style={{
              left: shape.left,
              '--duration': shape.duration,
              '--delay': shape.delay,
            }}
          >
            {shape.type === 'cube' && (
              <div 
                className="shape-cube"
                style={{ 
                  '--size': shape.size, 
                  '--rx': shape.rx, 
                  '--ry': shape.ry, 
                  '--rz': shape.rz, 
                  '--rot-duration': shape.rotDur 
                }}
              >
                <div className="cube-face" />
                <div className="cube-face" />
                <div className="cube-face" />
                <div className="cube-face" />
                <div className="cube-face" />
                <div className="cube-face" />
              </div>
            )}
            {shape.type === 'tetra' && (
              <div 
                className="shape-tetra"
                style={{ 
                  '--size': shape.size, 
                  '--rx': shape.rx, 
                  '--ry': shape.ry, 
                  '--rz': shape.rz, 
                  '--rot-duration': shape.rotDur 
                }}
              >
                <div className="tetra-face" />
                <div className="tetra-face" />
                <div className="tetra-face" />
              </div>
            )}
            {shape.type === 'orb' && (
              <div 
                className="shape-orb"
                style={{ 
                  '--size': shape.size, 
                  '--rot-duration': shape.rotDur 
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* 3. Scan Line Effect */}
      <div className="scanline" />

      {/* 4. Corner Decorations */}
      <div className="fixed top-6 left-6 w-16 h-16 border-t-2 border-l-2 border-cyan-accent/20 pointer-events-none z-0" />
      <div className="fixed bottom-6 right-6 w-16 h-16 border-b-2 border-r-2 border-cyan-accent/20 pointer-events-none z-0" />

      {/* 5. Radial Glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-[radial-gradient(circle,rgba(0,217,255,0.04)_0%,transparent_70%)] pointer-events-none z-0" />

      {/* Top ambient glow */}
      <div className="absolute top-0 inset-x-0 h-[500px] bg-linear-to-b from-cyan-accent/5 to-transparent pointer-events-none z-0" />

      <main className="relative z-10 container mx-auto px-4 py-12 md:py-24 min-h-screen flex flex-col">
        {status === 'idle' && (
          <div className="flex-1 flex items-center justify-center -mt-20">
            <RepoInput onAnalyze={analyzeRepo} isLoading={false} />
          </div>
        )}

        {status === 'loading' && (
          <div className="flex-1 w-full max-w-6xl mx-auto flex flex-col pt-8">
            <RepoInput onAnalyze={analyzeRepo} isLoading={true} />
            <LoadingState step={progressStep} />
          </div>
        )}

        {status === 'error' && (
          <div className="flex-1 w-full max-w-3xl mx-auto flex flex-col items-center justify-center gap-6 mt-12 fade-in-up">
            <div className="p-4 rounded-full bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-12 h-12 text-red-500" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">Analysis Failed</h2>
              <p className="text-red-400 font-mono text-sm max-w-lg">{error}</p>
            </div>
            <button 
              onClick={resetAnalysis}
              className="mt-4 px-6 py-2 flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white font-mono transition-all glass-card-hover"
            >
              <ArrowLeft className="w-4 h-4" /> Try another repository
            </button>
          </div>
        )}

        {status === 'success' && data && (
          <div className="w-full max-w-6xl mx-auto space-y-8 fade-in-up">
            <div className="flex items-center justify-between mb-8">
              <button 
                onClick={resetAnalysis}
                className="group flex items-center gap-2 text-cyan-accent font-mono text-sm hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> 
                Analyze new repository
              </button>
            </div>

            {data.repo_info?.warning && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 px-4 py-3 rounded-xl flex items-start gap-3 text-sm font-mono mb-6 fade-in-up">
                <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <p>{data.repo_info.warning}</p>
              </div>
            )}
            
            <RepoOverview info={data.repo_info} fullData={data} />
            
            <div className="mt-8 pt-8 border-t border-white/10">
              <TabNav data={data} />
            </div>

            <MergeSortVisualizer data={data} />
          </div>
        )}
      </main>

      <footer className="w-full py-8 text-center text-gray-500 font-mono text-sm border-t border-white/5 relative z-10 bg-navy-bg/50 backdrop-blur-md">
        Powered by Claude + GitHub API | Sorted with Merge Sort
      </footer>
    </div>
  );
}

export default App;
