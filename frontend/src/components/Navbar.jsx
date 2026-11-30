import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw } from 'lucide-react';

export default function Navbar({ onRefresh, isRefreshing, isConnected, latency }) {
  const [currentTime, setCurrentTime] = useState(
    new Date().toISOString().slice(11, 19) + ' UTC'
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toISOString().slice(11, 19) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-14 border-b border-neutral-800 bg-neutral-950 sticky top-0 z-40 flex items-center justify-between px-6">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <Shield className="w-4 h-4 text-cyan-400" />
        <span className="font-semibold text-sm tracking-tight text-white">Sentinel AI</span>
        <span className="text-neutral-600 text-xs">/</span>
        <span className="text-xs text-neutral-400 hidden sm:inline">Security Operations Console</span>
      </div>

      {/* Right Telemetry & Sync */}
      <div className="flex items-center space-x-5 text-xs">
        <span className="hidden md:inline font-mono tabular-nums text-neutral-400">
          {currentTime}
        </span>

        <div className="flex items-center space-x-2 text-neutral-300">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isConnected ? 'bg-cyan-400' : 'bg-amber-400'
            }`}
          />
          <span className="hidden sm:inline">
            {isConnected ? 'API Connected' : 'Offline'}
          </span>
          {isConnected && latency > 0 && (
            <span className="font-mono tabular-nums text-neutral-400">
              {latency}ms
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs border border-neutral-800 transition-colors duration-150 disabled:opacity-50"
          title="Refresh SOC Telemetry"
        >
          <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
          <span>{isRefreshing ? 'Syncing' : 'Sync'}</span>
        </button>
      </div>
    </header>
  );
}
