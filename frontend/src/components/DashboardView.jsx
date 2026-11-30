import React from 'react';
import { 
  ShieldAlert, 
  Activity, 
  Ban, 
  AlertTriangle, 
  TrendingUp, 
  Flame, 
  Layers,
  ArrowRight,
  Radio
} from 'lucide-react';
import MetricCard from './MetricCard';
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
  return (
    <div className="space-y-6">
      {/* Top SOC Status Header */}
      <div className="pb-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white flex items-center space-x-2">
              <span>SOC Telemetry &amp; Threat Overview</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                LIVE
              </span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Continuous event ingestion, rule evaluation, and alert correlation.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => onNavigateTab('logs')}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-medium transition-colors duration-150"
          >
            <span>INGEST LOG FILE</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Core Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Security Events"
          value={summary?.total_events ?? '...'}
          subtitle="Events recorded across monitored endpoints"
          icon={Activity}
          color="cyan"
          change="+18.4%"
          trend="up"
        />
        <MetricCard
          title="Correlated Alerts"
          value={summary?.total_alerts ?? '...'}
          subtitle="Rule matches requiring triage"
          icon={ShieldAlert}
          color="rose"
          change="+3 new"
          trend="up"
        />
        <MetricCard
          title="Open Incidents"
          value={summary?.open_incidents ?? '...'}
          subtitle="Under active investigation"
          icon={AlertTriangle}
          color="amber"
          change="1 In Progress"
          trend="up"
        />
        <MetricCard
          title="Threats Mitigated"
          value={summary?.threats_blocked ?? '...'}
          subtitle="Packets dropped & IPs rate-limited"
          icon={Ban}
          color="emerald"
          change="100% blocked"
          trend="down"
        />
      </div>

      {/* Charts & Severity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Event Volume Trend */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span>Security Event Volume &amp; Alert Frequency</span>
              </h3>
              <p className="text-[11px] text-slate-400">Timeline of incoming telemetry (Past 6 hours)</p>
            </div>
            <div className="flex items-center space-x-3 text-[11px] font-mono">
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                <span className="text-slate-300">Events</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span className="text-slate-300">Failed Logins</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                <span className="text-slate-300">Alerts</span>
              </span>
            </div>
          </div>
          <EventVolumeChart data={trends} />
        </div>

        {/* Severity Distribution */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>Severity Breakdown</span>
            </h3>
            <p className="text-[11px] text-slate-400">Categorization by threat impact rating</p>
          </div>
          <SeverityDistribution severity={summary?.severity_distribution} />
        </div>
      </div>

      {/* Alerts Feed and Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Alerts Feed */}
        <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Active Alerts Queue</span>
              </h3>
              <p className="text-[11px] text-slate-400">Prioritized triage pipeline</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {alerts.length} ALERTS
            </span>
          </div>
          <AlertsList alerts={alerts} onAlertUpdated={onRefresh} onNavigateTab={onNavigateTab} />
        </div>

        {/* Real-time Activity Stream */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>Live Security Event Stream</span>
              </h3>
              <p className="text-[11px] text-slate-400">Real-time parsed audit and authentication events</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {activities.length} LOGS
            </span>
          </div>
          <RecentActivityTable activities={activities} />
        </div>
      </div>
    </div>
  );
}
