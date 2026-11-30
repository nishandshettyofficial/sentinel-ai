import React from 'react';

export default function SeverityDistribution({ severity }) {
  const counts = severity || { critical: 0, high: 0, medium: 0, low: 0 };
  const total = counts.critical + counts.high + counts.medium + counts.low || 1;

  const items = [
    { label: 'Critical', count: counts.critical, dot: 'bg-rose-500', text: 'text-rose-400' },
    { label: 'High', count: counts.high, dot: 'bg-amber-500', text: 'text-amber-400' },
    { label: 'Medium', count: counts.medium, dot: 'bg-cyan-500', text: 'text-cyan-400' },
    { label: 'Low', count: counts.low, dot: 'bg-neutral-500', text: 'text-neutral-300' }
  ];

  return (
    <div className="space-y-5">
      {/* Stacked Proportion Bar */}
      <div className="w-full h-2 rounded-full overflow-hidden flex bg-neutral-800">
        <div
          style={{ width: `${(counts.critical / total) * 100}%` }}
          className="bg-rose-500 transition-[width] duration-300 motion-reduce:transition-none"
          title={`Critical: ${counts.critical}`}
        />
        <div
          style={{ width: `${(counts.high / total) * 100}%` }}
          className="bg-amber-500 transition-[width] duration-300 motion-reduce:transition-none"
          title={`High: ${counts.high}`}
        />
        <div
          style={{ width: `${(counts.medium / total) * 100}%` }}
          className="bg-cyan-500 transition-[width] duration-300 motion-reduce:transition-none"
          title={`Medium: ${counts.medium}`}
        />
        <div
          style={{ width: `${(counts.low / total) * 100}%` }}
          className="bg-neutral-500 transition-[width] duration-300 motion-reduce:transition-none"
          title={`Low: ${counts.low}`}
        />
      </div>

      {/* Clean Divided Rows (No Nested Cards) */}
      <div className="divide-y divide-neutral-800 border-t border-neutral-800">
        {items.map((item) => {
          const percentage = Math.round((item.count / total) * 100);
          return (
            <div key={item.label} className="py-3 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2.5">
                <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                <span className="font-medium text-neutral-200">{item.label}</span>
              </div>
              <div className="flex items-center space-x-3 font-mono tabular-nums">
                <span className="text-neutral-400">{percentage}%</span>
                <span className={`font-semibold w-8 text-right ${item.text}`}>
                  {item.count}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
