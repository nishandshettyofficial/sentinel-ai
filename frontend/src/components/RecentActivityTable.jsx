import React, { useState } from 'react';
import { Search } from 'lucide-react';

export default function RecentActivityTable({ activities = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const filtered = activities.filter((item) => {
    const matchesSearch =
      (item.source_ip && item.source_ip.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.user_identity && item.user_identity.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.event_type && item.event_type.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.action && item.action.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusText = (status) => {
    switch (status) {
      case 'SUCCESS':
        return <span className="text-cyan-400">Allow</span>;
      case 'BLOCKED':
        return <span className="text-rose-400">Blocked</span>;
      default:
        return <span className="text-amber-400">Fail</span>;
    }
  };

  const getSeverityText = (sev) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="text-rose-400 font-semibold">Critical</span>;
      case 'HIGH':
        return <span className="text-amber-400 font-semibold">High</span>;
      case 'MEDIUM':
        return <span className="text-cyan-400">Medium</span>;
      default:
        return <span className="text-neutral-400">Low</span>;
    }
  };

  return (
    <div className="space-y-3">
      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Filter IP, user, event..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-400 focus:outline-none focus:border-cyan-500/50"
          />
        </div>

        <div className="flex items-center space-x-1 self-end sm:self-auto text-xs">
          {['ALL', 'SUCCESS', 'BLOCKED', 'FAILURE'].map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors duration-150 ${
                filterStatus === st
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'SUCCESS' ? 'Allow' : st === 'BLOCKED' ? 'Blocked' : 'Fail'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border-t border-neutral-800">
        <table className="w-full text-left text-xs">
          <thead className="text-neutral-400 border-b border-neutral-800">
            <tr>
              <th className="py-2.5 pr-3 font-medium">Time</th>
              <th className="py-2.5 px-3 font-medium">Event</th>
              <th className="py-2.5 px-3 font-medium">Action</th>
              <th className="py-2.5 px-3 font-medium">Source IP</th>
              <th className="py-2.5 px-3 font-medium">Identity</th>
              <th className="py-2.5 px-3 font-medium">Severity</th>
              <th className="py-2.5 pl-3 font-medium text-right">Verdict</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/80">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-neutral-400 text-xs">
                  No matching security events found.
                </td>
              </tr>
            ) : (
              filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-neutral-800/40 transition-colors duration-150">
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-neutral-400">
                    {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-neutral-100">
                    {ev.event_type}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-300">
                    {ev.action}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-neutral-200">
                    {ev.source_ip}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-300">
                    {ev.user_identity || '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    {getSeverityText(ev.severity)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-medium">
                    {getStatusText(ev.status)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
