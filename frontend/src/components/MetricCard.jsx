import React from 'react';

export default function MetricCard({ title, value, subtitle, icon: Icon, color = 'cyan', change, trend = 'up' }) {
  const colorMap = {
    cyan: {
      border: 'border-slate-800 hover:border-cyan-500/40',
      text: 'text-cyan-400',
      bgIcon: 'bg-cyan-500/10 text-cyan-400'
    },
    rose: {
      border: 'border-slate-800 hover:border-rose-500/40',
      text: 'text-rose-400',
      bgIcon: 'bg-rose-500/10 text-rose-400'
    },
    amber: {
      border: 'border-slate-800 hover:border-amber-500/40',
      text: 'text-amber-400',
      bgIcon: 'bg-amber-500/10 text-amber-400'
    },
    emerald: {
      border: 'border-slate-800 hover:border-cyan-500/40',
      text: 'text-cyan-400',
      bgIcon: 'bg-cyan-500/10 text-cyan-400'
    },
    purple: {
      border: 'border-slate-800 hover:border-slate-600',
      text: 'text-slate-300',
      bgIcon: 'bg-slate-800 text-slate-300'
    }
  };

  const scheme = colorMap[color] || colorMap.cyan;

  return (
    <div className={`relative p-4 rounded-xl bg-slate-900/90 border ${scheme.border} transition-colors duration-150`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-slate-300 tracking-wider uppercase">{title}</span>
        <div className={`p-2 rounded-lg ${scheme.bgIcon}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline space-x-2">
        <span className="text-2xl font-bold font-mono text-white tracking-tight">{value}</span>
        {change && (
          <span className={`text-[11px] font-mono font-medium ${
            trend === 'up' ? 'text-rose-400' : 'text-cyan-400'
          }`}>
            {change}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1 text-[11px] text-slate-400 leading-tight">
          {subtitle}
        </p>
      )}
    </div>
  );
}
