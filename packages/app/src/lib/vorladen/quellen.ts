/**
 * Woraus das Vorladen schöpft (plan.ts): Die URLs kommen aus den vorhandenen Katalogen, nichts wird von Hand gepflegt.
 *
 * - Oberfläche: alle Papiertexturen und Mauszeiger aus `stil/` (dieselben Dateien, die die Stilblätter nennen); was der
 *   erste Bildschirm nicht zeigt (`OBERFLAECHE_SPAETER`), zu Beginn von Stufe 2.
 * - Erste Szene: die Bilder der Szene, die die Adresse zeigt (`szeneFuer` mit dem Spielstand).
 * - Teile: die Dateien, die die Figuren der ersten Szene brauchen (`teilDateienFuer`); die der übrigen Drachen und Eier
 *   des Spielstands zu Beginn von Stufe 2 (ADR 0020, Nachtrag 2026-12-10).
 * - Auf scharfen Bildschirmen laden Räume die 2×-Fassungen, die die Bühne dort zeigt (`raumBildUrls`).
 * - Räume: die Szenen aller Räume, die es im Stand gibt; dieselben in der nächsten Jahreszeit, sobald sie näher ist als
 *   `VORLAUF_WOCHEN`. Bedarfsbilder (`vorladen: 'bedarf'`) nie, auch nicht über die Szene ihres Raums (Halle des
 *   Wächters).
 * - Übrige Teile: die Drachen des Händlers zuerst, dann alle aus `TEIL_DATEIEN`.
 */
import { TEIL_DATEIEN, teilDateienFuer, teilDateienFuerEi } from '@drachen/darstellung';
import { type GebaeudeId, type Spielstand, aussehenVon, eiAussehen, gebaeudeStufe, kalender, stallDrachen, urkundeVon } from '@drachen/kern';
import { bild, istBedarfsbild } from '../../raeume/bilder.ts';
import { bildUrl, scharfeBildUrl } from '../../raeume/bildquellen.ts';
import { NAVIGATION, RAEUME, type Szene, raumSichtbar, szeneBilder, szeneFuer } from '../../raeume/index.ts';
import type { BildId } from '../../raeume/typen.ts';
import { RIVALEN_SIEGEL_NAMEN, eigenesSiegelUrls } from '../komponenten/siegel.ts';
import type { RaumId } from '../fenster.ts';
import type { PlanEingabe, Posten } from './plan.ts';

const glob = (dateien: Record<string, string>): string[] => Object.values(dateien);
const PAPIER = import.meta.glob<string>('../../stil/papier/*.webp', { eager: true, query: '?url', import: 'default' });
const ZEIGER = import.meta.glob<string>(['../../stil/zeiger/*.png', '!**/*@2x.png'], { eager: true, query: '?url', import: 'default' });

/**
 * Papiertexturen, die der erste Bildschirm nicht zeigt (Ladebildschirm, Einstieg, Plan der Jahreszeit, Räume, Leiste,
 * Knöpfe und Schilder): Die Siegel (rot, gold und die der Rivalen, `siegel.ts`) stehen nur auf Briefen und Urkunden.
 * Sie laden zu Beginn von Stufe 2 (ADR 0020, Nachtrag 2026-11-17). Name der Datei in `stil/papier/` ohne Endung.
 */
export const PAPIER_SPAETER: readonly string[] = ['siegel-rot', 'siegel-gold', ...RIVALEN_SIEGEL_NAMEN];
const spaeter = (pfad: string): boolean => (PAPIER_SPAETER as readonly string[]).includes(pfad.split('/').at(-1)!.replace(/\.webp$/, ''));

/** Papiertexturen und Mauszeiger für Stufe 1 (die Zeiger in doppelter Auflösung nennt kein Stilblatt). */
export const OBERFLAECHE: readonly string[] = [
  ...Object.entries(PAPIER).filter(([pfad]) => !spaeter(pfad)).map(([, url]) => url),
  ...glob(ZEIGER),
];
/** Papiertexturen für den Beginn von Stufe 2 (`PAPIER_SPAETER`). */
export const OBERFLAECHE_SPAETER: readonly string[] = Object.entries(PAPIER).filter(([pfad]) => spaeter(pfad)).map(([, url]) => url);

/** Szene eines Raums; ein Raum, der zum Stand nicht passt (Box ohne Drachen), hat keine. */
function szeneOderNichts(raum: RaumId, stand: Spielstand, parameter?: string): Szene | null {
  try {
    return szeneFuer(raum, stand, parameter);
  } catch {
    return null;
  }
}

/**
 * Dateien, die die Bühne für ein Raumbild lädt: die scharfe Fassung und bei Objekten zusätzlich die einfache, aus der
 * sie die Klickmaske und den Schattenriss nimmt.
 */
function raumBildUrls(id: BildId): string[] {
  return bild(id).art === 'hintergrund' ? [scharfeBildUrl(id)] : [scharfeBildUrl(id), bildUrl(id)];
}

/** Bild-URLs einer Szene für Stufe 2, ohne Bedarfsbilder. */
function szeneUrls(raum: RaumId, stand: Spielstand, parameter?: string): string[] {
  const szene = szeneOderNichts(raum, stand, parameter);
  return szene ? szeneBilder(szene).filter((id) => !istBedarfsbild(id)).flatMap(raumBildUrls) : [];
}

/** Dateien der Teile, die die Figuren der Szene brauchen (was sie zeigt, folgt aus dem Spielstand). */
function szeneTeile(szene: Szene | null): string[] {
  const objekte = szene?.objekte ?? [];
  const drachen = objekte.flatMap((o) => (o.art === 'drache' ? [o.aussehen] : []));
  const eier = objekte.flatMap((o) => (o.art === 'ei' ? [o.ei] : []));
  return [...new Set([...drachen.flatMap((a) => teilDateienFuer(a)), ...eier.flatMap((e) => teilDateienFuerEi(e))])];
}

/** Dateien der Teile, die die Drachen und Eier des Spielstands brauchen. */
function standTeile(stand: Spielstand): string[] {
  const drachen = Object.values(stand.drachen).map((d) => aussehenVon(d, stand.woche));
  const eier = Object.values(stand.eier).map(eiAussehen);
  return [...new Set([...drachen.flatMap((a) => teilDateienFuer(a)), ...eier.flatMap((e) => teilDateienFuerEi(e))])];
}

/** Erste Woche der nächsten Jahreszeit. */
function naechsteJahreszeit(woche: number): number {
  const jetzt = kalender(woche).jahreszeit;
  let w = woche + 1;
  while (kalender(w).jahreszeit === jetzt) w++;
  return w;
}

/** Die Räume, die es im Stand gibt, in der Reihenfolge der Leiste, danach die übrigen; die Box mit dem ersten Drachen im Stall. */
function raeumeMitParameter(stand: Spielstand): [RaumId, string | undefined][] {
  const box = stallDrachen(stand)[0]?.id;
  const reihe = [...new Set<RaumId>([...NAVIGATION.map((n) => n.raum), ...(Object.keys(RAEUME) as RaumId[])])];
  return reihe.filter((r) => raumSichtbar(stand, r)).map((r) => [r, r === 'box' ? box : undefined]);
}

/** So viele Wochen vor ihrem Beginn lädt die nächste Jahreszeit vor (eine Jahreszeit hat sechs Wochen). */
export const VORLAUF_WOCHEN = 3;

const alleRaeume = (stand: Spielstand): string[] => [...new Set(
  raeumeMitParameter(stand).flatMap(([r, p]) => szeneUrls(r, stand, p)),
)];

/** Bilder der Räume, wie sie der Stand jetzt zeigt, und was in den nächsten Wochen dazukommt. */
export function bildvorrat(stand: Spielstand): Pick<PlanEingabe, 'raeume' | 'bald'> {
  const wechsel = naechsteJahreszeit(stand.woche);
  return {
    raeume: alleRaeume(stand),
    bald: wechsel - stand.woche <= VORLAUF_WOCHEN ? alleRaeume({ ...stand, woche: wechsel }) : [],
  };
}

/** Bilder, die der Ausbau eines Gebäudes auf seine nächste Stufe in die Räume bringt. */
export function ausbauBilder(stand: Spielstand, gebaeude: GebaeudeId): string[] {
  const jetzt = new Set(alleRaeume(stand));
  const danach = { ...stand, gebaeude: { ...stand.gebaeude, [gebaeude]: gebaeudeStufe(stand, gebaeude) + 1 } };
  return alleRaeume(danach).filter((u) => !jetzt.has(u));
}

/** Ein Bild, das außerhalb des Plans lädt; dort zählt kein Ladebalken. */
export const bildPosten = (schluessel: string, dekodieren: boolean): Posten => ({ schluessel, art: 'bild', gewicht: 1, dekodieren });

/** Baut Posten zum gezielten Nachladen von Bedarfsbildern (Manifest-Schlüssel, ohne Doppelte und Daten-URLs). */
export function bedarfsPosten(
  schluessel: readonly BildId[],
  zuUrl: (id: BildId) => string = scharfeBildUrl,
  dekodieren = true,
): Posten[] {
  const gesehen = new Set<string>();
  const liste: Posten[] = [];
  for (const id of schluessel) {
    const url = zuUrl(id);
    if (url.startsWith('data:') || gesehen.has(url)) continue;
    gesehen.add(url);
    liste.push(bildPosten(url, dekodieren));
  }
  return liste;
}

/** Eingabe des Plans zum Spielstand und zum Raum der Adresse (`null`: Entwicklerseite, keine Szene). */
export function vorladeEingabe(
  stand: Spielstand, raum: RaumId | null, parameter: string | undefined, schriften: readonly string[], groesse: PlanEingabe['groesse'],
): PlanEingabe {
  const szene = raum ? szeneOderNichts(raum, stand, parameter) : null;
  return {
    schriften,
    oberflaeche: OBERFLAECHE,
    // dazu das Siegel des eigenen Gestüts: nur das der gewählten Figur (stil/siegel/, je Figur ein Bild)
    spaeteOberflaeche: [...OBERFLAECHE_SPAETER, ...eigenesSiegelUrls(urkundeVon(stand).wappen)],
    ersteSzene: szene ? szeneBilder(szene).map(scharfeBildUrl) : [],
    teile: szeneTeile(szene),
    standTeile: standTeile(stand),
    weitereTeile: [...stand.markt.angebot.flatMap((a) => teilDateienFuer(aussehenVon(a.drache, stand.woche))), ...TEIL_DATEIEN],
    ...bildvorrat(stand),
    groesse,
  };
}
