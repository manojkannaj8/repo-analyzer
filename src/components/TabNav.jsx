import { useState } from 'react';
import { cn } from '../lib/utils';
import { FileCode, PackageOpen, GitCommit, FolderTree, ArrowRight } from 'lucide-react';
import FileComplexityChart from './FileComplexityChart';
import DependencyGraph from './DependencyGraph';
import CommitHeatmap from './CommitHeatmap';
import ModuleActivityChart from './ModuleActivityChart';

// Tab Definitions
const TABS = [
  { id: 'files', label: 'Files', icon: FileCode },
  { id: 'dependencies', label: 'Dependencies', icon: PackageOpen },
  { id: 'commits', label: 'Commits', icon: GitCommit },
  { id: 'modules', label: 'Modules', icon: FolderTree },
];

export function TabNav({ data }) {
  const [activeTab, setActiveTab] = useState('files');

  return (
    <div className="w-full space-y-6 fade-in-up" style={{ animationDelay: '0.2s' }}>
      {/* Sticky Tab Bar */}
      <div className="sticky top-4 z-50 p-1.5 bg-navy-bg/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl flex items-center justify-between gap-2 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-xl font-bold font-sans text-sm transition-all duration-300 min-w-max",
                isActive
                  ? "bg-cyan-accent/10 border border-cyan-accent/30 text-cyan-accent shadow-[0_0_15px_rgba(0,217,255,0.1)]"
                  : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <Icon className={cn("w-4 h-4", isActive ? "animate-pulse" : "")} />
              {tab.label}

              {/* Badge for counts */}
              {data && (
                <span className={cn(
                  "ml-2 py-0.5 px-2 rounded-full text-[10px] font-mono",
                  isActive ? "bg-cyan-accent/20 text-cyan-100" : "bg-white/10 text-gray-400"
                )}>
                  {data[tab.id]?.length || 0}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="min-h-[500px]">
        <div key={activeTab} className="tab-content-enter">
          {activeTab === 'files' && <FileComplexityChart files={data.files} />}
          {activeTab === 'dependencies' && <DependencyGraph dependencies={data.dependencies} files={data.files} />}
          {activeTab === 'commits' && <CommitHeatmap commits={data.commits} />}
          {activeTab === 'modules' && <ModuleActivityChart modules={data.modules} />}
        </div>
      </div>
    </div>
  );
}

// Placeholder components removed since we are using D3 charts
