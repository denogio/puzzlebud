// The few Node APIs the scripts and tests use, typed by hand. The project's
// only dependency is the TypeScript compiler (docs/DECISIONS.md), so there is
// no @types/node: add a line here when a script needs another Node function.

declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  exit(code?: number): never;
};

interface Buffer extends Uint8Array {
  toString(encoding?: string, start?: number, end?: number): string;
  write(text: string, offset: number, encoding?: string): number;
  readUInt32BE(offset: number): number;
  writeUInt32BE(value: number, offset: number): number;
  copy(target: Uint8Array, targetStart?: number): number;
  subarray(start?: number, end?: number): Buffer;
}
declare const Buffer: {
  from(data: string | ArrayLike<number> | ArrayBufferLike, encoding?: string): Buffer;
  alloc(size: number, fill?: number): Buffer;
  concat(list: readonly Uint8Array[]): Buffer;
};

interface ImportMeta {
  url: string;
}

declare module 'node:fs' {
  export function readFileSync(path: string | URL): Buffer;
  export function readFileSync(path: string | URL, encoding: string): string;
  export function writeFileSync(path: string | URL, data: string | Uint8Array): void;
  export function readdirSync(path: string | URL): string[];
  export function existsSync(path: string | URL): boolean;
}

declare module 'node:fs/promises' {
  export interface Dirent { name: string; isDirectory(): boolean; isFile(): boolean }
  export interface Stats { isDirectory(): boolean; isFile(): boolean; size: number }
  export function readFile(path: string | URL): Promise<Buffer>;
  export function readFile(path: string | URL, encoding: string): Promise<string>;
  export function writeFile(path: string | URL, data: string | Uint8Array): Promise<void>;
  export function mkdir(path: string, opts?: { recursive?: boolean }): Promise<string | undefined>;
  export function mkdtemp(prefix: string): Promise<string>;
  export function rm(path: string, opts?: { recursive?: boolean; force?: boolean }): Promise<void>;
  export function readdir(path: string): Promise<string[]>;
  export function readdir(path: string, opts: { withFileTypes: true }): Promise<Dirent[]>;
  export function stat(path: string): Promise<Stats>;
}

declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function resolve(...parts: string[]): string;
  export function relative(from: string, to: string): string;
  export function dirname(path: string): string;
  export function basename(path: string, ext?: string): string;
  export function extname(path: string): string;
  export function normalize(path: string): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}

declare module 'node:os' {
  export function tmpdir(): string;
}

declare module 'node:module' {
  export function stripTypeScriptTypes(code: string, opts?: { mode?: 'strip' | 'transform'; sourceMap?: boolean; sourceUrl?: string }): string;
}

declare module 'node:crypto' {
  interface Hash { update(data: string | Uint8Array): Hash; digest(encoding: 'hex' | 'base64'): string }
  export function createHash(algorithm: string): Hash;
}

declare module 'node:zlib' {
  export function inflateSync(data: Uint8Array): Buffer;
  export function deflateSync(data: Uint8Array): Buffer;
}

declare module 'node:http' {
  interface IncomingMessage { url?: string; method?: string }
  interface ServerResponse {
    writeHead(status: number, headers?: Record<string, string>): ServerResponse;
    end(body?: string | Uint8Array): void;
  }
  interface Server { listen(port: number, cb?: () => void): Server }
  export function createServer(handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<unknown>): Server;
}

declare module 'node:test' {
  type Fn = () => void | Promise<void>;
  export function test(name: string, fn: Fn): Promise<void>;
  export function test(name: string, opts: { skip?: boolean | string; timeout?: number }, fn: Fn): Promise<void>;
}

declare module 'node:assert/strict' {
  interface Assert {
    (value: unknown, message?: string): asserts value;
    ok(value: unknown, message?: string): asserts value;
    equal<T>(actual: unknown, expected: T, message?: string): asserts actual is T;
    notEqual(actual: unknown, expected: unknown, message?: string): void;
    deepEqual<T>(actual: unknown, expected: T, message?: string): asserts actual is T;
    notDeepEqual(actual: unknown, expected: unknown, message?: string): void;
    match(value: string, re: RegExp, message?: string): void;
    doesNotMatch(value: string, re: RegExp, message?: string): void;
    throws(fn: () => unknown, expected?: RegExp | Function | object, message?: string): void;
    rejects(fn: Promise<unknown> | (() => Promise<unknown>), expected?: RegExp | Function | object, message?: string): Promise<void>;
    fail(message?: string): never;
  }
  const assert: Assert;
  export default assert;
}
