/**
 * Laden nach Bedarf: welche Dateien der Teile ein Zeichenbefehl, ein Plan oder ein Drache braucht.
 *
 * - `texturWahl(material)`: die Bilder eines Befehls (Teil bzw. Kopfstück, geschlossenes Auge, Teilungsmaske). Der
 *   Renderer wählt seine Texturen genau hiermit, Bedarf und Zeichnen können also nicht auseinanderlaufen.
 * - `teilDateienFuer(aussehen)`: alles, was irgendein Bild dieses Drachen braucht (jede Pose, Boxtür, Papierfigur,
 *   offenes Maul, Schlaf). Die Teile stammen aus seinem Zeichenplan, je Teil kommt die ganze Ladegruppe
 *   (`TEIL_GRUPPEN`). Ist das geladen, zeichnet der Renderer diesen Drachen in jeder Form.
 */
import type { Aussehen, EiAussehen } from '@drachen/kern';
import { eiPlan } from '../ei/plan.ts';
import { KIEFER_BILDER, type KieferBilder, KOPF_ZU, TEILE, TEIL_GRUPPEN, type TeilName, istKopf } from '../teile/manifest.ts';
import { SKELETT_TEILE, istSkelettTeil } from '../teile/skelett.ts';
import { STUECKE } from './kiefer.ts';
import type { Material } from './material.ts';
import { type Befehl, zeichenplan } from './plan.ts';

/** Eigene URLs für die Teile (z. B. außerhalb von Vite). */
export type TeileQuellen = Partial<Record<TeilName, string>>;

const KEIN_KANAL = [0, 0, 0] as const;

/** Bilder eines Zeichenbefehls (URLs); `teil` null: ohne Textur (Schatten, Lasuren). */
export interface Texturwahl {
  teil: string | null;
  /** Das Teil ist der Kopf mit geschlossenem Auge (das Lid des Shaders entfällt). */
  zu: boolean;
  /** Teilungsmaske des Kiefergelenks und ihr Kanal für dieses Stück. */
  maske: string | null;
  kanal: readonly [number, number, number];
}

/**
 * Bilder eines Befehls. Stücke des Kopfes (Kiefergelenk) und geschlossene Augen gibt es nur für Köpfe aus dem Paket;
 * bei eigenen Kopfbildern bleibt der Oberkopf das ganze Bild und die übrigen Stücke fallen weg (null).
 */
export function texturWahl(m: Material, eigene: TeileQuellen = {}): Texturwahl | null {
  const kopf = istKopf(m.textur) ? m.textur : null;
  const quelle = kopf && m.stueck ? STUECKE[m.stueck].quelle : undefined;
  const skelettTeil = m.skelettBild ?? m.textur;
  const skelettUrl = m.skelett && istSkelettTeil(skelettTeil) ? SKELETT_TEILE[skelettTeil].url : undefined;
  if (m.skelett && quelle && 'bild' in quelle) return null;
  const bilder: KieferBilder | undefined = kopf && !eigene[kopf] ? KIEFER_BILDER[kopf] : undefined;
  if (quelle && 'bild' in quelle) {
    const schluessel: keyof KieferBilder = m.zahnlos ? `${quelle.bild}-zahnlos` : quelle.bild;
    const teil = bilder?.[schluessel];
    return teil ? { teil, zu: false, maske: null, kanal: KEIN_KANAL } : null;
  }
  // Retuschiertes Bild des Stücks (Unterkiefer ohne Barthaar), wo der Kopf eines hat; es enthält kein Auge
  const retusche = !skelettUrl && quelle && 'retusche' in quelle && quelle.retusche ? bilder?.[quelle.retusche] : undefined;
  // Schlaf: eigener Kopf mit geschlossenem Auge statt des Lids als Auflage (Skelett hat kein Lid)
  const zu = !skelettUrl && !retusche && kopf && bilder && m.auge?.zu ? KOPF_ZU[kopf] : undefined;
  const teil = retusche ?? zu ?? (m.textur ? (eigene[m.textur] ?? skelettUrl ?? TEILE[m.textur].url) : null);
  const kanal = quelle && 'kanal' in quelle ? quelle.kanal : undefined;
  const maske = kanal ? bilder?.teilung : undefined;
  if (kanal && !maske) return m.stueck === 'oberkopf' ? { teil, zu: !!zu, maske: null, kanal: KEIN_KANAL } : null;
  return { teil, zu: !!zu, maske: maske ?? null, kanal: maske && kanal ? kanal : KEIN_KANAL };
}

/** Dateien, die diese Befehle brauchen (genau die, die der Renderer beim Zeichnen bindet). */
export function befehlsDateien(befehle: readonly Befehl[], eigene: TeileQuellen = {}): Set<string> {
  const dateien = new Set<string>();
  for (const b of befehle) {
    const w = texturWahl(b.material, eigene);
    if (w?.teil) dateien.add(w.teil);
    if (w?.maske) dateien.add(w.maske);
  }
  return dateien;
}

/**
 * Alle Dateien, die ein Bild dieses Drachen brauchen kann: die Ladegruppen der Teile aus seinem Zeichenplan im Stand.
 * Jede Pose zeigt dieselben Teile (andere Posen biegen sie nur, die Boxtür zeigt weniger); Maul und Auge stecken in der
 * Gruppe des Kopfes. Das prüft ein Test über alle Posen, Bewegungen und die Papierfigur. Gleiches Aussehen, gleiche Liste.
 */
export function teilDateienFuer(a: Aussehen, optionen?: { readonly skelett?: boolean }): readonly string[] {
  if (optionen?.skelett) {
    const plan = zeichenplan(a, { pose: 'stehend', skelett: true });
    const dateien = befehlsDateien(plan.befehle);
    if (plan.kiefer) dateien.add(KIEFER_BILDER[plan.kiefer.kopf].teilung);
    return [...dateien];
  }
  const namen = new Set<TeilName>();
  for (const b of zeichenplan(a, { pose: 'stehend' }).befehle) if (b.material.textur) namen.add(b.material.textur);
  return [...new Set([...namen].flatMap((n) => TEIL_GRUPPEN[n]))];
}

/** Alle Dateien, die das Bild eines Eis braucht. */
export function teilDateienFuerEi(ei: EiAussehen): readonly string[] {
  return [...befehlsDateien(eiPlan(ei).befehle)];
}
