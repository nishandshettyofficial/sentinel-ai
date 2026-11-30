import React from 'react';
import { ArrowRight, PlaySquare } from 'lucide-react';
import EventVolumeChart from './EventVolumeChart';
import SeverityDistribution from './SeverityDistribution';
import AlertsList from './AlertsList';
import RecentActivityTable from './RecentActivityTable';

export default function DashboardView({
  summary,
  trends,
  activities,
  alerts,
  onNavigateTab,
  onRefresh
}) {
  const kpis = [
    {
      label: 'Total Events',
      value: summary?.total_events ?? '—',
      detail: 'Monitored endpoints'
    },
    {
      label: 'Correlated Alerts',
      value: summary?.total_alerts ?? '—',
      detail: 'Requiring triage',
      accent: 'text-rose-400'
    },
    {
      label: 'Open Incidents',
      value: summary?.open_incidents ?? '—',
      detail: 'Active investigation',
      accent: 'text-amber-400'
    },
    {
      label: 'Threats Mitigated',
      value: summary?.threats_blocked ?? '—',
      detail: 'Blocked & rate-limited',
      accent: 'text-cyan-400'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Security Overview
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Real-time event ingestion, rule evaluation, and alert correlation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('stageshow')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-700 text-xs font-medium transition-colors duration-150 self-start sm:self-auto"
          >
            <PlaySquare className="w-3.5 h-3.5 text-cyan-400" />
            <span>Launch Stage Simulator</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('logs')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors duration-150 self-start sm:self-auto"
          >
            <span>Ingest Log File</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Unified 4-Column KPI Strip (No Floating Card Bloat or Fake Deltas) */}
      <div className="rounded-lg bg-neutral-900 border border-neutral-800 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-4 sm:p-5">
            <span className="text-xs font-medium text-neutral-400 block">
              {kpi.label}
            </span>
            <div className={`text-2xl font-semibold font-mono tabular-nums mt-1.5 ${kpi.accent || 'text-white'}`}>
              {kpi.value}
            </div>
            <span className="text-[11px] text-neutral-400 mt-1 block">
              {kpi.detail}
            </span>
          </div>
        ))}
      </div>

      {/* Telemetry Surface (Integrated Panel) */}
      <section className="rounded-xl border border-neutral-800 bg-neutral-900/80 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
          <div className="lg:col-span-2 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-white">
                  Event Volume &amp; Alert Frequency
                </h2>
                <p className="text-xs text-neutral-400">
                  Incoming telemetry over the past 6 hours
                </p>
              </div>
              <div className="flex items-center space-x-4 text-xs text-neutral-300">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>Events</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>Failed Logins</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span>Alerts</span>
                </span>
              </div>
            </div>
            <EventVolumeChart data={trends} />
          </div>

          <div className="p-6 space-y-4 bg-neutral-950/40">
            <div>
              <h2 className="text-sm font-medium text-white">
                Severity Breakdown
              </h2>
              <p className="text-xs text-neutral-400">
                Distribution by threat impact rating
              </p>
            </div>
            <SeverityDistribution severity={summary?.severity_distribution} />
          </div>
        </div>
      </section>

      {/* Activity & Prioritized Triage Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl bg-neutral-900 border border-neutral-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-white">
                Active Alerts
              </h2>
              <p className="text-xs text-neutral-400">
                Prioritized triage queue
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-neutral-400">
              {alerts.length} total
            </span>
          </div>
          <AlertsList alerts={alerts} onAlertUpdated={onRefresh} onNavigateTab={onNavigateTab} />
        </div>

        <div className="lg:col-span-2 p-5 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-white">
                Recent Event Stream
              </h2>
              <p className="text-xs text-neutral-400">
                Parsed audit and authentication telemetry
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-neutral-400">
              {activities.length} events
            </span>
          </div>
          <RecentActivityTable activities={activities} />
        </div>
      </div>
    </div>
  );
}
