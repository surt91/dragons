/**
 * Die Gestüte des Spielers aus Sicht der Oberfläche (ADR 0050): Liste, Öffnen, Anlegen, Umbenennen, Löschen, als Datei
 * sichern. Was dabei in welcher Reihenfolge geschrieben wird, steht in `plaetze.ts`.
 */
import { type NeuesSpielOptionen, type Spielstand, neuesSpiel, serialisiere } from '@drachen/kern';
import { ersetzeAlleDekos, ladeAlleDekos, loescheAtelier } from './atelier-speicher.ts';
import { aufschriftVon, geschafftesSzenario } from './aufschrift.ts';
import { ladeHerunter } from './datei.ts';
import { browserSpeicher, offenerPlatz } from './offener-platz.ts';
import {
  type Platz, alleGestuete, benenneUm, datenVon, legeGestuetAn, loescheGestuet, neuesGestuetGrund, oeffneGestuet, verzeichnisJetzt,
} from './plaetze.ts';
import { type PlatzDaten, browserAblage } from './platz-ablage.ts';
import { type PlatzId, neuePlatzId } from './platz-schluessel.ts';
import { type Portraets, legePortraetsAn, lesePortraets, loeschePortraets, portraetsVon } from './portraetspeicher.ts';
import { alsSicherung, loescheSicherungen, sichere } from './sicherungen.ts';
import { dateiname, fehlerMelden, spielstandAusDatei } from './speicher.ts';
import { spiel, standFehler } from './spiel.svelte.ts';
import { type GelesenesPaket, erzeugeSpielstandPaket } from './spielstand-paket.ts';

export interface GestuetEintrag {
  readonly id: PlatzId;
  readonly titel: string;
  /** Eigener Name des Platzes (`null`: wie das Gestüt). */
  readonly name: string | null;
  readonly gestuet: string | null;
  readonly woche: number | null;
  readonly gespielt: number | null;
  /** Name des geschafften Szenarios (ADR 0056). */
  readonly stern: string | null;
  readonly offen: boolean;
  /** Der Stand lässt sich mit dieser Fassung des Spiels nicht laden. */
  readonly unlesbar: boolean;
}

const OHNE_NAMEN = 'Gestüt ohne Namen';

async function alsEintrag(p: Platz): Promise<GestuetEintrag> {
  const basis = { id: p.id, name: p.name, stern: null, offen: false, unlesbar: false };
  if (p.id === offenerPlatz()) {
    const { gestuet, woche } = spiel.stand;
    return { ...basis, titel: p.name ?? gestuet.name, gestuet: gestuet.name, woche, gespielt: p.aufschrift?.gespielt ?? null, stern: geschafftesSzenario(spiel.stand), offen: true };
  }
  if (p.aufschrift) return { ...basis, titel: p.name ?? p.aufschrift.gestuet, ...p.aufschrift };
  // Ohne Aufschrift (Verzeichnis verloren oder Stand nie lesbar) sagt nur der Stand selbst, was er ist
  try {
    const daten = await ladeDaten(p.id);
    const stand = spielstandAusDatei(daten.spielstand);
    const { gestuet, woche } = stand;
    return { ...basis, stern: geschafftesSzenario(stand), titel: p.name ?? gestuet.name, gestuet: gestuet.name, woche, gespielt: null };
  } catch {
    return { ...basis, titel: p.name ?? OHNE_NAMEN, gestuet: null, woche: null, gespielt: null, unlesbar: true };
  }
}

async function ladeDaten(id: PlatzId): Promise<PlatzDaten> {
  const speicher = browserSpeicher();
  const daten = speicher && (await datenVon(speicher, browserAblage, id));
  if (!daten) throw new Error('Zu diesem Gestüt gibt es keinen Spielstand mehr.');
  return daten;
}

/** Alle Gestüte: das offene zuerst, dann die zuletzt gespielten. */
export async function ladeGestuete(): Promise<GestuetEintrag[]> {
  const speicher = browserSpeicher();
  const plaetze = spiel.speichert && speicher ? (await alleGestuete(speicher, browserAblage)).plaetze : [{ id: offenerPlatz(), name: null, aufschrift: null }];
  const liste = await Promise.all(plaetze.map(alsEintrag));
  return liste.sort((a, b) => Number(b.offen) - Number(a.offen) || (b.gespielt ?? 0) - (a.gespielt ?? 0));
}

/** Warum sich kein weiteres Gestüt anlegen lässt; `null`: es geht. */
export function weiteresGestuetGrund(): string | null {
  const speicher = browserSpeicher();
  return spiel.speichert && speicher ? neuesGestuetGrund(verzeichnisJetzt(speicher)) : 'Hier wird nichts gespeichert.';
}

/** Öffnet ein anderes Gestüt; die Seite lädt dabei neu. */
export function oeffne(id: PlatzId): Promise<boolean> {
  return spiel.wechsle((u) => oeffneGestuet(u, id, standFehler));
}

async function legeAtelierAn(id: PlatzId, { portraets, dekos }: { portraets: Portraets; dekos: Parameters<typeof ersetzeAlleDekos>[0] }): Promise<boolean> {
  return (Object.keys(portraets).length === 0 || (await legePortraetsAn(id, portraets))) && (dekos.length === 0 || (await ersetzeAlleDekos(dekos, id)));
}

async function loescheBilder(id: PlatzId): Promise<void> {
  loescheAtelier(id);
  await loeschePortraets(id);
}

async function legeAn(stand: Spielstand, weitere: Omit<PlatzDaten, 'spielstand'>, atelier: GelesenesPaket['atelier'] = null): Promise<boolean> {
  const id = neuePlatzId();
  const gelungen = await spiel.wechsle(async (u) => {
    if (atelier && !(await legeAtelierAn(id, atelier))) return 'Die Atelier-Bilder passen nicht in den Browserspeicher.';
    return legeGestuetAn(u, id, { ...weitere, spielstand: serialisiere(stand) }, aufschriftVon(stand, Date.now()));
  });
  if (!gelungen && atelier) await loescheBilder(id);
  return gelungen;
}

/** Gründet ein weiteres Gestüt neben dem laufenden. `tutorial`: Fortschritt, mit dem das Lehrjahr beginnt. */
export async function gruendeWeiteres(seed: number, optionen: NeuesSpielOptionen, tutorial: string | null): Promise<boolean> {
  let stand: Spielstand;
  try {
    stand = neuesSpiel(seed, optionen);
  } catch (e) {
    spiel.melde(fehlerMelden(e), 'fehler');
    return false;
  }
  return legeAn(stand, tutorial === null ? {} : { tutorial });
}

/** Legt einen geprüften Stand aus einer Datei oder Sicherung als weiteres Gestüt an, samt Atelier-Bildern. */
export function uebernimmAlsWeiteres({ stand, atelier }: GelesenesPaket): Promise<boolean> {
  return legeAn(stand, { einstieg: '1' }, atelier);
}

export function benenne(id: PlatzId, name: string): Promise<boolean> {
  return spiel.verwalte(async (u) => benenneUm(u.speicher, id, name));
}

/** Sichert ein ruhendes Gestüt als Datei; ist der Stand nicht lesbar, so wie er gespeichert ist. */
export async function alsDatei(e: GestuetEintrag): Promise<boolean> {
  try {
    const daten = await ladeDaten(e.id);
    if (e.unlesbar || standFehler(daten.spielstand) !== null) {
      ladeHerunter(`drachengestuet-unlesbar-${e.id}.json`, daten.spielstand);
      return true;
    }
    const stand = spielstandAusDatei(daten.spielstand);
    const paket = await erzeugeSpielstandPaket(stand, { portraets: { ...lesePortraets(daten.portraets), ...(await portraetsVon(e.id)) }, dekos: await ladeAlleDekos(e.id) });
    ladeHerunter(dateiname(stand), paket);
    return true;
  } catch (fehler) {
    spiel.melde(fehlerMelden(fehler), 'fehler');
    return false;
  }
}

/**
 * Löscht ein ruhendes Gestüt. Der letzte Stand wird vorher zur automatischen Sicherung; gelingt das nicht, wird nur
 * gelöscht, wenn der Spieler ihn als Datei hat (`alsDateiGesichert`).
 */
export function loesche(e: GestuetEintrag, alsDateiGesichert: boolean): Promise<boolean> {
  return spiel.verwalte(async (u) => {
    const daten = await datenVon(u.speicher, u.ablage, e.id);
    if (daten) {
      const jetzt = Date.now();
      const gesichert = !e.unlesbar && standFehler(daten.spielstand) === null
        && (await sichere(alsSicherung(spielstandAusDatei(daten.spielstand), 'geloescht', jetzt, e.id)));
      if (!gesichert && !alsDateiGesichert) return 'Nicht gelöscht: Speichere das Gestüt zuerst als Datei.';
    }
    const fehler = await loescheGestuet(u, e.id);
    if (fehler === null) {
      await loescheBilder(e.id);
      await loescheSicherungen(e.id);
    }
    return fehler;
  });
}
