/**
 * Regeln für Texte und Erklärungen (ADR 0016, design/oberflaeche/texte-und-hilfen.md#automatische-prüfung):
 * Katalog-Einträge kurz, jedes Info-Zeichen verweist auf einen vorhandenen Eintrag, jeder Eintrag steht im Handbuch,
 * Knöpfe kurz und keine erklärenden Absätze in den Fenstern.
 */
import { describe, expect, it } from 'vitest';
import { GEN_KATALOG, SPIEL_ARTEN, werkstattGene } from '@drachen/kern';
import { KATALOG, THEMEN, ZWISCHENFORM_INFO, genErklaerung, handbuch, istInfoSchluessel, sucheImHandbuch } from '../src/lib/katalog.ts';

/** Alle Svelte-Dateien unter `src` mit ihrem Quelltext (Pfad relativ zu `src`). */
const QUELLEN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../src/**/*.svelte', { query: '?raw', import: 'default', eager: true })).map(([pfad, text]) => [pfad.replace('../src/', ''), text]),
);

/** Markup einer Svelte-Datei ohne Skript, Stil und Kommentare. */
function markup(datei: string): string {
  return (QUELLEN[datei] ?? '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** Ende eines Tags ab `<` (Attribute dürfen `{…}` mit `>` enthalten), sonst -1. */
function tagEnde(t: string, start: number): number {
  let tiefe = 0;
  let quote: string | null = null;
  for (let i = start + 1; i < t.length; i++) {
    const c = t[i]!;
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '{') tiefe++;
    else if (c === '}') tiefe--;
    else if (tiefe === 0 && (c === '"' || c === "'")) quote = c;
    else if (tiefe === 0 && c === '>') return i;
  }
  return -1;
}

/** Inhalte aller Elemente mit diesem Namen (`<button …>INHALT</button>`), samt ihrer Attribute. */
function elemente(t: string, name: string): { attribute: string; inhalt: string }[] {
  const aus: { attribute: string; inhalt: string }[] = [];
  const auf = new RegExp(`<${name}\\b`, 'g');
  for (let m = auf.exec(t); m; m = auf.exec(t)) {
    const ende = tagEnde(t, m.index);
    if (ende < 0) break;
    const attribute = t.slice(m.index, ende);
    if (attribute.endsWith('/')) continue;
    const zu = t.indexOf(`</${name}>`, ende);
    if (zu < 0) continue;
    aus.push({ attribute, inhalt: t.slice(ende + 1, zu) });
  }
  return aus;
}

/** Sichtbarer Text eines Markup-Stücks: Tags weg, Ausdrücke `{…}` als ein kurzes Wort. */
function sichtbar(stueck: string): string {
  let t = '';
  for (let i = 0; i < stueck.length; i++) {
    if (stueck[i] === '<') {
      const ende = tagEnde(stueck, i);
      if (ende > 0) {
        t += ' ';
        i = ende;
        continue;
      }
    }
    t += stueck[i];
  }
  return t
    .replace(/\{[#:/@][^}]*\}/g, ' ')
    .replace(/\{[^{}]*\}/g, 'X')
    .replace(/\{[^{}]*\}/g, 'X')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const woerter = (t: string): number => t.split(' ').filter((w) => /[\p{L}\d]/u.test(w)).length;
const saetze = (t: string): number => (t.match(/[.!?](?=\s|$)/g) ?? []).length;

describe('Katalog der Erklärungen', () => {
  const eintraege = Object.entries(KATALOG);

  it('hat Einträge zu allen Themen', () => {
    expect(eintraege.length).toBeGreaterThan(50);
    for (const t of THEMEN) expect(eintraege.some(([, x]) => x.thema === t.id), t.id).toBe(true);
  });

  it.each(eintraege)('%s: Titel höchstens 30 Zeichen, Text höchstens 240 Zeichen und drei Sätze', (_, x) => {
    expect(x.titel.length).toBeLessThanOrEqual(30);
    expect(x.text.length).toBeLessThanOrEqual(240);
    expect(saetze(x.text)).toBeGreaterThanOrEqual(1);
    expect(saetze(x.text)).toBeLessThanOrEqual(3);
    expect(x.text).toMatch(/[.!?]$/);
    // Sprachregeln: keine Klammern, keine Abkürzungen
    expect(x.text).not.toMatch(/[()]|z\. B\.|bzw\.|usw\./);
  });

  it('Titel sind eindeutig, Verweise zeigen auf vorhandene Einträge', () => {
    const titel = eintraege.map(([, x]) => x.titel);
    expect(new Set(titel).size).toBe(titel.length);
    for (const [s, x] of eintraege) for (const v of x.siehe ?? []) expect(istInfoSchluessel(v), `${s} → ${v}`).toBe(true);
  });

  it('jeder Eintrag steht genau einmal im Handbuch', () => {
    const imBuch = handbuch().flatMap((k) => k.eintraege.map((e) => e.schluessel));
    expect([...imBuch].sort()).toEqual(Object.keys(KATALOG).sort());
  });

  it('die Suche findet alle Wörter ohne Rücksicht auf Groß und Klein, Treffer im Titel zuerst', () => {
    expect(sucheImHandbuch('  ')).toEqual([]);
    expect(sucheImHandbuch('xyzzy')).toEqual([]);
    const treffer = sucheImHandbuch('LEGEPAUSE');
    expect(treffer[0]).toMatchObject({ schluessel: 'legepause' });
    expect(treffer.length).toBeGreaterThan(1);
    expect(sucheImHandbuch('mangel größe').map((x) => x.schluessel)).toContain('versorgung');
  });
});

/** Bedienhinweise gibt es für Tasten und für den Finger; zu sehen ist immer nur eine Fassung (stil/bausteine.css). */
const fassungen = (inhalt: string): string[] =>
  ['nur-finger', 'nur-tasten'].map((weg) => inhalt.replace(new RegExp(`<span class="${weg}">.*?</span>`, 'gs'), ''));

describe('Texte der Oberfläche', () => {
  const dateien = Object.keys(QUELLEN);

  it('jedes Info-Zeichen verweist auf einen vorhandenen Eintrag', () => {
    const fehlend: string[] = [];
    let anzahl = 0;
    for (const d of dateien) {
      for (const m of (QUELLEN[d] ?? '').matchAll(/<Info\s+von="([^"]+)"/g)) {
        anzahl++;
        if (!istInfoSchluessel(m[1]!)) fehlend.push(`${d}: ${m[1]}`);
      }
    }
    expect(anzahl).toBeGreaterThan(0);
    expect(fehlend).toEqual([]);
  });

  it('Knöpfe sind kurz: höchstens 24 Zeichen', () => {
    const zuLang: string[] = [];
    for (const d of dateien) {
      for (const { inhalt } of elemente(markup(d), 'button')) {
        // Knöpfe mit Bedingungen im Inhalt prüfen wir je Zweig
        for (const z of inhalt.split(/\{:else[^}]*\}|\{#if[^}]*\}|\{\/if\}/)) {
          const t = sichtbar(z);
          if (t.length > 24) zuLang.push(`${d}: „${t}“`);
        }
      }
    }
    expect(zuLang).toEqual([]);
  });

  it('keine Hinweiskästen und keine erklärenden Absätze in Fenstern', () => {
    const verstoesse: string[] = [];
    // der Editor der Bühne ist nur ein Entwicklerwerkzeug
    const fenster = dateien.filter((d) => /^(fenster|minispiele|buehne)\//.test(d) && !d.endsWith('Editor.svelte'));
    for (const d of fenster) {
      const m = markup(d);
      const name = d;
      if (/class="(?:[^"]*\s)?hinweis(?:\s[^"]*)?"/.test(m)) verstoesse.push(`${name}: Hinweiskasten`);
      // Absätze und kleine Zeilen: ein Zustand ist ein Satz mit höchstens zwölf Wörtern (etwas Luft für Namen)
      for (const tag of ['p', 'li', 'dd']) {
        for (const { inhalt } of elemente(m, tag)) {
          for (const t of fassungen(inhalt).map(sichtbar)) if (woerter(t) > 15 || saetze(t) > 1) verstoesse.push(`${name}: „${t}“`);
        }
      }
      for (const { attribute, inhalt } of elemente(m, 'span')) {
        if (!/class="[^"]*\bklein\b/.test(attribute)) continue;
        const t = sichtbar(inhalt);
        if (woerter(t) > 15 || saetze(t) > 1) verstoesse.push(`${name}: „${t}“`);
      }
    }
    expect(verstoesse).toEqual([]);
  });
});

describe('Katalog: Zwischenformen der Gene', () => {
  it('jedes Gen mit eigenem Namen für Mischerbige (Stummelflügel) hat eine Erklärung', () => {
    for (const l of GEN_KATALOG.loci.filter((x) => x.mischerbigName)) expect(ZWISCHENFORM_INFO[l.id], l.id).toBeDefined();
  });

  it('jedes Gen der Gründerwerkstatt hat eine Erklärung aus den Kerndaten: Erbgang, bei Stufen zuerst die Wirkung', () => {
    for (const art of SPIEL_ARTEN) {
      for (const gen of werkstattGene(art, 'sandbox')) {
        const e = genErklaerung(gen);
        expect(e.titel, gen.locus).toBe(gen.name);
        expect(e.zeilen.length, gen.locus).toBeGreaterThan(0);
        expect(e.handbuch !== null && istInfoSchluessel(e.handbuch), gen.locus).toBe(true);
        expect(e.zeilen.join(' '), gen.locus).not.toMatch(/Gerät|undefined|NaN/);
        if (gen.erbweise.art === 'additiv') expect(e.zeilen[0], gen.locus).toMatch(/^Wirkung je Stufe: /);
      }
    }
    const fluegel = genErklaerung(werkstattGene('funkendrache', 'sandbox').find((g) => g.locus === 'WSHAPE')!);
    expect(fluegel.zeilen.find((z) => z.startsWith('Urschwinge'))).toMatch(/Wendigkeit \+4, Ausdauer \+4/);
  });
});
