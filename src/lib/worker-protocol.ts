// Shared types for the Web Worker protocol.
// Kept in `lib/` so both the main thread and the worker can import them safely.

export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

export interface WorkerRunOptions {
  /** esbuild loader to use. Defaults to 'ts'. */
  loader?: 'ts' | 'tsx' | 'js' | 'jsx';
  /** Target JS version. Defaults to 'es2020'. */
  target?: 'es2015' | 'es2017' | 'es2018' | 'es2019' | 'es2020' | 'es2021' | 'es2022' | 'esnext';
}

export type WorkerInbound =
  | {
      type: 'run';
      id: string;
      code: string;
      options?: WorkerRunOptions;
    }
  | {
      type: 'cancel';
      id: string;
    };

export type WorkerOutbound =
  | {
      type: 'transpiled';
      id: string;
      js: string;
    }
  | {
      type: 'log';
      id: string;
      level: LogLevel;
      args: string[];
      ts: number;
      time: number;
    }
  | {
      type: 'done';
      id: string;
      transpiledJs: string;
      durationMs: number;
      error?: string | null;
      result?: string;
    }
  | {
      type: 'ready';
    };
