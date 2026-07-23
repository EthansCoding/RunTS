// Curated learning snippets organized by category.
// Each snippet is a self-contained TypeScript example designed to teach a concept.

export interface Snippet {
  id: string;
  name: string;
  description: string;
  category: SnippetCategory;
  code: string;
}

export type SnippetCategory =
  | 'Getting Started'
  | 'Variables & Types'
  | 'Functions'
  | 'Arrays & Objects'
  | 'Async'
  | 'Classes & OOP'
  | 'Generics'
  | 'Utility Types'
  | 'DOM'
  | 'Algorithms';

export const snippetCategories: SnippetCategory[] = [
  'Getting Started',
  'Variables & Types',
  'Functions',
  'Arrays & Objects',
  'Async',
  'Classes & OOP',
  'Generics',
  'Utility Types',
  'DOM',
  'Algorithms',
];

export const snippets: Snippet[] = [
  // Getting Started
  {
    id: 'hello-world',
    name: 'Hello, RunTS!',
    description: 'Your first snippet — print to the console.',
    category: 'Getting Started',
    code: `// Welcome to RunTS!
// Edit this code and watch the console update live.

const greeting: string = "Hello, RunTS!";
console.log(greeting);
console.info("This is an info message");
console.warn("Warnings show in yellow");
console.error("Errors show in red");
`,
  },
  {
    id: 'console-types',
    name: 'Console Output Types',
    description: 'Explore what the console can render.',
    category: 'Getting Started',
    code: `// The RunTS console renders any JavaScript value beautifully.

console.log("string, number, boolean");
console.log(42, 3.14, true, false);
console.log(null, undefined);

console.log("Arrays keep their shape:");
console.log([1, 2, 3, "four", true]);

console.log("Objects are pretty-printed:");
console.log({ name: "Ada", role: "Pioneer", born: 1815 });

console.log("Nested structures unfold:");
console.log({
  user: {
    id: 1,
    tags: ["admin", "beta"],
    meta: { lastSeen: new Date().toISOString() },
  },
});

console.log("Maps and Sets too:");
console.log(new Map([["a", 1], ["b", 2]]));
console.log(new Set([1, 2, 3, 3, 2]));
`,
  },

  // Variables & Types
  {
    id: 'primitive-types',
    name: 'Primitive Types',
    description: 'TypeScript primitive types and inference.',
    category: 'Variables & Types',
    code: `// TypeScript has the same primitives as JavaScript,
// plus a few extra literal types.

let name: string = "RunTS";
let version: number = 1.0;
let isAwesome: boolean = true;
let nothing: null = null;
let notDefined: undefined = undefined;

// Type inference: TS figures out the type from the value.
let inferredString = "no annotation needed";
let inferredNumber = 42;

// Literal types are very specific.
let direction: "north" | "south" | "east" | "west" = "north";
let diceRoll: 1 | 2 | 3 | 4 | 5 | 6 = 4;

console.log({ name, version, isAwesome, direction, diceRoll });
`,
  },
  {
    id: 'unions-narrowing',
    name: 'Unions & Narrowing',
    description: 'Combine types and let TS narrow them down.',
    category: 'Variables & Types',
    code: `// A value can be one of several types. TypeScript narrows
// the type based on what you check.

type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number }
  | { kind: "rect"; width: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "square":
      return shape.side ** 2;
    case "rect":
      return shape.width * shape.height;
  }
}

console.log("circle", area({ kind: "circle", radius: 5 }));
console.log("square", area({ kind: "square", side: 4 }));
console.log("rect",   area({ kind: "rect", width: 3, height: 7 }));
`,
  },

  // Functions
  {
    id: 'function-types',
    name: 'Function Types',
    description: 'Parameter and return types, optional and default params.',
    category: 'Functions',
    code: `// Function signatures can be annotated end-to-end.

function greet(name: string, title?: string): string {
  return \`Hello, \${title ? title + " " : ""}\${name}!\`;
}

const add = (a: number, b: number = 0): number => a + b;

function sum(...nums: number[]): number {
  return nums.reduce((acc, n) => acc + n, 0);
}

console.log(greet("Ada"));
console.log(greet("Lovelace", "Countess"));
console.log(add(2, 3));
console.log(sum(1, 2, 3, 4, 5));
`,
  },
  {
    id: 'higher-order',
    name: 'Higher-Order Functions',
    description: 'Functions that take or return other functions.',
    category: 'Functions',
    code: `// Functions are first-class values in TypeScript.

type Predicate<T> = (value: T) => boolean;
type Mapper<T, U> = (value: T) => U;

function filter<T>(arr: T[], pred: Predicate<T>): T[] {
  const out: T[] = [];
  for (const v of arr) if (pred(v)) out.push(v);
  return out;
}

function map<T, U>(arr: T[], fn: Mapper<T, U>): U[] {
  return arr.map(fn);
}

const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const even = filter(numbers, (n) => n % 2 === 0);
const squares = map(even, (n) => n * n);

console.log("even:", even);
console.log("squares:", squares);
`,
  },

  // Arrays & Objects
  {
    id: 'array-methods',
    name: 'Array Methods',
    description: 'Modern array operations: map, filter, reduce.',
    category: 'Arrays & Objects',
    code: `const products = [
  { name: "Coffee", price: 4.5, stock: 12 },
  { name: "Tea",    price: 3.0, stock: 0  },
  { name: "Cake",   price: 6.5, stock: 3  },
];

// In-stock items only
const inStock = products.filter((p) => p.stock > 0);

// Apply a 10% discount and format
const discounted = inStock.map((p) => ({
  ...p,
  salePrice: Number((p.price * 0.9).toFixed(2)),
}));

// Total revenue if everything sold
const total = discounted.reduce((sum, p) => sum + p.salePrice * p.stock, 0);

console.table(discounted);
console.log("Total potential revenue:", total.toFixed(2));
`,
  },
  {
    id: 'destructuring-spread',
    name: 'Destructuring & Spread',
    description: 'Pull values apart and combine objects cleanly.',
    category: 'Arrays & Objects',
    code: `const user = {
  id: 42,
  name: "Grace",
  role: "admin",
  meta: { lastLogin: "2026-01-01", theme: "one-dark" },
};

// Object destructuring with rename + default + nested
const {
  name: userName,
  role = "guest",
  meta: { theme },
} = user;

// Array destructuring
const coords: [number, number, number] = [10, 20, 30];
const [x, y, z] = coords;

// Spread to clone and merge
const updated = { ...user, role: "owner", joined: new Date() };

console.log({ userName, role, theme, coords: [x, y, z] });
console.log("updated:", updated);
`,
  },

  // Async
  {
    id: 'promises',
    name: 'Promises',
    description: 'Create and chain promises.',
    category: 'Async',
    code: `function delay<T>(value: T, ms = 200): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

async function loadUser(id: number) {
  const base = await delay({ id, name: "User " + id }, 100);
  const email = await delay(\`user\${id}@example.com\`, 100);
  return { ...base, email };
}

(async () => {
  const t0 = performance.now();
  const user = await loadUser(7);
  const elapsed = (performance.now() - t0).toFixed(0);
  console.log(\`loaded in \${elapsed}ms:\`, user);
})();
`,
  },
  {
    id: 'parallel-async',
    name: 'Parallel Async',
    description: 'Run independent async work concurrently.',
    category: 'Async',
    code: `function fakeFetch<T>(label: string, value: T, ms: number): Promise<T> {
  return new Promise((r) => setTimeout(() => { console.log("got", label); r(value); }, ms));
}

async function sequential() {
  const t0 = performance.now();
  const a = await fakeFetch("a", 1, 300);
  const b = await fakeFetch("b", 2, 300);
  return { a, b, ms: (performance.now() - t0).toFixed(0) };
}

async function parallel() {
  const t0 = performance.now();
  const [a, b] = await Promise.all([
    fakeFetch("a", 1, 300),
    fakeFetch("b", 2, 300),
  ]);
  return { a, b, ms: (performance.now() - t0).toFixed(0) };
}

(async () => {
  console.log("sequential:", await sequential());
  console.log("parallel:  ", await parallel());
})();
`,
  },

  // Classes & OOP
  {
    id: 'class-basics',
    name: 'Classes',
    description: 'Classes with types, access modifiers, and methods.',
    category: 'Classes & OOP',
    code: `class Counter {
  private count = 0;
  readonly label: string;

  constructor(label: string) {
    this.label = label;
  }

  inc(by = 1): number {
    this.count += by;
    return this.count;
  }

  get value(): number {
    return this.count;
  }
}

const c = new Counter("hits");
c.inc();
c.inc(5);
console.log(\`\${c.label}: \${c.value}\`);
`,
  },

  // Generics
  {
    id: 'generics-basics',
    name: 'Generics',
    description: 'Write reusable code that preserves types.',
    category: 'Generics',
    code: `// A function that works for any type, without losing type info.
function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

const n = first([1, 2, 3]);      // number | undefined
const s = first(["a", "b"]);     // string | undefined

console.log("first number:", n);
console.log("first string:", s);

// Generic interface
interface Box<T> {
  value: T;
  map<U>(fn: (v: T) => U): Box<U>;
}

function box<T>(v: T): Box<T> {
  return {
    value: v,
    map<U>(fn: (v: T) => U): Box<U> { return box(fn(v)); },
  };
}

const result = box(10).map((n) => n * 2).map((n) => \`value is \${n}\`);
console.log(result.value);
`,
  },

  // Utility Types
  {
    id: 'utility-types',
    name: 'Built-in Utility Types',
    description: 'Pick, Omit, Partial, Record, and friends.',
    category: 'Utility Types',
    code: `interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
  createdAt: Date;
}

type PublicProfile = Omit<User, "email" | "createdAt">;
type DraftUser    = Partial<User>;
type UserPatch    = Pick<User, "name" | "email">;
type Role         = User["role"];

const profile: PublicProfile = { id: 1, name: "Ada", role: "admin" };
const draft: DraftUser = { name: "WIP" };
const patch: UserPatch = { name: "Grace", email: "grace@example.com" };

const roleMap: Record<Role, string> = {
  admin: "Full access",
  user:  "Standard access",
};

console.log({ profile, draft, patch, roleMap });
`,
  },

  // DOM
  {
    id: 'dom-pretty',
    name: 'DOM Helpers (No-op in sandbox)',
    description: 'Compile-time DOM typing. The sandbox blocks runtime DOM access.',
    category: 'DOM',
    code: `// TypeScript gives you full DOM types at compile time.
// (The RunTS sandbox doesn't expose a real document object,
// so the calls below are typed but not executed here.)

function $(selector: string): Element | null {
  return document.querySelector(selector);
}

function on<K extends keyof HTMLElementEventMap>(
  el: HTMLElement,
  event: K,
  handler: (e: HTMLElementEventMap[K]) => void,
): void {
  el.addEventListener(event, handler);
}

// Build a typed element creator
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  for (const c of children) node.append(c);
  return node;
}

console.log("DOM helpers compiled. Try them in a browser console.");
`,
  },

  // Algorithms
  {
    id: 'fib-memo',
    name: 'Memoized Fibonacci',
    description: 'Classic DP with a Map-based memo.',
    category: 'Algorithms',
    code: `function fib(n: number, memo = new Map<number, number>()): number {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n)!;
  const v = fib(n - 1, memo) + fib(n - 2, memo);
  memo.set(n, v);
  return v;
}

for (let i = 0; i <= 20; i++) {
  console.log(\`fib(\${i}) = \${fib(i)}\`);
}
`,
  },
  {
    id: 'sort-with-types',
    name: 'Typed Sort Comparator',
    description: 'Generic sort with a typed comparator.',
    category: 'Algorithms',
    code: `interface Person { name: string; age: number; }

const people: Person[] = [
  { name: "Ada",    age: 36 },
  { name: "Grace",  age: 85 },
  { name: "Linus",  age: 55 },
  { name: "Alan",   age: 41 },
];

function byKey<T, K extends keyof T>(key: K): (a: T, b: T) => number {
  return (a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0);
}

const byAge = byKey<Person, "age">("age");
const byName = byKey<Person, "name">("name");

console.log("by age:", [...people].sort(byAge));
console.log("by name:", [...people].sort(byName));
`,
  },
];
