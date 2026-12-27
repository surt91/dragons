/**
 * Bindungsmomente (ADR 0013, drachenleben.md): Erreicht ein Drache zum ersten Mal „Verbunden“ oder „Seelenband“,
 * gibt es eine kurze Szene (Brief `bindungsmoment`, die App zeigt sie als Fenster) und eine neue Möglichkeit
 * (als `Brief.folgen`):
 * ab „Verbunden“ das Reiten (weitere Ausflugsziele), ab „Seelenband“ begleitet der Drache den Züchter auf dem Hof.
 *
 * `mitBindung` merkt den Moment am Drachen vor; `schreibeBindungsmomente` schreibt die Briefe (am Wochenende und
 * nach Aktionen, die Bindung bringen).
 */
import type { Aussehen } from '../aussehen.ts';
import { AUSFLUG, AUSFLUGSZIELE } from './daten/ausfluege.ts';
import { BINDUNGSMOMENTE, BINDUNGSMOMENT_ABSENDER, BINDUNGSMOMENT_MOEGLICHKEIT } from './daten/bindungsmomente.ts';
import { bindungsstufe, staerksterWesenszug } from './drachenleben.ts';
import { aussehenVon, eigeneDrachen, fuelleText, idNummer, kannFliegen, lebensphase, mitDrache, phaenotypVon } from './grundlagen.ts';
import { schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichSzene } from './sprechtexte.ts';
import { type Brief, type Drache, type Spielstand, Spielfehler } from './typen.ts';
import { istUnterwegs } from './unterwegs.ts';

/** Kann der Drache fliegen (Himmelsbauplan oder genug Flügel)? */
export function istFlugfaehig(d: Pick<Drache, 'genom' | 'musterSeed'>): boolean {
  return kannFliegen(phaenotypVon(d).aussehen);
}

/**
 * Warum der Züchter (noch) nicht auf diesem Drachen reiten kann, oder `null`: ab „Verbunden“, erwachsen, flugfähig.
 */
export function reitGrund(d: Drache, woche: number): string | null {
  if (d.bindung < AUSFLUG.reitenAbBindung) return 'Reiten geht erst ab der Bindung „Verbunden“.';
  if (!AUSFLUG.reitenPhasen.includes(lebensphase(d, woche))) return `${d.rufname} ist noch zu jung zum Reiten.`;
  if (!istFlugfaehig(d)) return `${d.rufname} kann nicht fliegen.`;
  return null;
}

/** Drachen mit Seelenband, die den Züchter auf dem Hof begleiten (stärkste Bindung zuerst, ohne die auf Expedition) – für die Gestütsübersicht. */
export function hofbegleiter(stand: Spielstand): string[] {
  return eigeneDrachen(stand)
    .filter((d) => bindungsstufe(d.bindung) === 'seelenband' && !istUnterwegs(stand, d.id))
    .sort((a, b) => b.bindung - a.bindung || idNummer(a.id) - idNummer(b.id))
    .map((d) => d.id);
}

function reitZiele(): string {
  return Object.values(AUSFLUGSZIELE).filter((z) => z.reiten).map((z) => z.name).join(' und ');
}

/**
 * Titel und Szene eines Bindungsmoments. Beides folgt allein aus dem Drachen (das Wesen hängt an Genom und Musterkeim
 * und ändert sich nie) und der Stufe; so hat ein Moment seinen Text auch, wenn sein Brief längst aus dem Poststapel
 * gefallen ist (Erinnerungswand im Trophäenzimmer).
 */
export function bindungsmomentSzene(d: Drache, stufe: 'verbunden' | 'seelenband'): { titel: string; text: string } {
  return { titel: fuelleText(BINDUNGSMOMENTE[stufe].titel, d), text: fuelleText(szenenvorlage(d, stufe), d) };
}

function szenenvorlage(d: Drache, stufe: 'verbunden' | 'seelenband'): string {
  return BINDUNGSMOMENTE[stufe].szenen[staerksterWesenszug(d) ?? 'freundlich'];
}

/** Szene (nach dem Wesen des Drachen) und die neue Möglichkeit als Folgen (nach Stufe und Alter). */
function momentText(d: Drache, stufe: 'verbunden' | 'seelenband', woche: number): { titel: string; text: string; folgen: string[] } {
  const m = BINDUNGSMOMENT_MOEGLICHKEIT;
  const folgen = stufe === 'seelenband' ? [m.begleiten]
    : [AUSFLUG.reitenPhasen.includes(lebensphase(d, woche)) ? m.reiten : m.reitenSpaeter, m.ziele];
  return { ...bindungsmomentSzene(d, stufe), folgen: folgen.map((f) => fuelleText(f, d, { ziele: reitZiele() })) };
}

/**
 * Schreibt die Briefe aller vorgemerkten Bindungsmomente (`Drache.bindungsmomente` mit `briefId: null`) und liefert
 * die neuen Briefe (die App zeigt sie als Fenster).
 */
export function schreibeBindungsmomente(stand: Spielstand): { stand: Spielstand; briefe: Brief[] } {
  let s = stand;
  const briefe: Brief[] = [];
  for (const d0 of eigeneDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    if (!(d0.bindungsmomente ?? []).some((m) => m.briefId === null)) continue;
    let d = s.drachen[d0.id]!;
    for (const m of d.bindungsmomente!.filter((x) => x.briefId === null)) {
      const { titel, text, folgen } = momentText(d, m.stufe, s.woche);
      s = schreibeBrief(s, { art: 'bindungsmoment', absender: BINDUNGSMOMENT_ABSENDER, betreff: titel, text, folgen, drachenId: d.id, aufnahmen: aufnahmen(sprichSzene(szenenvorlage(d, m.stufe))) });
      const brief = s.post[s.post.length - 1]!;
      briefe.push(brief);
      d = { ...d, bindungsmomente: d.bindungsmomente!.map((x) => (x === m ? { ...x, briefId: brief.id } : x)) };
    }
    s = mitDrache(s, d);
  }
  return { stand: s, briefe };
}

export interface BindungsmomentInfo {
  readonly briefId: string;
  readonly drachenId: string;
  readonly name: string;
  readonly stufe: 'verbunden' | 'seelenband';
  readonly titel: string;
  /** Die Szene. Die neue Möglichkeit steht in `Brief.folgen`. */
  readonly text: string;
  /** Neue Möglichkeit: `reiten` (ab „Verbunden“) bzw. `begleiten` (ab „Seelenband“). */
  readonly moeglichkeit: 'reiten' | 'begleiten';
  /** Kann der Züchter jetzt schon reiten (bei `reiten`)? */
  readonly reitenMoeglich: boolean;
  readonly aussehen: Aussehen;
}

/** Daten für das Fenster eines Bindungsmoments (aus dem Brief). */
export function bindungsmomentInfo(stand: Spielstand, briefId: string): BindungsmomentInfo {
  const brief = stand.post.find((b) => b.id === briefId);
  if (!brief || brief.art !== 'bindungsmoment' || !brief.drachenId) throw new Spielfehler('keinBindungsmoment', 'Dieser Brief ist kein Bindungsmoment.');
  const d = stand.drachen[brief.drachenId];
  if (!d) throw new Spielfehler('unbekannterDrache', `Drache ${brief.drachenId} gibt es nicht.`);
  const m = d.bindungsmomente?.find((x) => x.briefId === briefId);
  const stufe = m?.stufe ?? 'verbunden';
  return {
    briefId, drachenId: d.id, name: d.rufname, stufe, titel: brief.betreff, text: brief.text,
    moeglichkeit: stufe === 'seelenband' ? 'begleiten' : 'reiten', reitenMoeglich: reitGrund(d, stand.woche) === null,
    aussehen: aussehenVon(d, stand.woche),
  };
}
