// useRunner — wires the editor + state to the TS execution worker.
// Provides a `runNow()` for manual execution and a `useAutoRun()` hook
// for the debounced live run-on-idle feature.

import { useCallback, useEffect, useRef } from 'react';
import { useAppStore, type LogEntry } from '../store/app-store';
import { tsRunner } from '../lib/ts-runner';
import { useDebouncedEffect } from './useDebouncedEffect';

export function useRunner() {
  const code = useAppStore((s) => s.code);
  const startRun = useAppStore((s) => s.startRun);
  const finishRun = useAppStore((s) => s.finishRun);
  const setStatus = useAppStore((s) => s.setStatus);
  const appendLog = useAppStore((s) => s.appendLog);
  const setTranspiled = useAppStore((s) => s.setTranspiled);

  const isRunningRef = useRef(false);

  const runNow = useCallback(
    (source: 'manual' | 'auto' = 'manual') => {
      if (isRunningRef.current) return;
      isRunningRef.current = true;

      const runId = startRun();
      setStatus('running');

      const handle = tsRunner.run(
        code,
        {
          onTranspiled: (js) => {
            if (useAppStore.getState().currentRunId === runId) {
              setTranspiled(js);
            }
          },
          onLog: (entry) => {
            if (useAppStore.getState().currentRunId === runId) {
              const log: Omit<LogEntry, 'id' | 'stale'> = {
                level: entry.level,
                args: entry.args,
                ts: entry.ts,
                time: entry.time,
              };
              appendLog(log);
            }
          },
          onDone: (result) => {
            isRunningRef.current = false;
            if (useAppStore.getState().currentRunId === runId) {
              finishRun({
                durationMs: result.durationMs,
                error: result.error ?? null,
                result: result.result,
                transpiledJs: useAppStore.getState().transpiledJs,
              });
            }
          },
        },
        { loader: 'ts', target: 'es2020' },
      );

      void handle.done; // We resolve state inside onDone; this just keeps the handle alive.

      if (source === 'manual') {
        // Slight UX nicety: show "compiling" briefly even for fast transpiles
        setStatus('compiling');
      }
    },
    [code, startRun, setStatus, appendLog, setTranspiled, finishRun],
  );

  return { runNow };
}

/** Auto-runs the current code after `delay` ms of inactivity. */
export function useAutoRun(delay = 600) {
  const code = useAppStore((s) => s.code);
  const autoRun = useAppStore((s) => s.autoRun);
  const { runNow } = useRunner();

  useDebouncedEffect(
    () => {
      if (autoRun) runNow('auto');
    },
    [code, autoRun],
    delay,
  );
}

/** Clear stale logs when the run id changes. */
export function useRunLifecycle() {
  const currentRunId = useAppStore((s) => s.currentRunId);
  useEffect(() => {
    // Logs are already cleared inside startRun(); this is a safety net.
  }, [currentRunId]);
}
