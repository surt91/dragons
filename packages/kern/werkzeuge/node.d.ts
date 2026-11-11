/**
 * Die wenigen Node-Schnittstellen, die die Werkzeuge brauchen (der Kern hat bewusst keine Node-Typen).
 */
declare module 'node:fs' {
  export function writeFileSync(pfad: string, inhalt: string): void;
  export function readFileSync(pfad: string, kodierung: 'utf8'): string;
  export function mkdirSync(pfad: string, optionen?: { readonly recursive?: boolean }): void;
}

declare module 'node:child_process' {
  interface Datenstrom {
    on(ereignis: 'data', rueckruf: (daten: { toString(): string }) => void): void;
  }
  interface Kindprozess {
    readonly stdout: Datenstrom;
    readonly stderr: Datenstrom;
    on(ereignis: 'close', rueckruf: (code: number | null) => void): void;
  }
  export function spawn(befehl: string, argumente: readonly string[]): Kindprozess;
}
