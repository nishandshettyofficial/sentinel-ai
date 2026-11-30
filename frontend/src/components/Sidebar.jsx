import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Globe2,
  Bot,
  AlertTriangle,
  PlaySquare,
  FileSpreadsheet
} from 'lucide-react';

const NAVIGATION_ITEMS = [
  { id: 'dashboard', name: 'Overview', icon: LayoutDashboard },
  { id: 'logs', name: 'Log Analyzer', icon: FileText },
  { id: 'threats', name: 'Threat Intel', icon: Globe2 },
  { id: 'ai', name: 'AI Analyst', icon: Bot },
  { id: 'incidents', name: 'Incidents', icon: AlertTriangle },
  { id: 'stageshow', name: 'StageShow Sim', icon: PlaySquare },
  { id: 'reports', name: 'Reports', icon: FileSpreadsheet }
];

export default function Sidebar({ currentTab, onSelectTab, systemStatus, systemHealth }) {
  const dbEngine = systemHealth?.database?.engine || 'sqlite';
  const dbLatency = systemHealth?.database?.latency_ms ?? 0;
  const rulesCount = systemHealth?.detection_engine?.rules_count ?? 7;

  return (
    <aside className="w-56 border-r border-neutral-800 bg-neutral-950 flex flex-col justify-between py-5 px-3 shrink-0 hidden md:flex">
      <nav className="space-y-0.5">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = item.icon;
          const isSelected = currentTab === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors duration-150 ${
                isSelected
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isSelected ? 'text-cyan-400' : 'text-neutral-400'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet System Footer */}
      <div className="border-t border-neutral-800 pt-4 px-2 space-y-2 text-[11px] text-neutral-400">
        <div className="flex items-center justify-between">
          <span>Status</span>
          <span className={systemStatus === 'OPERATIONAL' ? 'text-cyan-400' : 'text-amber-400'}>
            {systemStatus || 'ONLINE'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Rules</span>
          <span className="font-mono tabular-nums text-neutral-200">{rulesCount} active</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Storage</span>
          <span className="font-mono tabular-nums text-neutral-300 uppercase">
            {dbEngine} · {dbLatency}ms
          </span>
        </div>
      </div>
    </aside>
  );
}
