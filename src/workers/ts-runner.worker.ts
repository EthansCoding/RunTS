// TypeScript Execution Web Worker
// Receives TS source code, transpiles with esbuild-wasm, and evaluates in a sandbox.
// Posts back log events, errors, and completion signals.

import type { WorkerInbound, WorkerOutbound, LogLevel } from '../lib/worker-protocol';

let esbuildReady: Promise<typeof import('esbuild-wasm')> | null = null;

async function ensureEsbuild(): Promise<typeof import('esbuild-wasm')> {
  if (esbuildReady) return esbuildReady;
  esbuildReady = (async () => {
    // esbuild-wasm is loaded via dynamic import so the worker stays small
    // esbuild-wasm's browser entry is CJS; dynamic import in Vite dev returns
    // a module namespace where `initialize` may be on `.default` (CJS interop)
    // rather than directly on the namespace (ESM). Handle both.
    const mod = await import('esbuild-wasm');
    const esbuild = ((mod as unknown as { default: typeof import('esbuild-wasm') }).default ?? mod) as typeof import('esbuild-wasm');
    await esbuild.initialize({
      wasmURL: '/esbuild.wasm',
      worker: false,
    });
    return esbuild;
  })();
  return esbuildReady;
}

function post(msg: WorkerOutbound) {
  (self as unknown as Worker).postMessage(msg);
}

function safeStringify(v: unknown, depth = 0, seen = new WeakSet<object>()): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  const t = typeof v;
  if (t === 'string') return depth === 0 ? (v as string) : JSON.stringify(v);
  if (t === 'number' || t === 'boolean' || t === 'bigint' || t === 'symbol') return String(v);
  if (t === 'function') {
    const fn = v as Function;
    return `ƒ ${fn.name || '(anonymous)'}()`;
  }
  if (v instanceof Error) {
    return v.stack || `${v.name}: ${v.message}`;
  }
  if (v instanceof Date) return v.toISOString();
  if (v instanceof RegExp) return v.toString();
  if (v instanceof Map) {
    if (seen.has(v)) return '[Circular Map]';
    seen.add(v);
    const entries: string[] = [];
    for (const [k, val] of v.entries()) {
      entries.push(`  ${safeStringify(k, depth + 1, seen)} => ${safeStringify(val, depth + 1, seen)}`);
    }
    return `Map(${v.size}) {\n${entries.join(',\n')}\n}`;
  }
  if (v instanceof Set) {
    if (seen.has(v)) return '[Circular Set]';
    seen.add(v);
    const entries: string[] = [];
    for (const val of v.values()) {
      entries.push(`  ${safeStringify(val, depth + 1, seen)}`);
    }
    return `Set(${v.size}) {\n${entries.join(',\n')}\n}`;
  }
  if (Array.isArray(v)) {
    if (seen.has(v)) return '[Circular Array]';
    seen.add(v);
    if (depth > 4) return `[Array(${v.length})]`;
    return `[${v.map((x) => safeStringify(x, depth + 1, seen)).join(', ')}]`;
  }
  if (typeof v === 'object') {
    if (seen.has(v as object)) return '[Circular]';
    seen.add(v as object);
    if (depth > 3) return `{...}`;
    try {
      const keys = Object.keys(v as object);
      if (keys.length === 0) return '{}';
      const parts: string[] = [];
      for (const k of keys) {
        parts.push(`${k}: ${safeStringify((v as Record<string, unknown>)[k], depth + 1, seen)}`);
      }
      return `{ ${parts.join(', ')} }`;
    } catch {
      return '[Unserializable Object]';
    }
  }
  return String(v);
}

let runCounter = 0;

self.onmessage = async (e: MessageEvent<WorkerInbound>) => {
  const msg = e.data;
  if (msg.type !== 'run') return;
  const { id, code, options } = msg;

  const startedAt = performance.now();
  let transpiledJs = '';
  let compileError: string | null = null;

  // Step 1: Transpile TS -> JS
  try {
    const esbuild = await ensureEsbuild();
    const result = await esbuild.transform(code, {
      loader: options?.loader ?? 'ts',
      target: options?.target ?? 'es2020',
      format: 'iife',
      sourcemap: 'inline',
      sourcefile: 'main.ts',
    });
    transpiledJs = result.code;
  } catch (err) {
    compileError = err instanceof Error ? (err.stack || err.message) : String(err);
  }

  if (compileError) {
    post({
      type: 'log',
      id,
      level: 'error',
      args: [`[Compile Error]\n${compileError}`],
      ts: Date.now(),
      time: startedAt,
    });
    post({ type: 'done', id, transpiledJs: '', durationMs: performance.now() - startedAt, error: compileError });
    return;
  }

  // Notify of successful transpile (UI can show transpiled pane)
  post({ type: 'transpiled', id, js: transpiledJs });

  // Step 2: Patch console + execute
  const logs: Array<{ level: LogLevel; args: string[]; ts: number; time: number }> = [];
  const sendLog = (level: LogLevel, args: unknown[]) => {
    const rendered = args.map((a) => safeStringify(a));
    logs.push({ level, args: rendered, ts: Date.now(), time: performance.now() - startedAt });
    // Stream live as the run progresses
    post({ type: 'log', id, level, args: rendered, ts: Date.now(), time: performance.now() - startedAt });
  };

  const originalConsole = {
    log: console.log,
    info: console.info,
    warn: console.warn,
    error: console.error,
    debug: console.debug,
  };
  console.log = (...args: unknown[]) => sendLog('log', args);
  console.info = (...args: unknown[]) => sendLog('info', args);
  console.warn = (...args: unknown[]) => sendLog('warn', args);
  console.error = (...args: unknown[]) => sendLog('error', args);
  console.debug = (...args: unknown[]) => sendLog('debug', args);

  let executionError: string | null = null;
  let evalResult: unknown = undefined;

  try {
    // Build a safe-ish wrapper. The worker itself is a separate global scope.
    // We expose a `module`-like surface: a simple `__result` variable to capture
    // top-level return values. Using a Function constructor is the standard
    // sandbox pattern in a Worker (it can't access the host page at all).
    const wrapped = `"use strict";
${transpiledJs}
;`;
    const fn = new Function(wrapped);
    evalResult = fn();
  } catch (err) {
    executionError = err instanceof Error ? (err.stack || err.message) : String(err);
  } finally {
    console.log = originalConsole.log;
    console.info = originalConsole.info;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
    console.debug = originalConsole.debug;
  }

  if (executionError) {
    post({ type: 'log', id, level: 'error', args: [`[Runtime Error]\n${executionError}`], ts: Date.now(), time: performance.now() - startedAt });
  } else if (evalResult !== undefined) {
    sendLog('info', ['⟶ result', evalResult]);
  }

  post({
    type: 'done',
    id,
    transpiledJs,
    durationMs: performance.now() - startedAt,
    error: executionError,
    result: evalResult !== undefined ? safeStringify(evalResult) : undefined,
  });

  runCounter++;
};

export {};
