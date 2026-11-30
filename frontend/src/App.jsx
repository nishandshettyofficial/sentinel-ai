import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import LogAnalyzerView from './components/LogAnalyzerView';
import ThreatIntelView from './components/ThreatIntelView';
import AIAnalystView from './components/AIAnalystView';
import IncidentManagementView from './components/IncidentManagementView';
import { 
  fetchHealth, 
  fetchDashboardSummary, 
  fetchDashboardTrends, 
  fetchRecentActivity, 
  fetchRecentAlerts 
} from './services/api';
import { Construction } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [activities, setActivities] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [latency, setLatency] = useState(0);
  const [systemHealth, setSystemHealth] = useState(null);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const health = await fetchHealth();
      setIsConnected(health.status === 'healthy');
      setLatency(health.client_latency_ms || 0);
      setSystemHealth(health);

      const [sumData, trendData, actData, alertData] = await Promise.all([
        fetchDashboardSummary(),
        fetchDashboardTrends(),
        fetchRecentActivity(15),
        fetchRecentAlerts(6)
      ]);

      setSummary(sumData);
      setTrends(trendData);
      setActivities(actData);
      setAlerts(alertData);
    } catch (err) {
      console.error('Error loading SOC telemetry:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto-refresh telemetry every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <Navbar 
        onRefresh={loadData} 
        isRefreshing={isRefreshing} 
        isConnected={isConnected}
        latency={latency}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar 
          currentTab={currentTab} 
          onSelectTab={setCurrentTab} 
          systemStatus={summary?.system_status}
          systemHealth={systemHealth}
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {currentTab === 'dashboard' && (
              <DashboardView
                summary={summary}
                trends={trends}
                activities={activities}
                alerts={alerts}
                onNavigateTab={setCurrentTab}
                onRefresh={loadData}
              />
            )}

            {currentTab === 'logs' && (
              <LogAnalyzerView onTelemetryUpdated={loadData} />
            )}

            {currentTab === 'threats' && (
              <ThreatIntelView onNavigateToLogs={(indicator) => setCurrentTab('logs')} />
            )}

            {currentTab === 'ai' && (
              <AIAnalystView alerts={alerts} />
            )}

            {currentTab === 'incidents' && (
              <IncidentManagementView onNavigateTab={setCurrentTab} onTelemetryUpdated={loadData} />
            )}

            {currentTab !== 'dashboard' && currentTab !== 'logs' && currentTab !== 'threats' && currentTab !== 'ai' && currentTab !== 'incidents' && (
              <div className="p-12 rounded-xl bg-slate-900/90 border border-slate-800/80 text-center space-y-4 max-w-2xl mx-auto my-12">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center mx-auto text-cyan-400">
                  <Construction className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-white tracking-tight">
                  {currentTab === 'reports' ? 'PDF Security Report Generator' : 'Module Unavailable'}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed font-mono">
                  Module architecture verified and queued for progressive milestone delivery.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentTab('dashboard')}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-cyan-400 border border-slate-700 transition-colors duration-150"
                >
                  Return to Security Dashboard
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
