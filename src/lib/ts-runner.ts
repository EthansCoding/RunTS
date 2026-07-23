// Main-thread facade for the TS execution worker.
// Owns a single Worker instance, multiplexes runs by id, and exposes a
// small Promise-based API plus an event subscription for live logs.

import type { WorkerInbound, WorkerOutbound, LogLevel, WorkerRunOptions } from './worker-protocol';

export interface RunCallbacks {
  onTranspiled?: (js: string) => void;
  onLog?: (entry: { level: LogLevel; args: string[]; ts: number; time: number }) => void;
  onDone?: (result: { durationMs: number; error?: string | null; result?: string }) => void;
}

export interface RunHandle {
  /** Promise that resolves when execution completes. */
  done: Promise<{ durationMs: number; error?: string | null; result?: string }>;
  /** Cancel this run (best-effort). */
  cancel: () => void;
}

class TsRunner {
  private worker: Worker | null = null;
  private listeners = new Set<(msg: WorkerOutbound) => void>();
  private pendingCallbacks = new Map<string, RunCallbacks>();
  private pendingDone = new Map<string, (v: { durationMs: number; error?: string | null; result?: string }) => void>();

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    // Vite's `?worker` import returns a constructor that creates a worker
    // pointing to the bundled module URL. We use the URL form to avoid
    // a static import dependency (which would force eager loading).
    const w = new Worker(new URL('../workers/ts-runner.worker.ts', import.meta.url), {
      type: 'module',
      name: 'ts-runner',
    });
    w.onmessage = (e: MessageEvent<WorkerOutbound>) => {
      const msg = e.data;
      // Broadcast
      this.listeners.forEach((l) => l(msg));
      // Route per-run callbacks
      if ('id' in msg) {
        const cbs = this.pendingCallbacks.get(msg.id);
        if (cbs) {
          if (msg.type === 'transpiled') cbs.onTranspiled?.(msg.js);
          else if (msg.type === 'log') cbs.onLog?.({ level: msg.level, args: msg.args, ts: msg.ts, time: msg.time });
          else if (msg.type === 'done') cbs.onDone?.({ durationMs: msg.durationMs, error: msg.error, result: msg.result });
        }
        if (msg.type === 'done') {
          const r = this.pendingDone.get(msg.id);
          if (r) {
            r({ durationMs: msg.durationMs, error: msg.error, result: msg.result });
            this.pendingCallbacks.delete(msg.id);
            this.pendingDone.delete(msg.id);
          }
        }
      }
    };
    w.onerror = (err) => {
      console.error('[ts-runner worker error]', err);
    };
    this.worker = w;
    return w;
  }

  /** Subscribe to all worker events (for global UI panels). */
  subscribe(listener: (msg: WorkerOutbound) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Start a run. Returns a handle with a `done` promise. */
  run(code: string, callbacks: RunCallbacks = {}, options: WorkerRunOptions = {}): RunHandle {
    const w = this.ensureWorker();
    const id = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const donePromise = new Promise<{ durationMs: number; error?: string | null; result?: string }>((resolve) => {
      this.pendingDone.set(id, resolve);
      this.pendingCallbacks.set(id, callbacks);
    });
    const msg: WorkerInbound = { type: 'run', id, code, options };
    w.postMessage(msg);
    return {
      done: donePromise,
      cancel: () => {
        // Best-effort: the worker can't truly interrupt synchronous JS,
        // but we can drop callbacks so subsequent events are ignored.
        this.pendingCallbacks.delete(id);
        this.pendingDone.delete(id);
      },
    };
  }

  /** Cleanly terminate the worker (e.g., on app close). */
  dispose() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.listeners.clear();
    this.pendingCallbacks.clear();
    this.pendingDone.clear();
  }
}

export const tsRunner = new TsRunner();
