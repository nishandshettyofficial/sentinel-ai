import React, { useState, useEffect } from 'react';
import { ShieldAlert, RefreshCw, Activity, Wifi, WifiOff, Zap } from 'lucide-react';

export default function Navbar({ onRefresh, isRefreshing, isConnected, latency }) {
  const [currentTime, setCurrentTime] = useState(new Date().toUTCString());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toUTCString().replace('GMT', 'UTC'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-16 border-b border-slate-800 bg-[#090d16]/95 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between px-6">
      {/* Brand & SOC Status */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-lg tracking-wider text-white">SENTINEL</span>
              <span className="text-xs px-1.5 py-0.5 rounded font-mono font-semibold bg-slate-800 border border-slate-700 text-cyan-400">
                AI SOC
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono tracking-tight">AUTONOMOUS CYBER DEFENSE</p>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-800 hidden md:block"></div>

        {/* Live Status Indicator */}
        <div className="hidden sm:flex items-center space-x-2 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
          <span className="inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
          <span className="text-slate-300 font-mono text-[11px] tracking-wide">SURVEILLANCE ACTIVE</span>
        </div>
      </div>

      {/* Right Telemetry & Controls */}
      <div className="flex items-center space-x-4">
        {/* Live Clock */}
        <div className="hidden lg:flex items-center space-x-2 text-xs font-mono text-slate-300 bg-slate-900/90 px-3 py-1.5 rounded border border-slate-800">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>{currentTime}</span>
        </div>

        {/* Connection & Latency status */}
        <div className={`flex items-center space-x-2 text-xs font-mono px-2.5 py-1 rounded border ${
          isConnected 
            ? 'bg-slate-900 border-slate-700 text-cyan-300' 
            : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
        }`}>
          {isConnected ? <Wifi className="w-3.5 h-3.5 text-cyan-400" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span className="text-[11px] hidden md:inline">{isConnected ? 'API ONLINE' : 'OFFLINE MODE'}</span>
          {isConnected && latency > 0 && (
            <span className="text-[11px] px-1 rounded bg-slate-800 border border-slate-700 flex items-center space-x-0.5 text-slate-200">
              <Zap className="w-2.5 h-2.5 text-cyan-400" />
              <span>{latency}ms</span>
            </span>
          )}
        </div>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono border border-slate-700 transition-colors duration-150 disabled:opacity-50"
          title="Refresh SOC Telemetry"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">{isRefreshing ? 'SYNCING...' : 'SYNC'}</span>
        </button>
      </div>
    </header>
  );
}
