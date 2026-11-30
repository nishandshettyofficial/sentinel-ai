import React, { useState } from 'react';
import {
  Stage,
  Window,
  Collapse,
  Stream,
  Spinner,
  Field
} from '../stageshow';
import '../stageshow/stageshow.css';
import {
  ShieldCheck,
  AlertTriangle,
  Flame,
  Terminal,
  RotateCcw,
  Bot,
  Activity
} from 'lucide-react';

/* =========================================================================
   SCENARIO 1: Autonomous Attack Detection & Mitigation Loop
   ========================================================================= */

const initialScenarioA = {
  step: 'monitoring',
  telemetryCount: 412,
  alertsCount: 14,
  attackProgress: 0,
  mitigated: false,
  logEntry: 'GET /api/v1/telemetry 200 OK — host=node-03',
  threatVerdict: 'NORMAL'
};

const posterScenarioA = {
  step: 'mitigated',
  telemetryCount: 468,
  alertsCount: 15,
  attackProgress: 100,
  mitigated: true,
  logEntry: 'POST /api/v1/auth/login 401 UNAUTHORIZED [18 attempts in 12s]',
  threatVerdict: 'MITIGATED (IP 192.168.1.105 BLOCKED)'
};

async function scriptScenarioA(a) {
  await a.wait(800);
  a.put({
    step: 'monitoring',
    telemetryCount: 420,
    logEntry: 'GET /api/v1/telemetry 200 OK — host=node-03'
  });

  await a.wait(700);
  a.mark('attack-start');
  a.put({
    step: 'anomaly',
    telemetryCount: 445,
    attackProgress: 45,
    logEntry: 'POST /api/v1/auth/login 401 — src=192.168.1.105 (Burst: 12 req/s)',
    threatVerdict: 'ANOMALY DETECTED'
  });

  await a.wait(900);
  a.mark('rule-match');
  a.put({
    step: 'alert',
    alertsCount: 15,
    attackProgress: 85,
    logEntry: 'ALERT [RULE-001]: High-Velocity Credential Stuffing Anomaly',
    threatVerdict: 'ELEVATED RISK'
  });

  await a.wait(1000);
  a.mark('ai-triage');
  a.put({
    step: 'mitigated',
    telemetryCount: 468,
    attackProgress: 100,
    mitigated: true,
    logEntry: 'ACTION: IPTABLES DROP src=192.168.1.105 dst=0.0.0.0/0 port=443',
    threatVerdict: 'MITIGATED (IP BLOCKED)'
  });

  await a.wait(3200);

  a.put({
    step: 'monitoring',
    telemetryCount: 412,
    alertsCount: 14,
    attackProgress: 0,
    mitigated: false,
    logEntry: 'GET /api/v1/telemetry 200 OK — host=node-03',
    threatVerdict: 'NORMAL'
  });
  await a.wait(600);
}

/* =========================================================================
   SCENARIO 2: AI Security Analyst Live Reasoning Stream
   ========================================================================= */

const ANALYST_QUESTION = 'Analyze alert ALT-2026-0881: Why was 192.168.1.105 flagged?';
const ANALYST_ANSWER =
  'Source IP 192.168.1.105 performed 18 consecutive failed login attempts against admin accounts in under 12 seconds. Pattern matches MITRE ATT&CK T1110.001 (Password Guessing). Automated mitigation issued a temporary firewall block; no lateral traversal detected.';
const WORDS_COUNT = ANALYST_ANSWER.split(' ').length;

const initialScenarioB = {
  query: '',
  sent: false,
  phase: 'idle',
  wordsShown: 0,
  sourcesVisible: false
};

const posterScenarioB = {
  query: ANALYST_QUESTION,
  sent: true,
  phase: 'complete',
  wordsShown: WORDS_COUNT,
  sourcesVisible: true
};

async function scriptScenarioB(a) {
  await a.wait(600);
  a.mark('type-query');
  await a.type('query', ANALYST_QUESTION, { interval: 32 });
  await a.wait(400);

  a.mark('send-query');
  a.put({ sent: true, phase: 'thinking' });

  await a.wait(1200);
  a.mark('ai-response-stream');
  a.put({ phase: 'streaming' });

  for (let i = 1; i <= WORDS_COUNT; i++) {
    a.put({ wordsShown: i });
    await a.wait(36);
  }

  await a.wait(300);
  a.mark('sources-reveal');
  a.put({ phase: 'complete', sourcesVisible: true });
  await a.wait(3500);

  a.put(initialScenarioB);
  await a.wait(800);
}

export default function StageShowShowcase() {
  const [activeScenario, setActiveScenario] = useState('mitigation');
  const [stageKey, setStageKey] = useState(0);

  const handleRestart = () => {
    setStageKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-cyan-950 text-cyan-400 border border-cyan-800/60">
              STAGESHOW
            </span>
            <span className="text-xs text-neutral-400 font-mono">
              v1.1.1
            </span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white mt-1.5">
            Stage Simulator
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 text-xs transition-colors duration-150 self-start sm:self-auto"
          title="Restart Stage Loop"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="flex space-x-2 border-b border-neutral-800/80 pb-3">
        <button
          type="button"
          onClick={() => setActiveScenario('mitigation')}
          className={`flex space-x-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            activeScenario === 'mitigation'
              ? 'bg-neutral-800 text-white border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
          <span>Attack Defense</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveScenario('analyst')}
          className={`flex space-x-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            activeScenario === 'analyst'
              ? 'bg-neutral-800 text-white border border-neutral-700'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Bot className="w-3.5 h-3.5 text-cyan-400" />
          <span>AI Stream</span>
        </button>
      </div>

      {/* Stage Canvas */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-6 flex flex-col items-center justify-center overflow-hidden">
        {activeScenario === 'mitigation' ? (
          <Stage
            key={`stage-a-${stageKey}`}
            width={780}
            height={460}
            compact={{ below: 760, width: 358, height: 480 }}
            theme="dark"
            initial={initialScenarioA}
            poster={posterScenarioA}
            script={scriptScenarioA}
            play="loop"
            className="w-full max-w-[800px] shadow-2xl rounded-lg"
          >
            {(s, _rect, layout) => (
              <Window
                url="sentinel.soc/telemetry/live-defense"
                title="Sentinel Autonomous SOC"
                chrome="native"
                sidebarWidth={170}
                sidebar={
                  layout === 'compact' ? undefined : (
                    <div className="p-3 space-y-3 font-mono text-[11px] text-neutral-300">
                      <div className="text-[10px] tracking-wider uppercase text-neutral-400 font-semibold mb-2">
                        CHANNELS
                      </div>
                      <div className="text-white flex items-center space-x-1.5 bg-neutral-900/80 px-2 py-1 rounded border border-neutral-800">
                        <Activity className="w-3 h-3 text-cyan-400" />
                        <span>Live Feed</span>
                      </div>
                      <div className="text-neutral-300 flex items-center space-x-1.5 px-2 py-1">
                        <AlertTriangle className="w-3 h-3 text-amber-400" />
                        <span>Alerts ({s.alertsCount})</span>
                      </div>
                      <div className="text-neutral-300 flex items-center space-x-1.5 px-2 py-1">
                        <Terminal className="w-3 h-3 text-neutral-400" />
                        <span>Rules Engine</span>
                      </div>
                      <div className="pt-8 border-t border-neutral-900 text-[10px] text-neutral-400">
                        STATUS
                        <div className="text-cyan-400 font-bold mt-1">
                          {s.threatVerdict}
                        </div>
                      </div>
                    </div>
                  )
                }
              >
                <div className="p-5 space-y-4 bg-neutral-950 text-neutral-200 min-h-full">
                  <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                    <div>
                      <div className="text-xs font-semibold text-white tracking-wide">
                        SURVEILLANCE
                      </div>
                      <div className="text-[11px] font-mono text-neutral-300 mt-0.5">
                        Events: <span className="text-white">{s.telemetryCount}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {s.mitigated ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-mono font-medium bg-neutral-900 text-cyan-300 border border-neutral-700">
                          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                          <span>MITIGATED</span>
                        </span>
                      ) : s.step === 'alert' ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-mono font-medium bg-rose-950 text-rose-300 border border-rose-800">
                          <Flame className="w-3.5 h-3.5 text-rose-400" />
                          <span>HIGH ALERT</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-mono font-medium bg-neutral-900 text-cyan-300 border border-neutral-800">
                          <Activity className="w-3.5 h-3.5 text-cyan-400" />
                          <span>MONITORING</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded border border-neutral-800 bg-neutral-900 p-3 font-mono text-xs">
                    <span className="text-neutral-300 text-[10px] block mb-1">INGESTION</span>
                    <span className={s.mitigated ? 'text-cyan-200' : s.step === 'alert' ? 'text-rose-200' : 'text-neutral-100'}>
                      {s.logEntry}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded border border-neutral-800 bg-neutral-900 p-3">
                      <span className="text-[10px] font-mono text-neutral-300 block">TACTIC</span>
                      <span className="text-xs font-semibold text-neutral-100 mt-1 block">
                        T1110.001
                      </span>
                      <span className="text-[10px] text-neutral-200 mt-1 block">
                        /api/v1/auth/login
                      </span>
                    </div>

                    <div className="rounded border border-neutral-800 bg-neutral-900 p-3">
                      <span className="text-[10px] font-mono text-neutral-300 block">ACTION</span>
                      <span className="text-xs font-semibold mt-1 block text-cyan-300">
                        {s.mitigated ? 'Firewall DROP' : 'Evaluating'}
                      </span>
                      <span className="text-[10px] text-neutral-200 mt-1 block font-mono">
                        Latency 112ms
                      </span>
                    </div>
                  </div>

                  <Collapse open={s.mitigated} reveal="drop">
                    <div className="rounded-md border border-neutral-700 bg-neutral-900 p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div>
                          <div className="text-white font-medium">
                            Neutralized in 112ms
                          </div>
                          <div className="text-neutral-300 text-[11px] font-mono">
                            Subnet 192.168.1.105 quarantined
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-400 border border-neutral-700 px-2 py-0.5 rounded">
                        SOC-RULE-PASS
                      </span>
                    </div>
                  </Collapse>
                </div>
              </Window>
            )}
          </Stage>
        ) : (
          <Stage
            key={`stage-b-${stageKey}`}
            width={720}
            height={440}
            compact={{ below: 700, width: 358, height: 480 }}
            theme="dark"
            initial={initialScenarioB}
            poster={posterScenarioB}
            script={scriptScenarioB}
            play="loop"
            className="w-full max-w-[740px] shadow-2xl rounded-lg"
          >
            {(s) => (
              <Window
                url="sentinel.soc/analyst/gemini"
                title="Sentinel Security Analyst"
                chrome="native"
              >
                <div className="p-5 space-y-4 bg-neutral-950 text-neutral-200 min-h-full flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="opacity-50 space-y-2 border-b border-neutral-900 pb-3">
                      <div className="text-[11px] font-mono text-neutral-300">Previous Exchange</div>
                      <div className="text-xs text-neutral-300">
                        Perimeter scan: 0 anomalies.
                      </div>
                    </div>

                    <Collapse open={s.sent} reveal="drop">
                      <div className="flex justify-end">
                        <div className="rounded-lg bg-neutral-800 px-3.5 py-2 text-xs text-white max-w-[85%] border border-neutral-700 font-mono">
                          {ANALYST_QUESTION}
                        </div>
                      </div>
                    </Collapse>

                    <Collapse open={s.phase === 'thinking'}>
                      <div className="flex space-x-2 text-xs text-neutral-300 font-mono py-1">
                        <Spinner size={12} />
                        <span>Correlating logs</span>
                      </div>
                    </Collapse>

                    <Collapse open={s.phase === 'streaming' || s.phase === 'complete'}>
                      <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono text-cyan-400 font-semibold flex items-center space-x-1">
                            <Bot className="w-3.5 h-3.5" />
                            <span>GEMINI</span>
                          </span>
                          <span className="text-[10px] font-mono text-neutral-300">
                            98%
                          </span>
                        </div>

                        <div className="text-xs text-neutral-200 leading-relaxed font-sans">
                          <Stream text={ANALYST_ANSWER} count={s.wordsShown} />
                        </div>

                        <div
                          className={`flex items-center gap-2 pt-2 border-t border-neutral-800 text-[10px] font-mono text-neutral-300 transition-opacity duration-300 ${
                            s.sourcesVisible ? 'opacity-100' : 'opacity-0'
                          }`}
                        >
                          <span className="text-neutral-400">EVIDENCE:</span>
                          <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-200">
                            auth_audit.log
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-200">
                            rule_001.json
                          </span>
                        </div>
                      </div>
                    </Collapse>
                  </div>

                  <div className="pt-2">
                    <Field
                      value={s.query}
                      placeholder="Ask Gemini to investigate an indicator..."
                      focused={!s.sent}
                      className="w-full text-xs"
                    />
                  </div>
                </div>
              </Window>
            )}
          </Stage>
        )}
      </div>

      {/* Stage Canvas */}
    </div>
  );
}
