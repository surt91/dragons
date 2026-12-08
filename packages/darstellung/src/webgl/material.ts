/**
 * Material eines Zeichenbefehls: welche Textur, welche Farbverläufe und welche Effekte.
 * Wird vom Renderer 1:1 in Shader-Uniforms übersetzt.
 */
import type { Rampe } from '../farbe.ts';
import type { Ausschnitt, KopfStueck, TeilName, UV } from '../teile/manifest.ts';
import type { SkelettTeilName } from '../teile/skelett.ts';

/**
 * - `normal`: Textur an `uv`.
 * - `schuppen`: Körperstreifen; v wird aus der Querkoordinate q berechnet, die Schuppenscheibe
 *   wird gekachelt (feinere Schuppen), darunter folgen die Bauchplatten.
 * - `glied`: Gliedmaßen; Schuppen in fester Weltgröße (v der Ecke = Zahl der Reihen quer),
 *   damit dicke Oberschenkel und dünne Unterschenkel gleich große Schuppen tragen.
 * - `feld`: Flügelhaut; zusätzlich Schattierung je Feld (dunkler an den Fingern und am Rand).
 */
export type Modus = 'normal' | 'schuppen' | 'glied' | 'feld';

export interface SchuppenParameter {
  /** Erste verwendete Bildzeile (oberer Rand). */
  vStart: number;
  /** Kachelbare Scheibe [v0, v1). */
  v0: number;
  v1: number;
  /** Ende der Flanke im Bild (Beginn der Bauchplatten bzw. Ende des Streifens). */
  vEnde: number;
  /** Anzahl der wiederholten Scheiben. */
  perioden: number;
  /** Waagrechter Versatz pro Scheibe (u). */
  versatz: number;
  /** Anteil der Scheibe, über den die Naht überblendet wird. */
  ueberblendung: number;
  /** Querposition (0–1), ab der die Bauchplatten beginnen; 1 = kein Bauch. */
  bauchQ: number;
  /** 0 = lineare Abbildung quer, 1 = Zylinderabbildung (Schuppen am Rand gestaucht). */
  zylinder: number;
}

export interface Material {
  textur: TeilName | null;
  modus?: Modus;
  schuppen?: SchuppenParameter;
  /** Farbverlauf der Haut (Schatten, Mitte, Licht). */
  haut: Rampe;
  bauch?: Rampe;
  /** Schwelle für den Bauch: im Modus `schuppen` auf der Bildzeile, sonst auf q. Negativ = kein Bauch. */
  bauchAb?: number;
  musterRampe?: Rampe;
  /** Deckkraft des Turing-Musters (0 = aus). */
  muster?: number;
  /** Multiplikator auf die Musterkoordinate (Anisotropie, z. B. für Streifen quer zum Körper). */
  musterStreckung?: UV;
  /** Schwellen der Mustermaske (Standard 0,24 … 0,56 für Turing-Muster; Eier nutzen die Maske fast linear). */
  musterKante?: readonly [number, number];
  /** Helligkeitsfaktor (ferne Seite dunkler). */
  hell?: number;
  deckung?: number;
  /** Kontrast der Malerei um 0,5. */
  kontrast?: number;
  /** Einblenden entlang s: Alpha = smoothstep(a, b, s). */
  fadeS?: readonly [number, number];
  /** Ausblenden am Ende entlang s: Alpha *= 1 − smoothstep(a, b, s). */
  fadeEnde?: readonly [number, number];
  /** Einblenden entlang q. */
  fadeQ?: readonly [number, number];
  /** Kreisförmig um einen Weltpunkt ausblenden: innerhalb r0 unsichtbar, ab r1 voll. */
  fadeKreis?: readonly [cx: number, cy: number, r0: number, r1: number];
  /** Halbebene: Alpha = 1 − smoothstep(d0, d1, ⟨p, n⟩) – oberhalb von d1 (in Richtung n) unsichtbar. */
  fadeEbene?: readonly [nx: number, ny: number, d0: number, d1: number];
  /** Weiche Längskanten (Anteil von q) – Kantenglättung für prozedurale Formen. */
  kante?: number;
  /** Zylindrische Schattierung quer (Licht von oben). */
  rundung?: number;
  /** Schillern (Iris-Effekt), 0 = aus. */
  schillern?: number;
  /** Bildbereich, in dem die Lichter gedämpft werden (gemalte Zähne ausblenden). */
  zahnMaske?: Ausschnitt;
  /** Augen-Umfärbung im Kopfbild; `zu`: geschlossenes Lid (schlafend). */
  auge?: { mitte: UV; radius: UV; rampe: Rampe; zu?: boolean };
  /** Stärke der Feld-Schattierung im Modus `feld`. */
  feld?: number;
  mischung?: 'normal' | 'multiplizieren';
  /** Nur Köpfe: ein Stück des Kopfes (Kiefergelenk) statt des ganzen Bildes. */
  stueck?: KopfStueck;
  /** Maulinneres ohne Zähne (Tiere ohne Zähne). */
  zahnlos?: boolean;
  /** Skelett-Teilesatz (`SKELETT_TEILE`) statt der regulären Textur nutzen. */
  skelett?: boolean;
  /** PROTOTYP (BEIN_PROBE): anderes Bild des Skelett-Teilesatzes als das zu `textur` deckungsgleiche. */
  skelettBild?: SkelettTeilName;
}

/** Schuppen-Parameter für Körper bzw. Gliedmaßen aus den Teile-Metadaten. */
export function schuppenFuer(
  meta: { bauchAb?: number; schuppen: { v0: number; v1: number; versatz: number } },
  art: 'koerper' | 'glied',
  perioden: number,
): SchuppenParameter {
  const { v0, v1, versatz } = meta.schuppen;
  return art === 'koerper'
    ? { vStart: 0, v0, v1, vEnde: meta.bauchAb ?? 1, perioden, versatz, ueberblendung: 0.35, bauchQ: 0.64, zylinder: 0.4 }
    : { vStart: 0, v0, v1, vEnde: v1, perioden, versatz, ueberblendung: 0.35, bauchQ: 1, zylinder: 0.7 };
}

/** Höhe der Flanke in Bildhöhen (für das Seitenverhältnis der Kachelung). */
export function flankenHoehe(p: SchuppenParameter): number {
  return (p.v0 - p.vStart) + p.perioden * (p.v1 - p.v0) + (p.vEnde - p.v1);
}
