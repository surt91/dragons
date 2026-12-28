/**
 * Woraus das Vorladen schöpft (plan.ts): Die URLs kommen aus den vorhandenen Katalogen, nichts wird von Hand gepflegt.
 *
 * - Oberfläche: alle Papiertexturen und Mauszeiger aus `stil/` (dieselben Dateien, die die Stilblätter nennen); was der
 *   erste Bildschirm nicht zeigt (`OBERFLAECHE_SPAETER`), zu Beginn von Stufe 2.
 * - Erste Szene: die Bilder der Szene, die die Adresse zeigt (`szeneFuer` mit dem Spielstand).
 * - Teile: die Dateien, die die Figuren der ersten Szene brauchen (`teilDateienFuer`); die der übrigen Drachen und Eier
 *   des Spielstands zu Beginn von Stufe 2 (ADR 0020, Nachtrag 2026-12-10).
 * - Auf scharfen Bildschirmen laden Räume die 2×-Fassungen, die die Bühne dort zeigt (`raumBildUrls`).
 * - Bedarfsbilder (`vorladen: 'bedarf'`) lädt Stufe 2 nie, auch nicht über die Szene ihres Raums (Halle des Wächters).
 * - Stufe 2: nach den späten Texturen und den Teilen des Stands zuerst die Szenen aller übrigen Räume mit dem jetzigen Stand, dann die übrigen Teile (die Drachen des
 *   Händlers zuerst, dann alle aus `TEIL_DATEIEN`), dann dieselben Räume in der nächsten Jahreszeit, zuletzt der Rest
 *   des Manifests – kleine Bilder der Fenster vor großen Hintergründen anderer Stufen.
 */
import { TEIL_DATEIEN, teilDateienFuer, teilDateienFuerEi } from '@drachen/darstellung';
import { type Spielstand, aussehenVon, eiAussehen, kalender, stallDrachen, urkundeVon } from '@drachen/kern';
import { BILDER, bild, istBedarfsbild, ladeklasse } from '../../raeume/bilder.ts';
import { bildUrl, scharfeBildUrl } from '../../raeume/bildquellen.ts';
import { NAVIGATION, RAEUME, type Szene, szeneBilder, szeneFuer } from '../../raeume/index.ts';
import type { BildEintrag, BildId } from '../../raeume/typen.ts';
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

/** Alle Räume in der Reihenfolge der Leiste, danach die übrigen; die Box mit dem ersten Drachen im Stall. */
function raeumeMitParameter(stand: Spielstand): [RaumId, string | undefined][] {
  const box = stallDrachen(stand)[0]?.id;
  const reihe = [...new Set<RaumId>([...NAVIGATION.map((n) => n.raum), ...(Object.keys(RAEUME) as RaumId[])])];
  return reihe.map((r) => [r, r === 'box' ? box : undefined]);
}

/**
 * Alle vorzuladenden Raumbilder eines Manifests für Stufe 2: kleine Bilder der Fenster vor großen Hintergründen anderer
 * Stufen; Einträge mit `vorladen: 'bedarf'` bleiben aus Stufe 2 heraus.
 */
export function stufenBilder(
  manifest: Readonly<Record<BildId, Pick<BildEintrag, 'art' | 'vorladen'>>>,
  zuUrl: (id: BildId) => string = bildUrl,
  scharfeUrl: (id: BildId) => string = scharfeBildUrl,
): string[] {
  // Zeigt die Bühne einen Hintergrund in der 2×-Fassung, nützt die einfache nichts; alle 2×-Fassungen auf Vorrat wären zu
  // schwer. Die der Räume laden mit ihrer Szene (`szeneUrls`), der Rest beim Betreten.
  const nurScharf = (id: BildId, e: Pick<BildEintrag, 'art'>): boolean => e.art === 'hintergrund' && scharfeUrl(id) !== zuUrl(id);
  const eintraege = Object.entries(manifest).filter(([id, e]) => ladeklasse(e) !== 'bedarf' && !nurScharf(id, e));
  return [
    ...eintraege.filter(([, e]) => e.art !== 'hintergrund'),
    ...eintraege.filter(([, e]) => e.art === 'hintergrund'),
  ].map(([id]) => zuUrl(id));
}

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
    liste.push({ schluessel: url, art: 'bild', gewicht: 1, dekodieren });
  }
  return liste;
}

/** Eingabe des Plans zum Spielstand und zum Raum der Adresse (`null`: Entwicklerseite, keine Szene). */
export function vorladeEingabe(
  stand: Spielstand, raum: RaumId | null, parameter: string | undefined, schriften: readonly string[], groesse: PlanEingabe['groesse'],
): PlanEingabe {
  const raeume = raeumeMitParameter(stand);
  const spaeter: Spielstand = { ...stand, woche: naechsteJahreszeit(stand.woche) };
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
    danach: [
      raeume.flatMap(([r, p]) => szeneUrls(r, stand, p)),
      raeume.flatMap(([r, p]) => szeneUrls(r, spaeter, p)),
    ],
    alleBilder: stufenBilder(BILDER),
    groesse,
  };
}
