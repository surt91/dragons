/**
 * Was im Spiel vorgelesen wird (ADR 0059): je Anlass die Sprechtexte in der Reihenfolge, in der sie erklingen, und die
 * Liste aller Sprechtexte für die Aufnahmen (`alleSprechtexte`). Wer einen Brief schreibt, holt seine Aufnahmen hier;
 * so kann kein Brief auf eine Aufnahme zeigen, die nicht auf der Liste steht. Der Bericht des Stallburschen fehlt: Er
 * besteht nur aus Neuigkeiten der Woche.
 */
import { ATELIER_BRIEF } from './daten/atelier.ts';
import { AUFTRAGGEBER, type AuftraggeberDef, AUFTRAG_TEXTE, DECK_ANFRAGER, type DeckAnfragerDef } from './daten/auftraege.ts';
import type { AusflugErgebnisDef } from './daten/ausfluege.ts';
import { BESUCH_GAESTE, BESUCH_GAESTE_IDS, type BesuchsGast, type BesuchsGastDef, DORFKINDER } from './daten/besuch.ts';
import { BINDUNGSMOMENTE } from './daten/bindungsmomente.ts';
import { EXPEDITION, EXPEDITIONEN, type ExpeditionDef, REISE_ANTWORTEN } from './daten/expeditionen.ts';
import { KRAEMER_WAREN } from './daten/kraemer.ts';
import { AMTLICHER_GRUSS, EINLADUNG, JOST_BRIEF } from './daten/post.ts';
import { type BriefFassungen, RIVALEN_BRIEFE, RIVALEN_VORSTELLUNG, ZUECHTER, type ZuechterDef } from './daten/rivalen.ts';
import { AUSFLUG_SZENEN } from './daten/schatzsuchen.ts';
import { BRIEF_SPRECHFASSUNG as B, type StimmeId } from './daten/stimmen.ts';
import { SZENARIO_TEXTE } from './daten/szenarien.ts';
import { BESONDERE_FUNDSTUECKE, PREISANSAGE, WANDSTUECKE } from './daten/trophaeenzimmer.ts';
import { VORHABEN, VORHABEN_TEXTE, type VorhabenId } from './daten/vorhaben.ts';
import { BRIEF_ODILA_AUFBRUCH, REZEPTE } from './daten/werkbank.ts';
import { EHRENGAST, FESTTAGE } from './daten/wettbewerb.ts';
import { HALTER, type HalterDef } from './daten/zucht.ts';
import { aufnahmeId, type Sprechtext } from './sprechen.ts';

const sagt = (stimme: StimmeId, ...texte: readonly string[]): Sprechtext[] => texte.map((text) => ({ stimme, text }));
const gruss = (stimme: StimmeId, formel: string, name: string): Sprechtext => ({ stimme, text: `${formel}, ${name}.` });

/** Erzählte Szene oder Beschreibung (Abenteuer, Bindungsmoment, Besuch, Rezept, Fundstück …): der Erzähler, wörtliche Rede die Figur. */
export const sprichSzene = (text: string): Sprechtext[] => sagt('erzaehler', text);

/** Schlussfenster eines Szenarios. */
export function sprichSzenario(ausgang: 'geschafft' | 'verfehlt'): Sprechtext[] {
  const t = SZENARIO_TEXTE.schluss;
  switch (ausgang) {
    case 'geschafft': return sprichSzene(`${t.geschafft} ${t.held}`);
    case 'verfehlt': return sprichSzene(`${t.verfehlt} ${t.weiter}`);
    default: return ausgang satisfies never;
  }
}

export function sprichWillkommen(weg: 'klassisch' | 'werkstatt' | 'markt' | 'szenario', nest: 'ei' | 'paar' | 'leer'): Sprechtext[] {
  const w = B.willkommen;
  const jost = gruss('jost', JOST_BRIEF.gruss, JOST_BRIEF.name);
  switch (weg) {
    case 'klassisch': return [...sagt('jost', ...w.klassisch), jost];
    case 'szenario': return [...sagt('jost', ...w.szenario, w.vorhaben), jost];
    case 'werkstatt':
    case 'markt':
      return [...sagt('jost', ...w[weg], ...(nest === 'ei' ? [w.mitEi] : nest === 'paar' ? [w.mitPaar] : []), w.stroh), jost];
    default: return weg satisfies never;
  }
}
export const sprichAbschied = (): Sprechtext[] => [...sagt('jost', ...B.abschied), gruss('jost', JOST_BRIEF.abschied, JOST_BRIEF.name)];
export const sprichHoffest = (): Sprechtext[] => [...sagt('jost', B.hoffest), gruss('jost', JOST_BRIEF.gruss, JOST_BRIEF.name)];

/** Brief zum Ende eines Vorhabens; `geheimnis`: ob dabei etwas über den Drachen herauskam oder nichts mehr offen war. */
export const sprichVorhaben = (id: VorhabenId, geheimnis: 'entdeckt' | 'nichtsNeues' | null): Sprechtext[] => {
  const zusatz = { entdeckt: B.vorhabenEntdeckt, nichtsNeues: VORHABEN_TEXTE.nichtsNeues };
  return sagt('jost', VORHABEN[id].abschluss.text, ...(geheimnis ? [zusatz[geheimnis]] : []));
};

export function sprichHalterbrief(h: HalterDef, anlass: keyof typeof B.halter): Sprechtext[] {
  const akzent = { schlupf: h.schlupfSatz, erfolg: h.erfolgSatz, taub: '', abschied: '' }[anlass];
  return [...sagt(h.stimme, B.halter[anlass].replace('{akzent}', akzent)), gruss(h.stimme, h.gruss, h.name)];
}

export const sprichVerband = (anlass: keyof typeof B.verband): Sprechtext[] => [
  ...sagt('siegelmann', B.verband[anlass]), gruss('siegelmann', AMTLICHER_GRUSS, 'der Verband der Drachenzüchter'),
];
export const sprichSiegerurkunde = (): Sprechtext[] => sagt('erzaehler', B.siegerurkunde);
/** Einladung zum Festtag: Anfang, Höhepunkt (leer, wenn es keinen gibt) und Schluss, wie sie der Brief zusammensetzt. */
export const sprichEinladung = (anfang: string, hoehepunkt: string, schluss: string): Sprechtext[] =>
  sagt('erzaehler', ...[anfang, hoehepunkt, schluss, B.einladungGruss].filter((t) => t !== ''));
export const sprichEhreneinladung = (): Sprechtext[] => sagt('erzaehler', EHRENGAST.brief.text);

export const sprichAuftrag = (k: AuftraggeberDef): Sprechtext[] => [
  ...sagt(k.stimme, AUFTRAG_TEXTE.einleitung[k.ton].replace('{anlass}', k.anlass), B.auftragWunsch), gruss(k.stimme, k.gruss, k.name),
];
export const sprichDeckanfrage = (a: DeckAnfragerDef): Sprechtext[] => [...sagt(a.stimme, AUFTRAG_TEXTE.deckText), gruss(a.stimme, a.gruss, a.name)];

/** Brief der Kundschafterin: der Zusatz einer glänzenden Rückkehr und der Satz zur Antwort auf ihre Frage, wo es sie gibt. */
export const sprichExpedition = (text: string, ...zusaetze: readonly string[]): Sprechtext[] => [
  ...sagt('merle', text, ...zusaetze.filter((z) => z !== '')), gruss('merle', EXPEDITION.gruss, EXPEDITION.absender),
];
/** Merles Frage unter dem Brief von unterwegs (ADR 0071). */
export const sprichReisefrage = (frage: string): Sprechtext[] => sagt('merle', frage);
export const sprichRivalenbrief = (z: ZuechterDef, text: string): Sprechtext[] => [...sagt(z.sprecher, text), gruss(z.sprecher, z.gruss, z.unterschrift)];
export function sprichBesuchsbrief(gast: BesuchsGast, text: string): Sprechtext[] {
  const z = gast === 'dorfkinder' ? { sprecher: 'lene' as const, gruss: DORFKINDER.gruss, unterschrift: DORFKINDER.unterschrift } : ZUECHTER[gast]!;
  return [...sagt(z.sprecher, text), gruss(z.sprecher, z.gruss, z.unterschrift)];
}
export const sprichAbenteuerbrief = (b: Pick<NonNullable<AusflugErgebnisDef['brief']>, 'stimme' | 'text'>): Sprechtext[] => sagt(b.stimme, b.text);
export const sprichAtelierbrief = (anlass: keyof typeof ATELIER_BRIEF.anlass): Sprechtext[] => [
  ...sagt('malerin', ATELIER_BRIEF.anlass[anlass].text), gruss('malerin', ATELIER_BRIEF.gruss, 'deine Malerin'),
];
/** Das Gesuch des Krämers in seinem Fenster. */
export const sprichGesuch = (wunsch: string): Sprechtext[] => sagt('kaspar', wunsch);

/** Ein Eintrag der Aufnahmeliste: der Text, seine Kennung und wo er vorkommt (zum Nachschlagen). */
export interface SprechtextEintrag extends Sprechtext {
  readonly id: string;
  readonly ort: string;
}

/** Alle Sprechtexte des Kerns, jeder einmal. */
export function alleSprechtexte(): readonly SprechtextEintrag[] {
  const liste = new Map<string, SprechtextEintrag>();
  const dazu = (ort: string, texte: readonly Sprechtext[]): void => {
    for (const t of texte) {
      const id = aufnahmeId(t);
      if (!liste.has(id)) liste.set(id, { ...t, id, ort });
    }
  };
  for (const s of AUSFLUG_SZENEN) {
    dazu(`${s.id}/text`, sprichSzene(s.text));
    s.textJe?.forEach((f, i) => dazu(`${s.id}/text-${i + 1}`, sprichSzene(f.text)));
    s.wahl.forEach((w, i) => {
      const ergebnisse: readonly (readonly [string, AusflugErgebnisDef | undefined])[] = [['wahl', w.ergebnis], ['misslungen', w.misslungen]];
      for (const [wie, e] of ergebnisse) {
        if (!e) continue;
        dazu(`${s.id}/${wie}-${i + 1}`, sprichSzene(e.text));
        if (e.brief) dazu(`${s.id}/brief`, sprichAbenteuerbrief(e.brief));
      }
    });
  }
  dazu('brief/odila-aufbruch', sprichAbenteuerbrief(BRIEF_ODILA_AUFBRUCH));
  for (const [stufe, m] of Object.entries(BINDUNGSMOMENTE)) for (const [zug, text] of Object.entries(m.szenen)) dazu(`bindung/${stufe}-${zug}`, sprichSzene(text));
  for (const gast of BESUCH_GAESTE_IDS) {
    const def: BesuchsGastDef = BESUCH_GAESTE[gast];
    def.briefe.forEach((b, i) => dazu(`besuch/${gast}-brief-${i + 1}`, sprichBesuchsbrief(gast, b.text)));
    def.briefe.forEach((b, i) => {
      dazu(`besuch/${gast}-anlass-${i + 1}`, sprichSzene(b.anlass));
      dazu(`besuch/${gast}-moment-${i + 1}`, sprichSzene(b.moment));
    });
  }
  for (const z of Object.values(ZUECHTER)) {
    if (!z) continue;
    for (const [anlass, v] of Object.entries(RIVALEN_VORSTELLUNG[z.zug])) dazu(`vorstellung/${z.sprecher}-${anlass}`, sprichSzene(v.text));
    const briefe: Readonly<Record<string, BriefFassungen>> = RIVALEN_BRIEFE[z.zug];
    for (const [anlass, f] of Object.entries(briefe)) f.forEach((b, i) => dazu(`rivale/${z.sprecher}-${anlass}-${i + 1}`, sprichRivalenbrief(z, b.text)));
  }
  for (const [id, e] of Object.entries(EXPEDITIONEN) as [string, ExpeditionDef][]) {
    dazu(`expedition/${id}-beschreibung`, sprichSzene(e.beschreibung));
    dazu(`expedition/${id}-unterwegs`, sprichExpedition(e.unterwegs));
    dazu(`expedition/${id}-frage`, sprichReisefrage(e.frage.text));
    dazu(`expedition/${id}-erfolg`, sprichExpedition(e.erfolg.text, e.glanz.text));
    dazu(`expedition/${id}-misserfolg`, sprichExpedition(e.misserfolg));
    for (const [zeit, f] of Object.entries(e.jeJahreszeit ?? {})) {
      if (f.beschreibung) dazu(`expedition/${id}-beschreibung-${zeit}`, sprichSzene(f.beschreibung));
      for (const teil of ['unterwegs', 'erfolg', 'misserfolg'] as const) {
        const text = f[teil];
        if (text) dazu(`expedition/${id}-${teil}-${zeit}`, sprichExpedition(text));
      }
    }
  }
  for (const [id, a] of Object.entries(REISE_ANTWORTEN)) for (const [ausgang, satz] of Object.entries(a.rueckkehr)) dazu(`expedition/antwort-${id}-${ausgang}`, sprichExpedition(satz));
  for (const h of HALTER) for (const anlass of Object.keys(B.halter) as (keyof typeof B.halter)[]) dazu(`halter/${h.id}-${anlass}`, sprichHalterbrief(h, anlass));
  for (const anlass of Object.keys(B.verband) as (keyof typeof B.verband)[]) dazu(`verband/${anlass}`, sprichVerband(anlass));
  for (const weg of ['klassisch', 'werkstatt', 'markt', 'szenario'] as const) for (const nest of ['ei', 'paar', 'leer'] as const) dazu(`willkommen/${weg}`, sprichWillkommen(weg, nest));
  dazu('brief/abschied', sprichAbschied());
  dazu('brief/hoffest', sprichHoffest());
  for (const id of Object.keys(VORHABEN) as VorhabenId[]) for (const g of ['entdeckt', 'nichtsNeues'] as const) dazu(`vorhaben/${id}`, sprichVorhaben(id, g));
  dazu('brief/siegerurkunde', sprichSiegerurkunde());
  dazu('brief/ehreneinladung', sprichEhreneinladung());
  const h = EINLADUNG.hoehepunkt;
  for (const t of [h.schau, ...Object.values(h.rennen), ...Object.values(h.zielschiessen), h.kampf, h.kampfturnier]) dazu('einladung/hoehepunkt', sprichEinladung('', t, ''));
  for (const t of EINLADUNG.schluss) dazu('einladung/schluss', sprichEinladung('', '', t));
  for (const f of FESTTAGE) dazu(`einladung/${f.name}`, sprichEinladung(f.einladung, '', ''));
  for (const k of AUFTRAGGEBER) dazu(`auftrag/${k.id}`, sprichAuftrag(k));
  for (const a of DECK_ANFRAGER) dazu(`deckanfrage/${a.id}`, sprichDeckanfrage(a));
  for (const anlass of Object.keys(ATELIER_BRIEF.anlass) as (keyof typeof ATELIER_BRIEF.anlass)[]) dazu(`atelier/${anlass}`, sprichAtelierbrief(anlass));
  for (const [zeit, orte] of Object.entries(KRAEMER_WAREN)) for (const [ort, g] of Object.entries(orte)) dazu(`kraemer/${zeit}-${ort}`, sprichGesuch(g.wunsch));
  for (const ausgang of ['geschafft', 'verfehlt'] as const) dazu(`szenario/${ausgang}`, sprichSzenario(ausgang));
  for (const [art, texte] of Object.entries(PREISANSAGE)) texte.forEach((t, i) => dazu(`preisverleihung/${art}-${i + 1}`, sprichSzene(t)));
  for (const [id, r] of Object.entries(REZEPTE)) dazu(`rezept/${id}`, sprichSzene(r.text));
  for (const [id, f] of Object.entries(BESONDERE_FUNDSTUECKE)) {
    dazu(`fundstueck/${id}`, sprichSzene(f.beschreibung));
    if ('bannstueck' in f && 'geloestBeschreibung' in f.bannstueck) dazu(`fundstueck/${id}-geloest`, sprichSzene(f.bannstueck.geloestBeschreibung));
  }
  for (const [id, w] of Object.entries(WANDSTUECKE)) dazu(`wandstueck/${id}`, sprichSzene(w.beschreibung));
  return [...liste.values()];
}
