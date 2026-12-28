/**
 * Die wenigen Node-Schnittstellen, die die Browser-Prüfungen brauchen (das Projekt hat bewusst keine Node-Typen; wie
 * `packages/kern/werkzeuge/node.d.ts`).
 */
declare module 'node:fs' {
  export function readFileSync(pfad: string, kodierung: 'utf8'): string;
  export function readFileSync(pfad: string, kodierung: 'base64'): string;
  export function writeFileSync(pfad: string, inhalt: string): void;
  export function mkdirSync(pfad: string, optionen?: { readonly recursive?: boolean }): void;
  export function rmSync(pfad: string, optionen?: { recursive?: boolean; force?: boolean }): void;
}

declare module 'node:path' {
  export function join(...teile: string[]): string;
  export function dirname(pfad: string): string;
  export function relative(von: string, nach: string): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}

declare const Buffer: { from(text: string, kodierung?: 'base64'): Uint8Array };
declare const process: { readonly env: Record<string, string | undefined> };
declare const console: { log(...werte: unknown[]): void; error(...werte: unknown[]): void };
