import { create } from 'zustand'
import { tsRunner } from './ts-runner'
import { defaultTheme, themes } from './themes.ts'

export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug'

export interface ConsoleLog {
  id: string
  timestamp: number
  level: LogLevel
  message: string
  data?: unknown
}

export interface Snippet {
  id: string
  name: string
  description: string
  category: string
  code: string
}

interface RunTSState {
  code: string
  transpiledCode: string
  logs: ConsoleLog[]
  cursorLine: number
  cursorColumn: number
  theme: string
  sidebarCollapsed: boolean
  transpiledVisible: boolean
  selectedSnippetId: string | null
  isRunning: boolean
  lastRunAt: number | null
  lastRunDurationMs: number | null
  errorCount: number
}

interface RunTSActions {
  setCode: (code: string) => void
  setCursorPosition: (line: number, column: number) => void
  setTheme: (id: string) => void
  toggleSidebar: () => void
  toggleTranspiledView: () => void
  setTranspiledVisible: (visible: boolean) => void
  selectSnippet: (id: string | null) => void
  addLog: (level: LogLevel, message: string, data?: unknown) => void
  clearLogs: () => void
  runCode: () => Promise<void>
}

const initialCode = `// Welcome to RunTS — a desktop TypeScript playground.
// Try editing this code and press Ctrl+Enter (or Cmd+Enter) to run it.

interface User {
  id: number;
  name: string;
}

async function fetchUser(id: number): Promise<User> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ id, name: \`User #\${id}\` });
    }, 200);
  });
}

async function main() {
  const user = await fetchUser(42);
  console.log('Fetched user:', user);
  console.warn('This is a sample warning');
  console.info('Runtime ready');
}

main().catch(console.error);
`

let runCounter = 0

const THEME_STORAGE_KEY = 'runts-theme'

function readStoredTheme(): string {
  if (typeof window === 'undefined') return defaultTheme
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored && themes.some((t) => t.id === stored)) {
      return stored
    }
  } catch {
    // localStorage may be unavailable in sandboxed contexts
  }
  return defaultTheme
}

function createLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const useRunTSStore = create<RunTSState & RunTSActions>((set, get) => ({
  code: initialCode,
  transpiledCode: '',
  logs: [],
  cursorLine: 1,
  cursorColumn: 1,
  theme: readStoredTheme(),
  sidebarCollapsed: false,
  transpiledVisible: true,
  selectedSnippetId: null,
  isRunning: false,
  lastRunAt: null,
  lastRunDurationMs: null,
  errorCount: 0,

  setCode: (code) => set({ code }),

  setCursorPosition: (cursorLine, cursorColumn) => set({ cursorLine, cursorColumn }),

  setTheme: (id) => {
    if (!themes.some((t) => t.id === id)) return
    set({ theme: id })
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', id)
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id)
    } catch {
      // localStorage may be unavailable in sandboxed contexts
    }
  },

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  toggleTranspiledView: () => set((state) => ({ transpiledVisible: !state.transpiledVisible })),

  setTranspiledVisible: (transpiledVisible) => set({ transpiledVisible }),

  selectSnippet: (id) => {
    const snippet = sampleSnippets.find((s) => s.id === id)
    if (snippet) {
      set({ selectedSnippetId: id, code: snippet.code })
    } else {
      set({ selectedSnippetId: null })
    }
  },

  addLog: (level, message, data) =>
    set((state) => ({
      logs: [
        ...state.logs,
        { id: createLogId(), timestamp: Date.now(), level, message, data },
      ],
    })),

  clearLogs: () => set({ logs: [], errorCount: 0 }),

  runCode: async () => {
    const code = get().code
    const runId = ++runCounter

    set({ isRunning: true, logs: [], transpiledCode: '' })

    try {
      tsRunner.run(
        code,
        {
          onTranspiled: (js) => {
            if (runCounter !== runId) return
            set({ transpiledCode: js })
          },
          onLog: (entry) => {
            if (runCounter !== runId) return
            set((state) => ({
              logs: [
                ...state.logs,
                {
                  id: createLogId(),
                  timestamp: entry.ts,
                  level: entry.level,
                  message: entry.args.join(' '),
                  data: entry.args.length > 1 ? entry.args : undefined,
                },
              ],
            }))
          },
          onDone: ({ durationMs }) => {
            if (runCounter !== runId) return
            const state = get()
            const errorCount = state.logs.filter((l) => l.level === 'error').length
            set({
              isRunning: false,
              lastRunAt: Date.now(),
              lastRunDurationMs: durationMs,
              errorCount,
            })
          },
        },
        { loader: 'ts', target: 'es2020' },
      )
    } catch (err) {
      set({
        isRunning: false,
        logs: [
          ...get().logs,
          {
            id: createLogId(),
            timestamp: Date.now(),
            level: 'error',
            message: `Failed to start run: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
      })
    }
  },
}))

export const sampleSnippets: Snippet[] = [
  // Basics
  { id: 'basic-hello', category: 'Basics', name: 'Hello TypeScript', description: 'A simple typed greeting function.', code: `function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

console.log(greet('TypeScript'));
` },
  { id: 'basic-types', category: 'Basics', name: 'Primitive Types', description: 'Explore string, number, boolean, and arrays.', code: `const userName: string = 'Ada';
const age: number = 36;
const isActive: boolean = true;
const tags: string[] = ['engineer', 'pioneer'];

console.log(userName, age, isActive, tags);
` },
  { id: 'basic-union', category: 'Basics', name: 'Union Types', description: 'Variables that accept multiple types.', code: `type Status = 'loading' | 'success' | 'error';
let current: Status = 'loading';
current = 'success';

console.log('Current status:', current);
` },
  { id: 'basic-interface', category: 'Basics', name: 'Interfaces', description: 'Shape objects with interfaces.', code: `interface Point {
  x: number;
  y: number;
}

const origin: Point = { x: 0, y: 0 };
console.log(origin);
` },
  { id: 'basic-alias', category: 'Basics', name: 'Type Aliases', description: 'Create reusable type definitions.', code: `type ID = string | number;

const userId: ID = 1001;
console.log('User ID:', userId);
` },
  { id: 'basic-inference', category: 'Basics', name: 'Type Inference', description: 'Let TypeScript infer the type.', code: `const message = 'No annotation needed';
const count = 42;

console.log(message, count);
` },

  // Functions
  { id: 'fn-typed', category: 'Functions', name: 'Typed Parameters', description: 'Add types to function parameters and return values.', code: `function add(a: number, b: number): number {
  return a + b;
}

console.log(add(10, 20));
` },
  { id: 'fn-optional', category: 'Functions', name: 'Optional Parameters', description: 'Make parameters optional with ?.', code: `function buildName(first: string, last?: string): string {
  return last ? \`\${first} \${last}\` : first;
}

console.log(buildName('Grace'));
console.log(buildName('Grace', 'Hopper'));
` },
  { id: 'fn-default', category: 'Functions', name: 'Default Values', description: 'Use default parameter values.', code: `function greet(name: string = 'World'): string {
  return \`Hello, \${name}!\`;
}

console.log(greet());
console.log(greet('RunTS'));
` },
  { id: 'fn-arrow', category: 'Functions', name: 'Arrow Functions', description: 'Concise arrow functions with types.', code: `const multiply = (a: number, b: number): number => a * b;

console.log(multiply(6, 7));
` },
  { id: 'fn-overloads', category: 'Functions', name: 'Function Overloads', description: 'Multiple call signatures for one function.', code: `function combine(a: string, b: string): string;
function combine(a: number, b: number): number;
function combine(a: string | number, b: string | number): string | number {
  return (a as never) + (b as never);
}

console.log(combine('Hello, ', 'world'));
console.log(combine(5, 10));
` },
  { id: 'fn-callback', category: 'Functions', name: 'Callback Types', description: 'Type callback parameters.', code: `function repeat(n: number, callback: (i: number) => void): void {
  for (let i = 0; i < n; i++) {
    callback(i);
  }
}

repeat(3, (i) => console.log(\`Index: \${i}\`));
` },

  // Async
  { id: 'async-promise', category: 'Async', name: 'Basic Promise', description: 'Create and consume a Promise.', code: `function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  await delay(300);
  console.log('Done waiting');
}

run();
` },
  { id: 'async-fetch', category: 'Async', name: 'Fetch Pattern', description: 'Mock fetching typed data.', code: `interface User {
  id: number;
  name: string;
}

function fetchUser(id: number): Promise<User> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ id, name: \`User #\${id}\` }), 200);
  });
}

async function main() {
  const user = await fetchUser(1);
  console.log(user);
}

main();
` },
  { id: 'async-all', category: 'Async', name: 'Promise.all', description: 'Wait for multiple promises.', code: `async function loadItems() {
  const items = await Promise.all([
    Promise.resolve('a'),
    Promise.resolve('b'),
    Promise.resolve('c'),
  ]);
  console.log(items);
}

loadItems();
` },
  { id: 'async-race', category: 'Async', name: 'Promise.race', description: 'Use the first settled promise.', code: `const fast = new Promise<string>((resolve) => setTimeout(() => resolve('fast'), 100));
const slow = new Promise<string>((resolve) => setTimeout(() => resolve('slow'), 300));

Promise.race([fast, slow]).then((winner) => console.log(winner));
` },
  { id: 'async-error', category: 'Async', name: 'Async Error Handling', description: 'Catch errors in async functions.', code: `async function mightFail(): Promise<void> {
  throw new Error('Something went wrong');
}

async function safeRun() {
  try {
    await mightFail();
  } catch (err) {
    console.error('Caught:', (err as Error).message);
  }
}

safeRun();
` },
  { id: 'async-sequential', category: 'Async', name: 'Sequential Requests', description: 'Run async tasks one after another.', code: `async function steps() {
  console.log('Step 1');
  await new Promise((r) => setTimeout(r, 100));
  console.log('Step 2');
  await new Promise((r) => setTimeout(r, 100));
  console.log('Step 3');
}

steps();
` },

  // Generics
  { id: 'generic-fn', category: 'Generics', name: 'Generic Function', description: 'A function that works with any type.', code: `function identity<T>(value: T): T {
  return value;
}

console.log(identity<string>('hello'));
console.log(identity<number>(42));
` },
  { id: 'generic-array', category: 'Generics', name: 'Generic Arrays', description: 'Type-safe array helpers.', code: `function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

console.log(first([1, 2, 3]));
console.log(first(['a', 'b', 'c']));
` },
  { id: 'generic-constraint', category: 'Generics', name: 'Constraints', description: 'Restrict generic types with constraints.', code: `function logLength<T extends { length: number }>(item: T): void {
  console.log(item.length);
}

logLength('hello');
logLength([1, 2, 3]);
` },
  { id: 'generic-stack', category: 'Generics', name: 'Generic Stack', description: 'A reusable stack data structure.', code: `class Stack<T> {
  private items: T[] = [];
  push(item: T) { this.items.push(item); }
  pop(): T | undefined { return this.items.pop(); }
  peek(): T | undefined { return this.items[this.items.length - 1]; }
}

const nums = new Stack<number>();
nums.push(10);
nums.push(20);
console.log(nums.pop());
` },
  { id: 'generic-map', category: 'Generics', name: 'Generic Mapping', description: 'Map one type to another.', code: `function mapArray<T, U>(arr: T[], fn: (item: T) => U): U[] {
  return arr.map(fn);
}

const lengths = mapArray(['apple', 'banana'], (s) => s.length);
console.log(lengths);
` },
  { id: 'generic-pair', category: 'Generics', name: 'Generic Pair', description: 'Store two related values.', code: `type Pair<K, V> = [K, V];

const entry: Pair<string, number> = ['score', 100];
console.log(entry);
` },

  // Classes
  { id: 'class-basic', category: 'Classes', name: 'Basic Class', description: 'Define a class with typed properties.', code: `class Greeter {
  greeting: string;

  constructor(message: string) {
    this.greeting = message;
  }

  greet() {
    return 'Hello, ' + this.greeting;
  }
}

const greeter = new Greeter('world');
console.log(greeter.greet());
` },
  { id: 'class-inheritance', category: 'Classes', name: 'Inheritance', description: 'Extend a base class.', code: `class Animal {
  constructor(public name: string) {}
  move(distance: number = 0) {
    console.log(\`\${this.name} moved \${distance}m\`);
  }
}

class Dog extends Animal {
  bark() {
    console.log('Woof!');
  }
}

const dog = new Dog('Rex');
dog.bark();
dog.move(10);
` },
  { id: 'class-access', category: 'Classes', name: 'Access Modifiers', description: 'Use public, private, and protected.', code: `class Account {
  constructor(
    public owner: string,
    private balance: number,
  ) {}

  deposit(amount: number): void {
    this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
}

const acc = new Account('Ada', 100);
acc.deposit(50);
console.log(acc.getBalance());
` },
  { id: 'class-readonly', category: 'Classes', name: 'Readonly Properties', description: 'Immutable class properties.', code: `class Point {
  constructor(readonly x: number, readonly y: number) {}
}

const p = new Point(3, 4);
console.log(p.x, p.y);
` },
  { id: 'class-abstract', category: 'Classes', name: 'Abstract Classes', description: 'Base classes that cannot be instantiated.', code: `abstract class Shape {
  abstract area(): number;
}

class Circle extends Shape {
  constructor(private radius: number) { super(); }
  area(): number {
    return Math.PI * this.radius ** 2;
  }
}

console.log(new Circle(5).area());
` },
  { id: 'class-interface', category: 'Classes', name: 'Implements Interface', description: 'Make a class satisfy an interface.', code: `interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string) {
    console.log('[LOG]', message);
  }
}

new ConsoleLogger().log('Hello');
` },

  // DOM
  { id: 'dom-types', category: 'DOM', name: 'DOM Element Types', description: 'Type-safe element selection.', code: `const button = document.querySelector<HTMLButtonElement>('#run');
const input = document.querySelector<HTMLInputElement>('#name');

console.log('button:', button);
console.log('input:', input);
` },
  { id: 'dom-event', category: 'DOM', name: 'Event Types', description: 'Typed event handlers.', code: `function handleClick(event: MouseEvent): void {
  console.log('Clicked at', event.clientX, event.clientY);
}

const btn = document.querySelector('button');
btn?.addEventListener('click', handleClick);
` },
  { id: 'dom-cast', category: 'DOM', name: 'Type Assertions', description: 'Tell TypeScript the element type.', code: `const canvas = document.getElementById('canvas') as HTMLCanvasElement;
console.log(canvas);
` },
  { id: 'dom-storage', category: 'DOM', name: 'LocalStorage Wrapper', description: 'A typed wrapper around localStorage.', code: `function save<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function load<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

save('settings', { theme: 'one-dark' });
console.log(load<{ theme: string }>('settings'));
` },
  { id: 'dom-interval', category: 'DOM', name: 'Timers', description: 'TypeScript-typed setInterval and cleanup.', code: `let count = 0;
const id = setInterval(() => {
  count++;
  console.log('tick', count);
  if (count >= 3) clearInterval(id);
}, 200);
` },
  { id: 'dom-fetch-dom', category: 'DOM', name: 'Update DOM', description: 'Safely update DOM content.', code: `const output = document.getElementById('output');
if (output) {
  output.textContent = 'Updated from TypeScript';
}
` },

  // Promises
  { id: 'promise-create', category: 'Promises', name: 'Create a Promise', description: 'Wrap async work in a Promise.', code: `function wait(ms: number): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(\`Waited \${ms}ms\`), ms);
  });
}

wait(300).then((msg) => console.log(msg));
` },
  { id: 'promise-chain', category: 'Promises', name: 'Chaining', description: 'Chain .then calls.', code: `function double(n: number): Promise<number> {
  return Promise.resolve(n * 2);
}

double(5)
  .then((v) => double(v))
  .then((v) => console.log(v));
` },
  { id: 'promise-catch', category: 'Promises', name: 'Catch Errors', description: 'Handle rejected promises.', code: `function risky(): Promise<void> {
  return Promise.reject(new Error('Oops'));
}

risky().catch((err) => console.error('Handled:', err.message));
` },
  { id: 'promise-finally', category: 'Promises', name: 'Finally Block', description: 'Run cleanup after a promise.', code: `function load(): Promise<string> {
  return Promise.resolve('loaded');
}

load()
  .then((data) => console.log(data))
  .finally(() => console.log('Cleanup complete'));
` },
  { id: 'promise-resolve', category: 'Promises', name: 'Static Resolve', description: 'Create an immediately resolved promise.', code: `Promise.resolve(42).then((value) => console.log(value));
` },
  { id: 'promise-reject', category: 'Promises', name: 'Static Reject', description: 'Create an immediately rejected promise.', code: `Promise.reject(new Error('fail')).catch((err) => console.error(err.message));
` },
]

export function getSnippetsByCategory(): Record<string, Snippet[]> {
  return sampleSnippets.reduce<Record<string, Snippet[]>>((acc, snippet) => {
    if (!acc[snippet.category]) acc[snippet.category] = []
    acc[snippet.category].push(snippet)
    return acc
  }, {})
}
