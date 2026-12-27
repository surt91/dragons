/**
 * Figurenverzeichnis (`design/figuren/`): prüft alle Steckbriefe gegen das Schema, die Spiel-Daten im Kern und der App,
 * alle Bild- und Quellenpfade sowie die Beziehungen zwischen Figuren.
 */
import { describe, expect, it } from 'vitest';
import {
  AUFTRAGGEBER,
  DECK_ANFRAGER,
  HALTER,
  PERSONAL_KANDIDATEN,
  STALLBURSCHE,
  STIMMEN,
  ZUECHTER,
} from '@drachen/kern';
import { STADT_SPRUECHE } from '../src/lib/sprueche.ts';

interface FigurSteckbrief {
  readonly $schema: string;
  readonly id: string;
  readonly tiefe: 'hauptfigur' | 'nebenfigur' | 'randfigur';
  readonly gruppe: string;
  readonly name: string;
  readonly anrede?: string;
  readonly rufname?: string;
  readonly rolle: string;
  readonly geschlecht: string;
  readonly alter?: { readonly jahre: number; readonly wirkung?: string };
  readonly ort: string;
  readonly auftritte: readonly string[];
  readonly kennungen?: Readonly<Record<string, string>>;
  readonly bilder?: {
    readonly portraet: string | null;
    readonly ganzkoerper: string | null;
    readonly szenen?: readonly string[];
  };
  readonly aussehen?: Readonly<Record<string, unknown>>;
  readonly charakter?: Readonly<Record<string, unknown>>;
  readonly sprache: {
    readonly register: 'du' | 'sie' | 'gemischt';
    readonly registerHinweis?: string;
    readonly ton: string;
    readonly stilgrenzen: readonly string[];
  };
  readonly stimme?: Readonly<Record<string, string>>;
  readonly beziehungen?: readonly { readonly zu: string; readonly art: string }[];
  readonly quellen: readonly string[];
}

interface SchemaDef {
  readonly required: readonly string[];
  readonly properties: Readonly<Record<string, { readonly enum?: readonly string[] }>>;
}

const SCHEMA_GLOB = import.meta.glob<SchemaDef>('../../../design/figuren/schema.json', { eager: true, import: 'default' });
const SCHEMA = Object.values(SCHEMA_GLOB)[0]!;

const FIGUREN_GLOB = import.meta.glob<FigurSteckbrief>('../../../design/figuren/*.json', { eager: true, import: 'default' });
const FIGUREN: readonly { readonly datei: string; readonly daten: FigurSteckbrief }[] = Object.entries(FIGUREN_GLOB)
  .map(([pfad, daten]) => ({ datei: pfad.slice(pfad.lastIndexOf('/') + 1), daten }))
  .filter((e) => e.datei !== 'schema.json')
  .sort((a, b) => a.datei.localeCompare(b.datei));

const BILDER_GLOB = import.meta.glob('../src/raeume/bilder/**/*.webp', { query: '?url' });
const VORHANDENE_BILDER = new Set(Object.keys(BILDER_GLOB).map((p) => p.replace('../', 'packages/app/')));

const QUELLEN_GLOB = import.meta.glob(
  [
    '../../kern/src/spiel/daten/**/*.ts',
    '../../kern/src/spiel/sprechtexte.ts',
    '../src/lib/sprueche.ts',
    '../src/fenster/*.svelte',
    '../src/raeume/README.md',
    '../src/raeume/bilder/**/*.herkunft.json',
    '../../../werkzeuge/stimmen/*.json',
    '../../../design/**/*.md',
  ],
  { query: '?url' },
);
const pfadAbWurzel = (p: string): string =>
  p.startsWith('../../../')
    ? p.slice(9)
    : p.startsWith('../../')
      ? `packages/${p.slice(6)}`
      : p.startsWith('../')
        ? `packages/app/${p.slice(3)}`
        : p;
const VORHANDENE_QUELLEN = new Set(Object.keys(QUELLEN_GLOB).map(pfadAbWurzel));

const FIGUR_IDS = new Set(FIGUREN.map((f) => f.daten.id));

function kennungsListe(schluessel: string): string[] {
  return FIGUREN.map((f) => f.daten.kennungen?.[schluessel]).filter((v): v is string => Boolean(v)).sort();
}

describe('Figurenverzeichnis (design/figuren/)', () => {
  it('enthält Steckbriefe mit passendem Dateinamen und Schema-Grundstruktur', () => {
    expect(FIGUREN.length).toBeGreaterThan(0);
    const erlaubteFelder = new Set(Object.keys(SCHEMA.properties));
    const erlaubteTiefen = new Set(SCHEMA.properties.tiefe?.enum ?? []);
    const erlaubteGruppen = new Set(SCHEMA.properties.gruppe?.enum ?? []);
    const erlaubteGeschlechter = new Set(SCHEMA.properties.geschlecht?.enum ?? []);

    for (const { datei, daten } of FIGUREN) {
      expect(daten.$schema, datei).toBe('./schema.json');
      expect(`${daten.id}.json`, datei).toBe(datei);
      for (const feld of SCHEMA.required) {
        expect(feld in daten, `${datei}: Pflichtfeld ${feld}`).toBe(true);
      }
      for (const feld of Object.keys(daten)) {
        expect(erlaubteFelder.has(feld), `${datei}: unbekanntes Feld ${feld}`).toBe(true);
      }
      expect(erlaubteTiefen.has(daten.tiefe), `${datei}: tiefe`).toBe(true);
      expect(erlaubteGruppen.has(daten.gruppe), `${datei}: gruppe`).toBe(true);
      expect(erlaubteGeschlechter.has(daten.geschlecht), `${datei}: geschlecht`).toBe(true);

      if (daten.tiefe === 'hauptfigur') {
        expect(daten.alter, `${datei}: alter`).toBeDefined();
        expect(daten.charakter, `${datei}: charakter`).toBeDefined();
        expect(daten.stimme, `${datei}: stimme`).toBeDefined();
        if (daten.gruppe !== 'erzaehler') {
          expect(daten.bilder, `${datei}: bilder`).toBeDefined();
          expect(daten.aussehen, `${datei}: aussehen`).toBeDefined();
        }
      }
      if (daten.tiefe === 'nebenfigur') {
        expect(daten.alter, `${datei}: alter`).toBeDefined();
        expect(daten.charakter, `${datei}: charakter`).toBeDefined();
        expect(daten.stimme, `${datei}: stimme`).toBeDefined();
      }
      if (daten.sprache.register === 'gemischt') {
        expect(daten.sprache.registerHinweis, `${datei}: registerHinweis`).toBeTruthy();
      }
    }
  });

  it('deckt alle Stimmen, Angestellten, Stadtfiguren, Rivalen, Halter, Auftraggeber und Deck-Anfrager vollständig ab', () => {
    expect(kennungsListe('stimme')).toEqual([...STIMMEN].sort());
    expect(kennungsListe('personal')).toEqual([STALLBURSCHE, ...PERSONAL_KANDIDATEN].map((p) => p.id).sort());
    expect(kennungsListe('stadtfigur')).toEqual(Object.keys(STADT_SPRUECHE).sort());
    expect(kennungsListe('rivale')).toEqual(
      Object.entries(ZUECHTER).filter(([, z]) => z !== null).map(([id]) => id).sort(),
    );
    expect(kennungsListe('halter')).toEqual(HALTER.map((h) => h.id).sort());
    expect(kennungsListe('auftraggeber')).toEqual(AUFTRAGGEBER.map((a) => a.id).sort());
    expect(kennungsListe('deckAnfrager')).toEqual(DECK_ANFRAGER.map((d) => d.id).sort());
  });

  it('verweist nur auf existierende Bild- und Quellenpfade und erfasst alle Porträts und Ganzkörperbilder', () => {
    const verlinktePortraets = new Set<string>();
    const verlinkteFiguren = new Set<string>();

    for (const { datei, daten } of FIGUREN) {
      for (const quelle of daten.quellen) {
        expect(VORHANDENE_QUELLEN.has(quelle), `${datei}: fehlende Quelle ${quelle}`).toBe(true);
      }
      if (daten.bilder?.portraet) {
        expect(VORHANDENE_BILDER.has(daten.bilder.portraet), `${datei}: fehlendes Porträt`).toBe(true);
        verlinktePortraets.add(daten.bilder.portraet);
      }
      if (daten.bilder?.ganzkoerper) {
        expect(VORHANDENE_BILDER.has(daten.bilder.ganzkoerper), `${datei}: fehlendes Ganzkörperbild`).toBe(true);
        verlinkteFiguren.add(daten.bilder.ganzkoerper);
      }
      for (const szene of daten.bilder?.szenen ?? []) {
        expect(VORHANDENE_BILDER.has(szene), `${datei}: fehlendes Szenenbild ${szene}`).toBe(true);
      }
    }

    const allePortraets = [...VORHANDENE_BILDER]
      .filter((p) => p.startsWith('packages/app/src/raeume/bilder/portraets/'))
      .sort();
    expect([...verlinktePortraets].sort()).toEqual(allePortraets);

    const alleFiguren = [
      ...[...VORHANDENE_BILDER].filter(
        (p) => p.startsWith('packages/app/src/raeume/bilder/figuren/') && !p.endsWith('-schatten.webp'),
      ),
      'packages/app/src/raeume/bilder/labor/anatomin.webp',
      'packages/app/src/raeume/bilder/labor/farbkundler.webp',
    ].sort();
    expect([...verlinkteFiguren].sort()).toEqual(alleFiguren);
  });

  it('verweist in Beziehungen nur auf gültige Figuren-IDs oder den Spieler', () => {
    for (const { datei, daten } of FIGUREN) {
      for (const bez of daten.beziehungen ?? []) {
        expect(
          bez.zu === 'spieler' || FIGUR_IDS.has(bez.zu),
          `${datei}: unbekannte Beziehung "${bez.zu}"`,
        ).toBe(true);
        expect(bez.zu, `${datei}: Selbstbeziehung`).not.toBe(daten.id);
      }
    }
  });

  it('hält das Alltags-du-Register für Halter, Rivalen, Auftraggeber und Deck-Anfrager ein', () => {
    for (const { datei, daten } of FIGUREN) {
      const k = daten.kennungen;
      if (k?.halter || k?.rivale || k?.auftraggeber || k?.deckAnfrager) {
        expect(daten.sprache.register, `${datei}: Register`).toBe('du');
      }
    }
  });
});
