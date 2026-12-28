import { describe, expect, it } from 'vitest';
import { TEXT, TITEL, schriftImBild } from '../src/minispiele/schrift.ts';

interface Fs {
  readFileSync(p: URL, k: 'utf8'): string;
  readdirSync(p: URL, o: { recursive: true }): string[];
}
const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): Fs } }).process.getBuiltinModule('node:fs');
const GRUNDLAGEN = fs.readFileSync(new URL('../src/stil/grundlagen.css', import.meta.url), 'utf8');
const MINISPIELE = new URL('../src/minispiele/', import.meta.url);

describe('Schriften im Bild der Minispiele', () => {
  it('sind dieselben wie in der Oberfläche', () => {
    const variable = (name: string) => new RegExp(`--${name}: ([^;]+);`).exec(GRUNDLAGEN)?.[1];
    expect(TITEL).toBe(variable('schrift-titel'));
    expect(TEXT).toBe(variable('schrift-text'));
  });

  it('kleine Beschriftungen bleiben in Atkinson, die Schrift wechselt beim Schrumpfen nicht', () => {
    expect(schriftImBild('schild', 13)).toMatch(/^700 13px 'Atkinson/);
    expect(schriftImBild('schild', 14)).toBe(`600 15.4px ${TEXT}`);
    expect(schriftImBild('titel', 20)).toBe(`400 22.0px ${TITEL}`);
    expect(schriftImBild('schild', 16, 8)).toMatch(/^700 16px 'Atkinson/);
  });

  it('keine Zeichendatei setzt eine Schrift an der Tabelle vorbei', () => {
    const dateien = fs.readdirSync(MINISPIELE, { recursive: true }).filter((d) => /\.(ts|svelte)$/.test(d));
    const zuweisungen = dateien.flatMap((d) =>
      [...fs.readFileSync(new URL(d, MINISPIELE), 'utf8').matchAll(/\.font\s*=\s*(.{0,40})/g)].map((m) => ({ datei: d, wert: m[1]! })));
    expect(zuweisungen.length).toBeGreaterThan(10);
    expect(zuweisungen.filter((z) => !z.wert.startsWith('schriftImBild('))).toEqual([]);
  });
});

describe('Zeichen in der Oberfläche', () => {
  it('sind als Text gekennzeichnet, wo Safari sonst ein buntes Emoji malt', () => {
    const quelle = new URL('../src/', import.meta.url);
    const ohne = fs.readdirSync(quelle, { recursive: true }).filter((d) => /\.(ts|svelte)$/.test(d)).flatMap((d) =>
      [...fs.readFileSync(new URL(d, quelle), 'utf8').matchAll(/[❄☀⚠♀♂](?!\\uFE0E|&#xFE0E;).{0,20}/gu)].map((m) => `${d}: ${m[0]}`));
    expect(ohne).toEqual([]);
  });
});
