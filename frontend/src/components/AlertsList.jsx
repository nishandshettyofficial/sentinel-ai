import React, { useState } from 'react';
import { 
  AlertCircle, 
  Clock, 
  ShieldX, 
  Terminal, 
  ArrowUpRight, 
  Info, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Filter,
  Eye,
  X,
  FileCode2,
  ExternalLink,
  ShieldAlert,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { updateAlertStatus, promoteAlertToIncident } from '../services/api';

export default function AlertsList({ alerts = [], onAlertUpdated, onNavigateTab }) {
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isPromoting, setIsPromoting] = useState(false);
  const [showPromoteForm, setShowPromoteForm] = useState(false);
  const [promotedIncident, setPromotedIncident] = useState(null);
  const [promotionError, setPromotionError] = useState('');
  const [promoteForm, setPromoteForm] = useState({
    assigned_analyst: 'Security Lead',
    severity_override: '',
    summary_override: ''
  });

  const getSeverityStyle = (sev) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-950/80 text-rose-300 border-rose-500/40';
      case 'HIGH':
        return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
      case 'MEDIUM':
        return 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'NEW':
        return 'bg-rose-950/60 text-rose-300 border-rose-500/30';
      case 'INVESTIGATING':
        return 'bg-amber-950/60 text-amber-300 border-amber-500/30';
      case 'RESOLVED':
        return 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30';
      case 'DISMISSED':
        return 'bg-slate-800 text-slate-300 border-slate-700';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const handleStatusChange = async (alertId, newStatus) => {
    setIsUpdating(true);
    try {
      const updated = await updateAlertStatus(alertId, newStatus);
      if (selectedAlert && selectedAlert.id === alertId) {
        setSelectedAlert(updated);
      }
      if (onAlertUpdated) {
        onAlertUpdated();
      }
    } catch (err) {
      console.error('Failed to update alert triage status:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleOpenPromote = (alert) => {
    setSelectedAlert(alert);
    setPromotedIncident(null);
    setPromotionError('');
    setPromoteForm({
      assigned_analyst: 'Security Lead',
      severity_override: alert.severity || 'MEDIUM',
      summary_override: alert.description || `Escalated alert: ${alert.title}`
    });
    setShowPromoteForm(true);
  };

  const handleExecutePromote = async () => {
    if (!selectedAlert) return;
    setIsPromoting(true);
    setPromotionError('');
    try {
      const incident = await promoteAlertToIncident({
        alert_id: selectedAlert.id,
        assigned_analyst: promoteForm.assigned_analyst,
        severity_override: promoteForm.severity_override,
        summary_override: promoteForm.summary_override
      });
      setPromotedIncident(incident);
      setShowPromoteForm(false);
      setSelectedAlert(prev => prev ? { ...prev, status: 'INVESTIGATING' } : null);
      if (onAlertUpdated) {
        onAlertUpdated();
      }
    } catch (err) {
      setPromotionError(err.message || 'Failed to promote alert to incident');
    } finally {
      setIsPromoting(false);
    }
  };

  const filteredAlerts = alerts.filter((al) => {
    if (severityFilter === 'ALL') return true;
    return al.severity === severityFilter;
  });

  return (
    <div className="space-y-3">
      {/* Filter Tabs */}
      <div className="flex items-center justify-between pb-1 border-b border-slate-800 text-[11px] font-mono">
        <div className="flex items-center space-x-1">
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
            <button
              type="button"
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-2 py-0.5 rounded transition-colors duration-150 ${
                severityFilter === sev
                  ? 'bg-slate-800 text-cyan-300 font-bold border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
        <span className="text-slate-400 text-[10px]">
          {filteredAlerts.length} / {alerts.length}
        </span>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="p-8 text-center text-xs font-mono text-slate-400 border border-dashed border-slate-800 rounded-xl">
          NO UNRESOLVED SECURITY ALERTS MATCHING FILTER
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950/60 max-h-[460px] overflow-y-auto">
          {filteredAlerts.map((alert) => (
            <div 
              key={alert.id}
              className="p-3.5 hover:bg-slate-900/80 transition-colors duration-150 flex flex-col justify-between space-y-2.5 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start space-x-2.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 mt-0.5 ${getSeverityStyle(alert.severity)}`}>
                    {alert.severity}
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedAlert(alert)}
                      className="text-left text-xs font-semibold text-slate-100 hover:text-cyan-300 transition-colors duration-150 leading-snug"
                    >
                      {alert.title}
                    </button>
                    <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
                      {alert.description}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getStatusBadge(alert.status)}`}>
                    {alert.status}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-500/20">
                    UNCONFIRMED
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-300">
                <div className="flex items-center space-x-3">
                  <span className="text-cyan-400 flex items-center space-x-1">
                    <Terminal className="w-3 h-3" />
                    <span>{alert.rule_name}</span>
                  </span>
                  {alert.source_ip && (
                    <span>SRC: <span className="text-slate-100">{alert.source_ip}</span></span>
                  )}
                  {alert.target_user && (
                    <span>TGT: <span className="text-slate-100">{alert.target_user}</span></span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1 text-slate-300">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <button
                    type="button"
                    title="Promote to Incident"
                    onClick={() => handleOpenPromote(alert)}
                    className="px-2 py-0.5 rounded bg-rose-950/50 hover:bg-rose-900/80 border border-rose-500/30 text-rose-300 hover:text-white transition-colors duration-150 flex items-center space-x-1 text-[10px] font-mono"
                  >
                    <ShieldAlert className="w-3 h-3 text-rose-400" />
                    <span className="hidden sm:inline">Promote</span>
                  </button>
                  <button
                    type="button"
                    title="Inspect Alert"
                    onClick={() => setSelectedAlert(alert)}
                    className="p-1 rounded text-slate-300 hover:text-cyan-400 transition-colors duration-150"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Forensic Evidence Detail Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-lg p-6 space-y-5 text-xs text-slate-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="space-y-1.5">
                <div className="flex items-center space-x-2">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${getSeverityStyle(selectedAlert.severity)}`}>
                    {selectedAlert.severity}
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getStatusBadge(selectedAlert.status)}`}>
                    STATUS: {selectedAlert.status}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400">
                    ID #{selectedAlert.id}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white leading-snug">
                  {selectedAlert.title}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setSelectedAlert(null);
                  setShowPromoteForm(false);
                  setPromotedIncident(null);
                  setPromotionError('');
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors duration-150"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Promoted Incident Success Notice */}
            {promotedIncident && (
              <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 text-cyan-100 flex items-center justify-between gap-3">
                <div className="flex items-center space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <p className="font-bold text-xs text-white">Escalated to Security Incident #{promotedIncident.id}</p>
                    <p className="text-[11px] text-cyan-200">{promotedIncident.title} • Severity: {promotedIncident.severity}</p>
                  </div>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAlert(null);
                      setShowPromoteForm(false);
                      setPromotedIncident(null);
                      onNavigateTab('incidents');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[11px] font-bold flex items-center space-x-1.5 transition-colors duration-150 shrink-0"
                  >
                    <span>View in Incidents</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Promote to Incident Form */}
            {showPromoteForm && (
              <div className="p-4 rounded-xl bg-slate-950/90 border border-rose-500/40 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold text-rose-300 font-mono flex items-center space-x-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>PROMOTE ALERT TO SECURITY INCIDENT (SEV 1 - 4)</span>
                  </h4>
                  <button 
                    type="button"
                    onClick={() => setShowPromoteForm(false)}
                    className="text-slate-400 hover:text-slate-200 text-xs font-mono"
                  >
                    Cancel
                  </button>
                </div>

                {promotionError && (
                  <div className="p-2.5 rounded-lg bg-rose-950/80 border border-rose-500/50 text-rose-300 text-[11px] font-mono">
                    {promotionError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Incident Severity</label>
                    <select
                      value={promoteForm.severity_override}
                      onChange={(e) => setPromoteForm({ ...promoteForm, severity_override: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 font-mono"
                    >
                      <option value="CRITICAL">CRITICAL (Immediate Containment)</option>
                      <option value="HIGH">HIGH (Urgent Investigation)</option>
                      <option value="MEDIUM">MEDIUM (Standard Escalation)</option>
                      <option value="LOW">LOW (Informational Incident)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Assigned SOC Lead</label>
                    <input
                      type="text"
                      value={promoteForm.assigned_analyst}
                      onChange={(e) => setPromoteForm({ ...promoteForm, assigned_analyst: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 font-mono"
                      placeholder="e.g. Lead Analyst, SecOps Team"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Incident Executive Brief / Summary</label>
                  <textarea
                    rows={2}
                    value={promoteForm.summary_override}
                    onChange={(e) => setPromoteForm({ ...promoteForm, summary_override: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                    placeholder="Brief description of incident context and immediate escalation reason..."
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-1 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setShowPromoteForm(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isPromoting}
                    onClick={handleExecutePromote}
                    className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold transition-colors duration-150 flex items-center space-x-1.5"
                  >
                    {isPromoting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                        <span>Escalating Alert...</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Confirm Incident Promotion</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Non-Definitive Anomaly Warning Banner */}
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[11px] leading-relaxed flex items-start space-x-3">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-300 uppercase tracking-wide text-[10px] font-mono mb-0.5">
                  Unconfirmed Behavioral Anomaly • SOC Triage Required
                </p>
                <p className="text-slate-300">
                  {selectedAlert.evidence?.disclaimer || "Alert represents a detected behavioral anomaly and must be investigated before confirming as malicious."}
                </p>
              </div>
            </div>

            {/* Alert Metadata Grid */}
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 font-mono text-[11px]">
              <div className="p-3">
                <span className="text-slate-300 block text-[10px]">CORRELATION RULE</span>
                <span className="text-cyan-400 font-semibold truncate block mt-0.5">{selectedAlert.rule_name}</span>
              </div>
              <div className="p-3">
                <span className="text-slate-300 block text-[10px]">SOURCE IP</span>
                <span className="text-slate-100 font-semibold block mt-0.5">{selectedAlert.source_ip || 'Internal / N/A'}</span>
              </div>
              <div className="p-3">
                <span className="text-slate-300 block text-[10px]">TARGET ACCOUNT</span>
                <span className="text-slate-100 font-semibold block mt-0.5">{selectedAlert.target_user || 'Multiple / System'}</span>
              </div>
              <div className="p-3">
                <span className="text-slate-300 block text-[10px]">TIMESTAMP</span>
                <span className="text-slate-100 block mt-0.5">{new Date(selectedAlert.created_at).toLocaleString()}</span>
              </div>
            </div>

            {/* Description */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className="text-slate-300 font-mono text-[10px] font-bold uppercase tracking-wider">
                Observation Narrative
              </span>
              <p className="text-xs text-slate-100 leading-relaxed">
                {selectedAlert.description}
              </p>
            </div>

            {/* Forensic Evidence Detail Breakdown */}
            {selectedAlert.evidence && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <span className="text-cyan-400 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1.5">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Forensic Telemetry Evidence</span>
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                  {Object.entries(selectedAlert.evidence).map(([key, val]) => {
                    if (key === 'disclaimer' || key === 'recommendation') return null;
                    return (
                      <div key={key} className="p-2 rounded bg-slate-900 border border-slate-800/60 flex items-start justify-between gap-2">
                        <span className="text-slate-400 uppercase text-[10px]">{key.replace(/_/g, ' ')}:</span>
                        <span className="text-slate-200 text-right truncate font-medium">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {selectedAlert.evidence.recommendation && (
                  <div className="mt-3 p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-cyan-200 text-[11px]">
                    <span className="font-bold block text-cyan-400 mb-0.5 text-[10px] uppercase font-mono">
                      Recommended SOC Response:
                    </span>
                    {selectedAlert.evidence.recommendation}
                  </div>
                )}
              </div>
            )}

            {/* Triage Status Actions */}
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={isUpdating || isPromoting}
                  onClick={() => {
                    setShowPromoteForm(prev => !prev);
                    setPromotedIncident(null);
                    setPromotionError('');
                    setPromoteForm({
                      assigned_analyst: 'Security Lead',
                      severity_override: selectedAlert.severity || 'MEDIUM',
                      summary_override: selectedAlert.description || `Escalated alert: ${selectedAlert.title}`
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-500/40 transition-colors duration-150 flex items-center space-x-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                  <span>Promote to Incident</span>
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-mono text-slate-400 mr-1">
                  Status:
                </span>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange(selectedAlert.id, 'INVESTIGATING')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors duration-150 ${
                    selectedAlert.status === 'INVESTIGATING'
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                  }`}
                >
                  Investigate
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange(selectedAlert.id, 'RESOLVED')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors duration-150 ${
                    selectedAlert.status === 'RESOLVED'
                      ? 'bg-cyan-600 text-white font-bold'
                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
                  }`}
                >
                  Resolve
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusChange(selectedAlert.id, 'DISMISSED')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors duration-150 ${
                    selectedAlert.status === 'DISMISSED'
                      ? 'bg-slate-600 text-white font-bold'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
