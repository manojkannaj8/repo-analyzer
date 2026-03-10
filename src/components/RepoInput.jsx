import { useState } from 'react';
import { Search, Github, Key, ChevronDown, ChevronUp } from 'lucide-react';

export function RepoInput({ onAnalyze, isLoading }) {
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (url.trim()) {
      onAnalyze(url.trim(), token.trim());
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-8 fade-in-up">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-cyan-accent/10 mb-2 border border-cyan-accent/20">
          <Github className="w-8 h-8 text-cyan-accent" />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold font-sans text-transparent bg-clip-text bg-linear-to-r from-white via-cyan-100 to-cyan-400">
          AI Repository Explorer
        </h1>
        <p className="text-gray-400 font-mono text-sm">Deep inspection & complexity scoring of any codebase.</p>
      </div>

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-500 group-focus-within:text-cyan-accent transition-colors" />
          </div>
          <input
            type="text"
            className="w-full pl-12 pr-32 py-4 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-accent/50 focus:border-transparent text-white placeholder-gray-500 font-mono transition-all glass-card-hover"
            placeholder="Paste GitHub repo URL (e.g. facebook/react)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isLoading}
            required
          />
          <button
            type="submit"
            disabled={isLoading || !url.trim()}
            className="absolute inset-y-2 right-2 px-6 bg-cyan-accent hover:bg-cyan-accent/80 text-navy-bg font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_15px_rgba(0,217,255,0.4)]"
          >
            Analyze
          </button>
        </div>

        <div className="flex flex-col items-end">
          <button
            type="button"
            onClick={() => setShowToken(!showToken)}
            className="text-xs text-cyan-accent/70 hover:text-cyan-accent font-mono flex items-center gap-1 transition-colors"
          >
            <Key className="w-3 h-3" />
            {showToken ? 'Hide GitHub Token' : 'Add GitHub Token (Optional)'}
            {showToken ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          
          {showToken && (
            <div className="mt-2 w-full sm:w-2/3 ml-auto relative animate-in slide-in-from-top-2 duration-200">
              <input
                type="password"
                className="w-full pl-4 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-accent/50 text-white placeholder-gray-500 font-mono text-sm"
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                disabled={isLoading}
              />
              <p className="text-[10px] text-gray-500 mt-1 text-right">Increases API rate limit.</p>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
