/**
 * Figurenverzeichnis (`design/figuren/`): prüft alle Steckbriefe gegen das Schema, alle Figuren-Quellen im Kern,
 * in der App und im Stimmenwerkzeug, alle Bild- und Quellenpfade sowie die Beziehungen zwischen Figuren.
 * So kann im Code keine Figur, kein Porträt, keine Stimme und kein Brief-Absender ohne Registereintrag auftauchen.
 */
import { describe, expect, it } from 'vitest';
import {
  ABSENDER,
  AUFTRAGGEBER,
  AUSFLUG_SZENEN,
  BESUCH_GAESTE_IDS,
  DECK_ANFRAGER,
  EXPEDITION,
  HALTER,
  KUNDSCHAFTERIN_ID,
  PERSONAL_KANDIDATEN,
  STALLBURSCHE,
  STIMMEN,
  ZUECHTER,
} from '@drachen/kern';
import { PERSONAL_SPRUECHE, STADT_SPRUECHE } from '../src/lib/sprueche.ts';
import { rivalenSiegel } from '../src/lib/komponenten/siegel.ts';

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
  readonly kennungen?: {
    readonly stimme?: string;
    readonly personal?: string;
    readonly stadtfigur?: string;
    readonly rivale?: string;
    readonly halter?: string;
    readonly auftraggeber?: string;
    readonly deckAnfrager?: string;
    readonly besuchGast?: string;
    readonly kundschafterin?: string;
    readonly absender?: readonly string[];
    readonly portraetSchluessel?: string;
    readonly figurSchluessel?: string;
  };
  readonly bilder?: {
    readonly portraet: string | null;
    readonly ganzkoerper: string | null;
    readonly szenen?: readonly string[];
    readonly siegel?: readonly string[];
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

const SIEGEL_GLOB = import.meta.glob('../src/stil/papier/siegel-*.webp', { query: '?url' });
const VORHANDENE_SIEGEL = new Set(Object.keys(SIEGEL_GLOB).map((p) => p.replace('../', 'packages/app/')));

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

const ROLLEN_GLOB = import.meta.glob<Record<string, string>>('../../../werkzeuge/stimmen/rollen.json', { eager: true, import: 'default' });
const STIMMEN_JSON_GLOB = import.meta.glob<Record<string, unknown>>('../../../werkzeuge/stimmen/stimmen.json', { eager: true, import: 'default' });
const KERN_DATEN_RAW = import.meta.glob<string>('../../kern/src/spiel/daten/**/*.ts', { query: '?raw', import: 'default', eager: true });
const FENSTER_RAW = import.meta.glob<string>('../src/fenster/*.svelte', { query: '?raw', import: 'default', eager: true });

const FIGUR_IDS = new Set(FIGUREN.map((f) => f.daten.id));

type EinzelKennung =
  | 'stimme'
  | 'personal'
  | 'stadtfigur'
  | 'rivale'
  | 'halter'
  | 'auftraggeber'
  | 'deckAnfrager'
  | 'besuchGast'
  | 'kundschafterin'
  | 'portraetSchluessel'
  | 'figurSchluessel';

function kennungsListe(schluessel: EinzelKennung): string[] {
  return FIGUREN.map((f) => f.daten.kennungen?.[schluessel]).filter((v): v is string => Boolean(v)).sort();
}

const REGISTRIERTE_ABSENDER = new Set(
  FIGUREN.flatMap((f) => [
    ...(f.daten.kennungen?.absender ?? []),
    f.daten.name,
    f.daten.anrede ? `${f.daten.anrede} ${f.daten.name}` : '',
    f.daten.rufname ?? '',
  ]).filter(Boolean),
);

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

  it('erfasst jede Figur aus Kern, App und Stimmenwerkzeug ohne Lücke', () => {
    const stimmenImRegister = kennungsListe('stimme');
    const stimmenSet = new Set(stimmenImRegister);
    expect(stimmenImRegister).toEqual([...STIMMEN].sort());
    expect(stimmenImRegister).toEqual(Object.keys(Object.values(STIMMEN_JSON_GLOB)[0]!).sort());

    const rollenSprecher = new Set(Object.values(Object.values(ROLLEN_GLOB)[0]!));
    for (const sprecher of rollenSprecher) {
      expect(stimmenSet.has(sprecher), `rollen.json: unbekannte Stimme "${sprecher}"`).toBe(true);
    }

    const personalIds = [STALLBURSCHE, ...PERSONAL_KANDIDATEN].map((p) => p.id).sort();
    expect(kennungsListe('personal')).toEqual(personalIds);
    expect(Object.keys(PERSONAL_SPRUECHE).sort()).toEqual(personalIds);
    expect(kennungsListe('stadtfigur')).toEqual(Object.keys(STADT_SPRUECHE).sort());
    expect(kennungsListe('kundschafterin')).toEqual([KUNDSCHAFTERIN_ID]);

    const rivalenIds = Object.entries(ZUECHTER).filter(([, z]) => z !== null).map(([id]) => id).sort();
    expect(kennungsListe('rivale')).toEqual(rivalenIds);
    expect(kennungsListe('halter')).toEqual(HALTER.map((h) => h.id).sort());
    expect(kennungsListe('auftraggeber')).toEqual(AUFTRAGGEBER.map((a) => a.id).sort());
    expect(kennungsListe('deckAnfrager')).toEqual(DECK_ANFRAGER.map((d) => d.id).sort());

    // Wer unterschreibt, liest auch vor (ADR 0059): Der Brief nimmt die Stimme der Figur, die ihn unterzeichnet.
    const stimmeJeKennung = (art: 'auftraggeber' | 'deckAnfrager') =>
      Object.fromEntries(FIGUREN.flatMap(({ daten: { kennungen: k } }) => (k?.[art] ? [[k[art], k.stimme]] : [])));
    expect(stimmeJeKennung('auftraggeber')).toEqual(Object.fromEntries(AUFTRAGGEBER.map((a) => [a.id, a.stimme])));
    expect(stimmeJeKennung('deckAnfrager')).toEqual(Object.fromEntries(DECK_ANFRAGER.map((d) => [d.id, d.stimme])));

    const besuchImRegister = new Set([...rivalenIds, ...kennungsListe('besuchGast')]);
    for (const gast of BESUCH_GAESTE_IDS) {
      expect(besuchImRegister.has(gast), `BESUCH_GAESTE: Gast "${gast}" fehlt im Figurenregister`).toBe(true);
    }
  });

  it('erfasst alle Brief-Absender im Kern und alle Porträt-Schlüssel in den App-Fenstern', () => {
    for (const absender of [...Object.values(ABSENDER), EXPEDITION.absender]) {
      expect(REGISTRIERTE_ABSENDER.has(absender), `Absender "${absender}" fehlt im Figurenregister`).toBe(true);
    }

    for (const szene of AUSFLUG_SZENEN) {
      for (const wahl of szene.wahl) {
        for (const erg of [wahl.ergebnis, wahl.misslungen]) {
          if (erg?.brief) {
            expect(
              REGISTRIERTE_ABSENDER.has(erg.brief.absender),
              `Abenteuerbrief "${erg.brief.absender}" (${szene.id}) fehlt im Figurenregister`,
            ).toBe(true);
          }
        }
      }
    }

    // Statische `absender: '...'`-Literale in allen Kern-Datendateien (z. B. Atelier, Hofmarschallamt, Odila)
    for (const [pfad, inhalt] of Object.entries(KERN_DATEN_RAW)) {
      for (const treffer of inhalt.matchAll(/\babsender:\s*'([^']+)'/g)) {
        const name = treffer[1]!;
        expect(
          REGISTRIERTE_ABSENDER.has(name),
          `Statischer Brief-Absender "${name}" in ${pfad} fehlt im Figurenregister`,
        ).toBe(true);
      }
    }

    // Alle in Svelte-Fenstern verwendeten `portraets/...`-Schlüssel
    const registriertePortraets = new Set(kennungsListe('portraetSchluessel'));
    for (const [pfad, inhalt] of Object.entries(FENSTER_RAW)) {
      for (const treffer of inhalt.matchAll(/['"](portraets\/[a-z0-9-]+)['"]/g)) {
        const schluessel = treffer[1]!;
        expect(
          registriertePortraets.has(schluessel),
          `Porträt-Schlüssel "${schluessel}" in ${pfad} fehlt im Figurenregister`,
        ).toBe(true);
      }
    }
  });

  it('verweist nur auf existierende Bild-, Siegel- und Quellenpfade und erfasst alle Porträts, Ganzkörperbilder und Siegel', () => {
    const verlinktePortraets = new Set<string>();
    const verlinkteFiguren = new Set<string>();
    const verlinkteSiegel = new Set<string>();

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
      for (const siegel of daten.bilder?.siegel ?? []) {
        expect(VORHANDENE_SIEGEL.has(siegel), `${datei}: fehlendes Siegel ${siegel}`).toBe(true);
        verlinkteSiegel.add(siegel);
      }
      if (daten.kennungen?.rivale) {
        const erwartet = rivalenSiegel(daten.kennungen.rivale as keyof typeof ZUECHTER);
        expect(daten.bilder?.siegel, `${datei}: Rivalen-Siegel`).toEqual([
          `packages/app/src/stil/papier/${erwartet}.webp`,
        ]);
      }
    }

    expect([...verlinkteSiegel].sort()).toEqual([...VORHANDENE_SIEGEL].sort());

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
