import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  ShieldAlert, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  User, 
  Search, 
  Filter, 
  Plus, 
  RefreshCw, 
  Kanban, 
  Table, 
  ChevronRight, 
  ChevronLeft, 
  X, 
  Trash2, 
  CheckSquare, 
  Square, 
  FileText, 
  Bot, 
  Terminal, 
  Activity, 
  Layers, 
  Sparkles, 
  Info,
  Loader2,
  ArrowRight,
  Shield,
  Eye,
  Check,
  Flame,
  FileCode2
} from 'lucide-react';
import { 
  fetchIncidents, 
  fetchIncidentSummary, 
  fetchIncidentById, 
  createIncident, 
  updateIncident, 
  deleteIncident 
} from '../services/api';

const STAGES = [
  { 
    key: 'OPEN', 
    label: 'Open / Triage', 
    color: 'border-rose-500/40 text-rose-400 bg-rose-950/20', 
    dot: 'bg-rose-500', 
    badge: 'bg-rose-950/90 text-rose-400 border-rose-500/40 glow-rose' 
  },
  { 
    key: 'INVESTIGATING', 
    label: 'Investigating', 
    color: 'border-amber-500/40 text-amber-400 bg-amber-950/20', 
    dot: 'bg-amber-500', 
    badge: 'bg-amber-950/90 text-amber-400 border-amber-500/40' 
  },
  { 
    key: 'CONTAINED', 
    label: 'Contained', 
    color: 'border-cyan-500/40 text-cyan-400 bg-cyan-950/20', 
    dot: 'bg-cyan-500', 
    badge: 'bg-cyan-950/90 text-cyan-400 border-cyan-500/40' 
  },
  { 
    key: 'RESOLVED', 
    label: 'Resolved', 
    color: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/20', 
    dot: 'bg-emerald-500', 
    badge: 'bg-emerald-950/90 text-emerald-400 border-emerald-500/40' 
  },
  { 
    key: 'CLOSED', 
    label: 'Closed', 
    color: 'border-neutral-800 text-neutral-400 bg-neutral-900/40', 
    dot: 'bg-neutral-500', 
    badge: 'bg-neutral-800 text-neutral-400 border-neutral-700' 
  }
];

const DEFAULT_REMEDIATION_STEPS = [
  { text: 'Isolate affected host and revoke active authentication sessions', completed: false },
  { text: 'Block malicious source IPs / domain indicators at firewall perimeter', completed: false },
  { text: 'Rotate affected administrative credentials, service accounts, and API tokens', completed: false },
  { text: 'Analyze SIEM audit records for lateral movement or persistence artifacts', completed: false },
  { text: 'Confirm patch remediation and verify telemetry returns to baseline', completed: false }
];

export default function IncidentManagementView({ onNavigateTab, onTelemetryUpdated }) {
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters & Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'table'

  // Detailed Drawer & Modal States
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSavingFindings, setIsSavingFindings] = useState(false);
  const [findingsSavedToast, setFindingsSavedToast] = useState(false);
  const [editableFindings, setEditableFindings] = useState('');
  const [newChecklistInput, setNewChecklistInput] = useState('');

  // Create Incident Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [newIncidentForm, setNewIncidentForm] = useState({
    title: '',
    severity: 'HIGH',
    status: 'OPEN',
    assigned_analyst: 'Security Lead',
    summary: '',
    findings: '',
    remediation_steps: [...DEFAULT_REMEDIATION_STEPS]
  });

  const normalizeStatus = (status) => {
    if (!status) return 'OPEN';
    const s = status.toUpperCase();
    if (s === 'IN_PROGRESS') return 'INVESTIGATING';
    return s;
  };

  const getSeverityStyle = (sev) => {
    switch ((sev || '').toUpperCase()) {
      case 'CRITICAL':
        return 'bg-rose-950/80 text-rose-400 border-rose-500/40 glow-rose';
      case 'HIGH':
        return 'bg-amber-950/80 text-amber-400 border-amber-500/40';
      case 'MEDIUM':
        return 'bg-cyan-950/80 text-cyan-400 border-cyan-500/40';
      default:
        return 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40';
    }
  };

  const getStatusBadge = (status) => {
    const norm = normalizeStatus(status);
    const stage = STAGES.find(s => s.key === norm);
    return stage ? stage.badge : 'bg-neutral-800 text-neutral-300 border-neutral-700';
  };

  const loadData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setIsRefreshing(true);
    setErrorMessage('');
    try {
      const [incData, sumData] = await Promise.all([
        fetchIncidents({
          page: 1,
          limit: 100,
          status: statusFilter,
          severity: severityFilter,
          search: searchQuery
        }),
        fetchIncidentSummary().catch((err) => {
          console.warn('Failed to load incident summary:', err);
          return null;
        })
      ]);

      const items = Array.isArray(incData) ? incData : (incData?.items || []);
      setIncidents(items);
      setSummary(sumData);
    } catch (err) {
      console.error('Failed to load incidents:', err);
      setErrorMessage(err.message || 'Failed to load security incidents');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [severityFilter, statusFilter]);

  // Handle open incident drawer
  const handleSelectIncident = async (incident) => {
    setSelectedIncident(incident);
    setEditableFindings(incident.findings || '');
    setFindingsSavedToast(false);
    setIsLoadingDetail(true);

    try {
      const fullDetail = await fetchIncidentById(incident.id);
      setSelectedIncident(fullDetail);
      setEditableFindings(fullDetail.findings || '');
    } catch (err) {
      console.warn('Could not fetch deep incident detail, using list item:', err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Update Status handler
  const handleStatusChange = async (incidentId, newStatus) => {
    const normStatus = normalizeStatus(newStatus);
    try {
      const updated = await updateIncident(incidentId, { status: normStatus });
      
      // Update in local incidents list
      setIncidents(prev => prev.map(inc => inc.id === incidentId ? { ...inc, status: normStatus, ...updated } : inc));
      
      // Update selected drawer if open
      if (selectedIncident && selectedIncident.id === incidentId) {
        setSelectedIncident(prev => ({ ...prev, status: normStatus, ...updated }));
      }

      // Reload summary to reflect updated counters
      fetchIncidentSummary().then(setSummary).catch(console.warn);
      if (onTelemetryUpdated) onTelemetryUpdated();
    } catch (err) {
      console.error(`Failed to update status for incident ${incidentId}:`, err);
    }
  };

  // Advance stage helper
  const handleAdvanceStage = (e, incident) => {
    e.stopPropagation();
    const current = normalizeStatus(incident.status);
    const currentIndex = STAGES.findIndex(s => s.key === current);
    if (currentIndex >= 0 && currentIndex < STAGES.length - 1) {
      const nextStage = STAGES[currentIndex + 1].key;
      handleStatusChange(incident.id, nextStage);
    }
  };

  // Regress stage helper
  const handleRegressStage = (e, incident) => {
    e.stopPropagation();
    const current = normalizeStatus(incident.status);
    const currentIndex = STAGES.findIndex(s => s.key === current);
    if (currentIndex > 0) {
      const prevStage = STAGES[currentIndex - 1].key;
      handleStatusChange(incident.id, prevStage);
    }
  };

  // Toggle checklist item
  const handleToggleChecklist = async (stepIndex) => {
    if (!selectedIncident) return;
    const currentSteps = Array.isArray(selectedIncident.remediation_steps) 
      ? [...selectedIncident.remediation_steps] 
      : [];
    
    // Normalize step object
    const target = currentSteps[stepIndex];
    if (typeof target === 'string') {
      currentSteps[stepIndex] = { text: target, completed: true };
    } else if (target && typeof target === 'object') {
      currentSteps[stepIndex] = { ...target, completed: !target.completed };
    }

    // Optimistic update
    setSelectedIncident(prev => ({ ...prev, remediation_steps: currentSteps }));

    try {
      await updateIncident(selectedIncident.id, { remediation_steps: currentSteps });
      setIncidents(prev => prev.map(inc => inc.id === selectedIncident.id ? { ...inc, remediation_steps: currentSteps } : inc));
    } catch (err) {
      console.error('Failed to update remediation step:', err);
    }
  };

  // Add checklist item
  const handleAddChecklistItem = async () => {
    const text = newChecklistInput.trim();
    if (!text || !selectedIncident) return;

    const currentSteps = Array.isArray(selectedIncident.remediation_steps) 
      ? [...selectedIncident.remediation_steps] 
      : [];
    
    const updatedSteps = [...currentSteps, { text, completed: false }];
    setNewChecklistInput('');
    setSelectedIncident(prev => ({ ...prev, remediation_steps: updatedSteps }));

    try {
      await updateIncident(selectedIncident.id, { remediation_steps: updatedSteps });
      setIncidents(prev => prev.map(inc => inc.id === selectedIncident.id ? { ...inc, remediation_steps: updatedSteps } : inc));
    } catch (err) {
      console.error('Failed to add checklist item:', err);
    }
  };

  // Save findings notes
  const handleSaveFindings = async () => {
    if (!selectedIncident) return;
    setIsSavingFindings(true);
    setFindingsSavedToast(false);
    try {
      const updated = await updateIncident(selectedIncident.id, { findings: editableFindings });
      setSelectedIncident(prev => ({ ...prev, findings: editableFindings }));
      setIncidents(prev => prev.map(inc => inc.id === selectedIncident.id ? { ...inc, findings: editableFindings } : inc));
      setFindingsSavedToast(true);
      setTimeout(() => setFindingsSavedToast(false), 3000);
    } catch (err) {
      console.error('Failed to save findings:', err);
    } finally {
      setIsSavingFindings(false);
    }
  };

  // Delete incident
  const handleDeleteIncident = async (incidentId) => {
    if (!window.confirm(`Are you sure you want to delete Incident INC-${incidentId}? This action is irreversible.`)) {
      return;
    }

    try {
      await deleteIncident(incidentId);
      setIncidents(prev => prev.filter(inc => inc.id !== incidentId));
      if (selectedIncident && selectedIncident.id === incidentId) {
        setSelectedIncident(null);
      }
      fetchIncidentSummary().then(setSummary).catch(console.warn);
      if (onTelemetryUpdated) onTelemetryUpdated();
    } catch (err) {
      alert(`Failed to delete incident: ${err.message}`);
    }
  };

  // Create Incident Submit
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newIncidentForm.title.trim()) {
      setCreateError('Incident title is required');
      return;
    }

    setIsCreating(true);
    setCreateError('');
    try {
      const payload = {
        title: newIncidentForm.title.trim(),
        severity: newIncidentForm.severity,
        status: newIncidentForm.status,
        assigned_analyst: newIncidentForm.assigned_analyst.trim() || 'Security Lead',
        summary: newIncidentForm.summary.trim() || null,
        findings: newIncidentForm.findings.trim() || null,
        remediation_steps: newIncidentForm.remediation_steps
      };

      const created = await createIncident(payload);
      setIsCreateModalOpen(false);
      setNewIncidentForm({
        title: '',
        severity: 'HIGH',
        status: 'OPEN',
        assigned_analyst: 'Security Lead',
        summary: '',
        findings: '',
        remediation_steps: [...DEFAULT_REMEDIATION_STEPS]
      });

      // Reload list and summary
      await loadData(true);
      if (onTelemetryUpdated) onTelemetryUpdated();
      // Open new incident in drawer
      handleSelectIncident(created);
    } catch (err) {
      setCreateError(err.message || 'Failed to create incident');
    } finally {
      setIsCreating(false);
    }
  };

  // Filtered incidents for search
  const filteredIncidents = incidents.filter(inc => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const titleMatch = (inc.title || '').toLowerCase().includes(query);
    const analystMatch = (inc.assigned_analyst || '').toLowerCase().includes(query);
    const summaryMatch = (inc.summary || '').toLowerCase().includes(query);
    const idMatch = String(inc.id).includes(query);
    return titleMatch || analystMatch || summaryMatch || idMatch;
  });

  // Calculate local metric counters if summary API is loading
  const metrics = {
    total: summary?.total ?? incidents.length,
    open: summary?.open ?? incidents.filter(i => normalizeStatus(i.status) === 'OPEN').length,
    investigating: summary?.investigating ?? incidents.filter(i => normalizeStatus(i.status) === 'INVESTIGATING').length,
    contained: summary?.contained ?? incidents.filter(i => normalizeStatus(i.status) === 'CONTAINED').length,
    resolved: summary?.resolved ?? incidents.filter(i => normalizeStatus(i.status) === 'RESOLVED').length,
    closed: summary?.closed ?? incidents.filter(i => normalizeStatus(i.status) === 'CLOSED').length,
    critical: summary?.severity_counts?.critical ?? incidents.filter(i => (i.severity || '').toUpperCase() === 'CRITICAL').length,
    high: summary?.severity_counts?.high ?? incidents.filter(i => (i.severity || '').toUpperCase() === 'HIGH').length
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Module Header & High-Level Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-950/80 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-semibold text-white tracking-tight flex items-center space-x-2">
              <span>Incident Response &amp; Containment</span>
              <span className="text-[10px] font-mono font-normal px-2 py-0.5 rounded-full bg-neutral-800 text-cyan-300 border border-neutral-700">
                NIST SP 800-61
              </span>
            </h2>
          </div>
          <p className="text-xs text-neutral-300 font-mono">
            Orchestrate incident lifecycle, forensic investigations, and remediation workflows.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-cyan-400 transition-colors duration-150"
            title="Refresh incidents"
          >
            <RefreshCw className="w-4 h-4 text-cyan-400" />
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold transition-colors duration-150 flex items-center space-x-2 border border-rose-500/40"
          >
            <Plus className="w-4 h-4" />
            <span>New Incident</span>
          </button>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-800 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-neutral-300 uppercase tracking-wider flex items-center justify-between">
            <span>TOTAL CASES</span>
            <Layers className="w-3.5 h-3.5 text-neutral-400" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-white">{metrics.total}</span>
            <span className="text-[10px] font-mono text-neutral-400">recorded</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-rose-500/30 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider flex items-center justify-between">
            <span>OPEN / TRIAGE</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-rose-400">{metrics.open}</span>
            <span className="text-[10px] font-mono text-rose-300">unassigned</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-amber-500/30 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider flex items-center justify-between">
            <span>INVESTIGATING</span>
            <Activity className="w-3.5 h-3.5 text-amber-400" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-amber-400">{metrics.investigating}</span>
            <span className="text-[10px] font-mono text-amber-300">active</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-cyan-500/30 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider flex items-center justify-between">
            <span>CONTAINED</span>
            <Shield className="w-3.5 h-3.5 text-cyan-400" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-cyan-400">{metrics.contained}</span>
            <span className="text-[10px] font-mono text-cyan-300">isolated</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-700 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-wider flex items-center justify-between">
            <span>RESOLVED</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-cyan-300">{metrics.resolved}</span>
            <span className="text-[10px] font-mono text-neutral-400">remediated</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-800 flex flex-col justify-between">
          <span className="text-[10px] font-mono text-neutral-300 uppercase tracking-wider flex items-center justify-between">
            <span>SEV 1 CRITICAL</span>
            <Flame className="w-3.5 h-3.5 text-rose-500" />
          </span>
          <div className="flex items-baseline space-x-2 mt-2">
            <span className="text-2xl font-bold font-mono text-rose-400">{metrics.critical}</span>
            <span className="text-[10px] font-mono text-neutral-400">priority</span>
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Filters & View Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-800">
        <div className="flex flex-1 items-center space-x-3 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID, title, analyst, or summary..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-400 focus:outline-none focus:border-cyan-500/50 font-mono transition-colors duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-neutral-400 hover:text-neutral-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center space-x-1 border-l border-neutral-800 pl-3">
            <span className="text-[10px] font-mono text-neutral-400 uppercase mr-1 hidden sm:inline">Severity:</span>
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
              <button
                type="button"
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-2 py-1 rounded text-[10px] font-mono font-medium transition-colors duration-150 ${
                  severityFilter === sev
                    ? 'bg-neutral-800 text-cyan-300 border border-neutral-700 font-bold'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="flex items-center bg-neutral-950 p-1 rounded-lg border border-neutral-800">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded text-xs transition-colors duration-150 flex items-center space-x-1.5 ${
                viewMode === 'kanban'
                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/30'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Kanban Pipeline View"
            >
              <Kanban className="w-3.5 h-3.5" />
              <span className="text-[10px] font-mono hidden md:inline">Pipeline</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded text-xs transition-colors duration-150 flex items-center space-x-1.5 ${
                viewMode === 'table'
                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/30'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Table View"
            >
              <Table className="w-3.5 h-3.5" />
              <span className="text-[10px] font-mono hidden md:inline">Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error state */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            className="px-3 py-1 rounded bg-rose-900/60 hover:bg-rose-900 text-white font-mono text-[11px]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="p-16 text-center space-y-3 font-mono text-neutral-300">
          <Loader2 className="w-6 h-6 text-cyan-400 mx-auto" />
          <p className="text-xs">Loading incident management telemetry...</p>
        </div>
      ) : filteredIncidents.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-neutral-900/60 border border-dashed border-neutral-800 space-y-3">
          <ShieldAlert className="w-8 h-8 text-neutral-300 mx-auto" />
          <h4 className="text-sm font-bold text-neutral-100 font-mono">No Security Incidents Found</h4>
          <p className="text-xs text-neutral-300 max-w-md mx-auto font-mono">
            No incidents currently match your filter criteria. Create a new incident or promote an alert from the Active Alerts Queue.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-cyan-300 text-xs font-mono border border-neutral-700 transition-colors duration-150 inline-flex items-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Incident</span>
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        /* KANBAN LIFECYCLE PIPELINE VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
          {STAGES.map((stage) => {
            const columnIncidents = filteredIncidents.filter(inc => normalizeStatus(inc.status) === stage.key);

            return (
              <div 
                key={stage.key} 
                className="bg-neutral-900/50 border border-neutral-800/90 rounded-2xl p-3 flex flex-col space-y-3 min-h-[500px]"
              >
                {/* Stage Header */}
                <div className="flex items-center justify-between pb-2 border-b border-neutral-800/80">
                  <div className="flex items-center space-x-2">
                    <span className={`w-2 h-2 rounded-full ${stage.dot}`}></span>
                    <span className="text-xs font-mono font-bold text-neutral-200 tracking-wide">
                      {stage.label}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-950 text-neutral-300 border border-neutral-800">
                    {columnIncidents.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-0.5">
                  {columnIncidents.length === 0 ? (
                    <div className="py-10 text-center text-[10px] font-mono text-neutral-300 border border-dashed border-neutral-800 rounded-xl">
                      NO CASES IN STAGE
                    </div>
                  ) : (
                    columnIncidents.map((inc) => {
                      const completedCount = Array.isArray(inc.remediation_steps)
                        ? inc.remediation_steps.filter(s => typeof s === 'object' && s.completed).length
                        : 0;
                      const totalSteps = Array.isArray(inc.remediation_steps) ? inc.remediation_steps.length : 0;
                      const alertsCount = Array.isArray(inc.associated_alert_ids) ? inc.associated_alert_ids.length : 0;

                      return (
                        <div
                          key={inc.id}
                          className="p-3.5 rounded-xl bg-neutral-950/80 border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/90 transition-colors duration-150 flex flex-col justify-between space-y-3 group"
                        >
                          {/* Card Header: Severity & ID */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center space-x-1.5">
                              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getSeverityStyle(inc.severity)}`}>
                                {inc.severity}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-cyan-400">
                                INC-{inc.id}
                              </span>
                            </div>
                            <span className="text-[9px] font-mono text-neutral-400">
                              {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          {/* Title & Summary */}
                          <div>
                            <button
                              type="button"
                              onClick={() => handleSelectIncident(inc)}
                              className="text-left text-xs font-semibold text-neutral-100 hover:text-cyan-300 transition-colors duration-150 line-clamp-2 leading-snug"
                            >
                              {inc.title}
                            </button>
                            {inc.summary && (
                              <p className="text-[11px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                                {inc.summary}
                              </p>
                            )}
                          </div>

                          {/* Analyst & Progress Indicators */}
                          <div className="pt-2 border-t border-neutral-800/80 space-y-2 text-[10px] font-mono">
                            <div className="flex items-center justify-between text-neutral-400">
                              <span className="flex items-center space-x-1 text-neutral-300 truncate max-w-[140px]">
                                <User className="w-3 h-3 text-neutral-400 shrink-0" />
                                <span className="truncate">{inc.assigned_analyst || 'SecOps Lead'}</span>
                              </span>
                              {alertsCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-neutral-900 text-rose-400 border border-rose-500/20">
                                  {alertsCount} {alertsCount === 1 ? 'alert' : 'alerts'}
                                </span>
                              )}
                            </div>

                            {totalSteps > 0 && (
                              <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-neutral-400">
                                  <span>Remediation</span>
                                  <span>{completedCount}/{totalSteps}</span>
                                </div>
                                <div className="w-full bg-neutral-900 h-1 rounded-full overflow-hidden">
                                  <div 
                                    className="bg-cyan-400 h-full transition-[width] duration-300 motion-reduce:transition-none"
                                    style={{ width: `${(completedCount / totalSteps) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Quick Lifecycle Progress Actions */}
                          <div className="flex items-center justify-between pt-1 text-[10px] font-mono">
                            <div className="flex items-center space-x-1">
                              {stage.key !== 'OPEN' && (
                                <button
                                  type="button"
                                  onClick={(e) => handleRegressStage(e, inc)}
                                  title="Move to previous stage"
                                  className="p-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors duration-150"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                              )}
                              {stage.key !== 'CLOSED' && (
                                <button
                                  type="button"
                                  onClick={(e) => handleAdvanceStage(e, inc)}
                                  title="Advance to next stage"
                                  className="px-2 py-0.5 rounded bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-500/30 transition-colors duration-150 flex items-center space-x-1 text-[9px]"
                                >
                                  <span>Advance</span>
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSelectIncident(inc)}
                              className="text-neutral-400 hover:text-cyan-400 flex items-center space-x-0.5 transition-colors duration-150"
                            >
                              <span>Detail</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW ALTERNATIVE */
        <div className="rounded-2xl bg-neutral-900/60 border border-neutral-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-neutral-950 text-neutral-400 border-b border-neutral-800 text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Case ID</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Incident Title</th>
                  <th className="py-3 px-4">Lifecycle Status</th>
                  <th className="py-3 px-4">Assigned Analyst</th>
                  <th className="py-3 px-4">Remediation</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/80 text-neutral-300">
                {filteredIncidents.map((inc) => {
                  const completedCount = Array.isArray(inc.remediation_steps)
                    ? inc.remediation_steps.filter(s => typeof s === 'object' && s.completed).length
                    : 0;
                  const totalSteps = Array.isArray(inc.remediation_steps) ? inc.remediation_steps.length : 0;

                  return (
                    <tr 
                      key={inc.id}
                      onClick={() => handleSelectIncident(inc)}
                      className="hover:bg-neutral-800/40 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-bold text-cyan-400">
                        INC-{inc.id}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getSeverityStyle(inc.severity)}`}>
                          {inc.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans font-medium text-neutral-100 group-hover:text-cyan-300 transition max-w-xs truncate">
                        {inc.title}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={normalizeStatus(inc.status)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleStatusChange(inc.id, e.target.value)}
                          className={`text-[10px] font-mono px-2 py-1 rounded border bg-neutral-950 cursor-pointer focus:outline-none ${getStatusBadge(inc.status)}`}
                        >
                          {STAGES.map(s => (
                            <option key={s.key} value={s.key} className="bg-neutral-900 text-neutral-200">
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-neutral-300">
                        {inc.assigned_analyst || 'SecOps Lead'}
                      </td>
                      <td className="py-3 px-4 text-neutral-300">
                        {totalSteps > 0 ? `${completedCount}/${totalSteps} tasks` : '—'}
                      </td>
                      <td className="py-3 px-4 text-neutral-300 text-[11px]">
                        {new Date(inc.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectIncident(inc);
                          }}
                          className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-cyan-300 text-[10px] border border-neutral-700"
                        >
                          View Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAILED INCIDENT SLIDE-OUT DRAWER / MODAL */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-neutral-900 border border-neutral-700 rounded-2xl shadow-lg p-6 space-y-6 text-xs text-neutral-200 max-h-[92vh] overflow-y-auto">
            {/* Drawer Header */}
            <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${getSeverityStyle(selectedIncident.severity)}`}>
                    SEV: {selectedIncident.severity}
                  </span>
                  <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded border ${getStatusBadge(selectedIncident.status)}`}>
                    STATUS: {normalizeStatus(selectedIncident.status)}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 font-bold">
                    CASE ID: INC-{selectedIncident.id}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {selectedIncident.title}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors duration-150"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Status Advance Pipeline in Drawer */}
            <div className="p-3.5 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-300">
                <span className="uppercase tracking-wider font-bold">Incident Lifecycle State</span>
                <span className="text-neutral-400">Click a stage to transition</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STAGES.map((stage) => {
                  const isCurrent = normalizeStatus(selectedIncident.status) === stage.key;
                  return (
                    <button
                      type="button"
                      key={stage.key}
                      onClick={() => handleStatusChange(selectedIncident.id, stage.key)}
                      className={`py-2 px-2.5 rounded-lg text-[10px] font-mono font-bold transition-colors duration-150 flex items-center justify-center space-x-1.5 border ${
                        isCurrent
                          ? `${stage.badge}`
                          : 'bg-neutral-900/60 text-neutral-300 border-neutral-800 hover:bg-neutral-800 hover:text-white'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${stage.dot}`}></span>
                      <span>{stage.key}</span>
                      {isCurrent && <Check className="w-3 h-3 text-cyan-300 ml-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="rounded-lg bg-neutral-950/80 border border-neutral-800 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800 font-mono text-[11px]">
              <div className="p-3">
                <span className="text-neutral-300 block text-[10px] uppercase">Lead Analyst</span>
                <span className="text-neutral-100 font-semibold block mt-0.5 truncate">
                  {selectedIncident.assigned_analyst || 'SecOps Lead'}
                </span>
              </div>
              <div className="p-3">
                <span className="text-neutral-300 block text-[10px] uppercase">Incident Created</span>
                <span className="text-neutral-100 block mt-0.5">
                  {new Date(selectedIncident.created_at).toLocaleString()}
                </span>
              </div>
              <div className="p-3">
                <span className="text-neutral-300 block text-[10px] uppercase">Last Updated</span>
                <span className="text-neutral-100 block mt-0.5">
                  {selectedIncident.updated_at ? new Date(selectedIncident.updated_at).toLocaleString() : 'Just now'}
                </span>
              </div>
              <div className="p-3">
                <span className="text-neutral-300 block text-[10px] uppercase">Linked Alerts</span>
                <span className="text-cyan-400 font-bold block mt-0.5">
                  {(selectedIncident.associated_alert_ids || []).length} Correlated
                </span>
              </div>
            </div>

            {/* Executive Summary */}
            {selectedIncident.summary && (
              <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-1">
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-300">
                  Incident Narrative &amp; Scope
                </h4>
                <p className="text-xs text-neutral-200 leading-relaxed font-sans">
                  {selectedIncident.summary}
                </p>
              </div>
            )}

            {/* Interactive Remediation Checklist */}
            <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Containment &amp; Remediation Checklist</span>
                </h4>
                <span className="text-[10px] font-mono text-neutral-300">
                  {Array.isArray(selectedIncident.remediation_steps)
                    ? `${selectedIncident.remediation_steps.filter(s => typeof s === 'object' && s.completed).length} of ${selectedIncident.remediation_steps.length} completed`
                    : '0 tasks'}
                </span>
              </div>

              {/* Checklist items */}
              <div className="space-y-2">
                {Array.isArray(selectedIncident.remediation_steps) && selectedIncident.remediation_steps.length > 0 ? (
                  selectedIncident.remediation_steps.map((step, idx) => {
                    const isCompleted = typeof step === 'object' ? !!step.completed : false;
                    const stepText = typeof step === 'object' ? step.text : String(step);

                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => handleToggleChecklist(idx)}
                        className={`w-full text-left p-2.5 rounded-lg border flex items-start space-x-3 cursor-pointer transition-colors duration-150 ${
                          isCompleted
                            ? 'bg-cyan-950/20 border-cyan-500/30 text-neutral-400 line-through'
                            : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 text-neutral-200'
                        }`}
                      >
                        <span className="shrink-0 mt-0.5 text-cyan-400">
                          {isCompleted ? (
                            <CheckSquare className="w-4 h-4 text-cyan-400" />
                          ) : (
                            <Square className="w-4 h-4 text-neutral-400" />
                          )}
                        </span>
                        <span className="text-xs leading-relaxed font-sans select-none flex-1">
                          {stepText}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-[11px] font-mono text-neutral-400 italic py-2">
                    No remediation tasks attached. Add standard response tasks below.
                  </p>
                )}
              </div>

              {/* Add Custom Checklist Item */}
              <div className="flex items-center space-x-2 pt-2 border-t border-neutral-800">
                <input
                  type="text"
                  placeholder="Add custom remediation task (e.g. isolate host 10.0.4.12)..."
                  value={newChecklistInput}
                  onChange={(e) => setNewChecklistInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                  className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500/50 font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-300 font-mono text-xs border border-neutral-700 transition-colors duration-150 shrink-0"
                >
                  Add Step
                </button>
              </div>
            </div>

            {/* Forensic Findings Notes (Editable) */}
            <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                <h4 className="text-xs font-mono font-bold text-amber-300 uppercase tracking-wider flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>Forensic Findings &amp; Root Cause Analysis</span>
                </h4>
                {findingsSavedToast && (
                  <span className="text-[10px] font-mono text-cyan-400 flex items-center space-x-1">
                    <Check className="w-3 h-3" />
                    <span>Saved to incident record</span>
                  </span>
                )}
              </div>

              <textarea
                rows={4}
                value={editableFindings}
                onChange={(e) => setEditableFindings(e.target.value)}
                placeholder="Document forensic root-cause analysis, threat actor attribution, impacted assets, and packet trace notes..."
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-3 text-xs text-neutral-200 focus:outline-none focus:border-amber-500/50 leading-relaxed font-mono"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isSavingFindings}
                  onClick={handleSaveFindings}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold transition-colors duration-150 flex items-center space-x-1.5"
                >
                  {isSavingFindings ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                      <span>Saving Notes...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Update Findings</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Correlated Forensic Alerts */}
            {selectedIncident.associated_alerts && selectedIncident.associated_alerts.length > 0 && (
              <div className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                  <h4 className="text-xs font-mono font-bold text-rose-300 uppercase tracking-wider flex items-center space-x-2">
                    <Terminal className="w-4 h-4 text-rose-400" />
                    <span>Correlated SIEM Security Alerts ({selectedIncident.associated_alerts.length})</span>
                  </h4>
                  {onNavigateTab && (
                    <button
                      onClick={() => onNavigateTab('ai')}
                      className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                    >
                      <Bot className="w-3 h-3" />
                      <span>Ask Gemini Analyst</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {selectedIncident.associated_alerts.map((al) => (
                    <div
                      key={al.id}
                      className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getSeverityStyle(al.severity)}`}>
                            {al.severity}
                          </span>
                          <span className="text-[10px] font-mono text-cyan-400 font-bold">
                            ALERT #{al.id}
                          </span>
                          <span className="text-[10px] font-mono text-neutral-400">
                            {al.rule_name}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-neutral-100">
                          {al.title}
                        </p>
                        <p className="text-[11px] text-neutral-400 font-mono">
                          {al.source_ip && `SRC: ${al.source_ip}`} {al.target_user && `• TGT: ${al.target_user}`}
                        </p>
                      </div>

                      <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-700 bg-neutral-950 text-neutral-400 shrink-0">
                        {al.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drawer Footer Actions */}
            <div className="pt-3 border-t border-neutral-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleDeleteIncident(selectedIncident.id)}
                className="px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 hover:text-rose-200 border border-rose-500/30 text-xs font-mono transition flex items-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Incident</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-mono text-xs transition"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW INCIDENT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-5 text-xs text-neutral-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-950 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wide">
                    Create New Security Incident
                  </h3>
                  <p className="text-[11px] text-neutral-400 font-mono">
                    Open a formal investigation case file
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-mono">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1 uppercase font-bold">
                  Incident Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed SSH Brute Force with Lateral Movement"
                  value={newIncidentForm.title}
                  onChange={(e) => setNewIncidentForm({ ...newIncidentForm, title: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                <div>
                  <label className="block text-[10px] text-neutral-400 mb-1 uppercase font-bold">
                    Initial Severity
                  </label>
                  <select
                    value={newIncidentForm.severity}
                    onChange={(e) => setNewIncidentForm({ ...newIncidentForm, severity: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-rose-500"
                  >
                    <option value="CRITICAL">CRITICAL (Sev 1)</option>
                    <option value="HIGH">HIGH (Sev 2)</option>
                    <option value="MEDIUM">MEDIUM (Sev 3)</option>
                    <option value="LOW">LOW (Sev 4)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-neutral-400 mb-1 uppercase font-bold">
                    Assigned Lead Analyst
                  </label>
                  <input
                    type="text"
                    value={newIncidentForm.assigned_analyst}
                    onChange={(e) => setNewIncidentForm({ ...newIncidentForm, assigned_analyst: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-rose-500"
                    placeholder="e.g. Security Lead"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1 uppercase font-bold">
                  Executive Narrative / Summary
                </label>
                <textarea
                  rows={2}
                  placeholder="High-level description of observed security event and initial assessment..."
                  value={newIncidentForm.summary}
                  onChange={(e) => setNewIncidentForm({ ...newIncidentForm, summary: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-neutral-400 mb-1 uppercase font-bold">
                  Initial Forensic Findings Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Indicators of compromise, impacted hosts, observed artifacts..."
                  value={newIncidentForm.findings}
                  onChange={(e) => setNewIncidentForm({ ...newIncidentForm, findings: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-mono text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold transition-colors duration-150 flex items-center space-x-2"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-4 h-4" />
                      <span>Creating Case...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Create Incident</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}