/**
 * Welches Gestüt diese Seite zeigt (ADR 0050). Steht mit `ladeStart` fest und bleibt bis zum Neuladen gleich: Alles,
 * was die Seite schreibt, gehört diesem Platz, auch wenn inzwischen umgeschaltet wurde.
 */
import { type Ladeergebnis, type Speicher, fehlerText, ladeSpielstand } from './speicher.ts';
import { type Umgebung, leseVerzeichnis, oeffneGestuet, schalteUm, verzeichnisJetzt } from './plaetze.ts';
import { mitFrist } from './idb.ts';
import { browserAblage } from './platz-ablage.ts';
import { ERSTER_PLATZ, type PlatzId, neuePlatzId, platzSchluessel } from './platz-schluessel.ts';

export interface Start {
  readonly platz: PlatzId;
  readonly geladen: Exclude<Ladeergebnis, { art: 'fehler' }>;
  /** Der Stand des gewählten Gestüts ließ sich nicht laden. Er bleibt liegen, `platz` ist ein neuer, leerer. */
  readonly unlesbar: string | null;
  /**
   * Zum offenen Gestüt gibt es keinen Stand, obwohl dort einer war, oder das Verzeichnis fehlt. `'irgendeiner'`: Das Verzeichnis fehlt, jedes ruhende Gestüt kommt infrage.
   */
  readonly vermisst: PlatzId | 'irgendeiner' | null;
}

/** So lange wartet der Start auf die Ablage, wenn nur vielleicht etwas darin liegt. */
const ABLAGE_WARTEN_MS = 3000;
/** So lange wartet er auf ein Gestüt, das es geben muss. Danach geht es nicht weiter: Ein neues Spiel wäre das falsche. */
const STAND_WARTEN_MS = 10_000;

async function textAusAblage(ablage: Umgebung['ablage'], id: PlatzId, wartenMs: number): Promise<string | null> {
  const antwort = await mitFrist(ablage.hole(id).then((buendel) => ({ buendel })), wartenMs);
  if (!antwort) throw new Error('Die Datenbank des Browsers antwortet nicht.');
  return antwort.buendel?.daten.spielstand ?? null;
}

/**
 * Liest nur. `neueId` liefert die Kennung für einen Ersatzplatz. Wirft, wenn es ein Gestüt gibt und die Ablage es nicht
 * herausgibt: Dann hilft Neuladen, ein neues Spiel nicht.
 */
export async function bestimmeStart(
  u: Pick<Umgebung, 'speicher' | 'ablage'> | null, neueId: () => PlatzId = neuePlatzId, wartenMs = STAND_WARTEN_MS,
): Promise<Start> {
  if (!u) return { platz: ERSTER_PLATZ, geladen: { art: 'leer' }, unlesbar: null, vermisst: null };
  const { speicher } = u;
  const { aktiv, plaetze } = verzeichnisJetzt(speicher);
  const verzeichnet = leseVerzeichnis(speicher) !== null;
  // Schon einmal gespeichert?
  const warDa = plaetze.find((p) => p.id === aktiv)?.aufschrift != null;
  const ausAblage = async (): Promise<string | null> => {
    // Ohne Verzeichnis ist nicht sicher, dass dieses Gestüt offen war: Das klärt die Suche (`sucheVermisstes`)
    if (!verzeichnet) return null;
    try {
      // Zu einem noch nie gespeicherten Gestüt liegt dort wohl nichts: nicht lange warten
      return await textAusAblage(u.ablage, aktiv, warDa ? wartenMs : Math.min(wartenMs, ABLAGE_WARTEN_MS));
    } catch (e) {
      if (warDa) throw e;
      console.warn('Ablage der Gestüte nicht lesbar:', fehlerText(e));
      return null;
    }
  };
  // Der Nachtrag im `Speicher` ist nie älter als der Stand in der Ablage (`stand-schreiber.ts`)
  const geladen = ladeSpielstand(speicher.getItem(platzSchluessel('spielstand', aktiv)) || (await ausAblage()));
  switch (geladen.art) {
    case 'geladen': return { platz: aktiv, geladen, unlesbar: null, vermisst: null };
    case 'fehler': return { platz: neueId(), geladen: { art: 'leer' }, unlesbar: geladen.fehler, vermisst: null };
    case 'leer':
      if (!verzeichnet) return { platz: aktiv, geladen, unlesbar: null, vermisst: 'irgendeiner' };
      // Schon einmal gespeichert, jetzt weg: nicht unter derselben Kennung neu beginnen
      return { platz: warDa ? neueId() : aktiv, geladen, unlesbar: null, vermisst: warDa ? aktiv : null };
    default: return geladen satisfies never;
  }
}

export interface Suchergebnis {
  /**
   * Der nächste Start öffnet einen anderen Platz: neu laden, bevor hier etwas gespeichert ist. `'gestuet'`: Dort liegt
   * ein früheres Gestüt. `'neuesSpiel'`: Derselbe Start beginnt nur an einem anderen Platz, die Angaben der Adresse gelten weiter.
   */
  readonly neuLaden: 'gestuet' | 'neuesSpiel' | null;
  readonly hinweis: string | null;
}

/**
 * Sucht vor dem ersten Speichern in der Ablage nach dem vermissten Gestüt und öffnet es. Geht das nicht, beginnt das neue
 * Spiel an einem Platz, unter dem dort nichts ruht: Sonst überschriebe es beim nächsten Auslagern den alten Stand.
 */
export async function sucheVermisstes(
  u: Umgebung,
  { platz, vermisst }: Pick<Start, 'platz' | 'vermisst'>,
  pruefe: (stand: string) => string | null,
  neueId: () => PlatzId = neuePlatzId,
  wartenMs = ABLAGE_WARTEN_MS,
): Promise<Suchergebnis> {
  if (vermisst === null) return { neuLaden: null, hinweis: null };
  // Nur die Liste hat eine Frist: Ein begonnenes Öffnen läuft zu Ende, sonst schaltete es mitten im Spiel um
  const ruhend = await Promise.race([
    u.ablage.liste().catch((e: unknown) => {
      console.warn('Ruhende Gestüte nicht lesbar', e);
      return null;
    }),
    new Promise<null>((ok) => setTimeout(() => ok(null), wartenMs)),
  ]);
  const id = vermisst === 'irgendeiner' ? ruhend?.[0] : ruhend?.find((x) => x === vermisst);
  let hinweis: string | null = null;
  if (id !== undefined) {
    const fehler = await oeffneGestuet(u, id, pruefe).catch((e: unknown) => (e instanceof Error ? e.message : String(e)));
    if (fehler === null) return { neuLaden: 'gestuet', hinweis: null };
    hinweis = `Ein früheres Gestüt ließ sich nicht öffnen (${fehler.replace(/\.$/, '')}). Du findest es im Menü unter „Deine Gestüte“.`;
  }
  if (vermisst !== 'irgendeiner') {
    // `platz` ist schon ein neuer. Ohne Umschalten begänne jeder Start ein weiteres Gestüt
    return { neuLaden: null, hinweis: schalteUm(u.speicher, platz) ?? hinweis };
  }
  if (ruhend !== null && !ruhend.includes(platz)) return { neuLaden: null, hinweis };
  // Die Kennung der Seite steht fest, deshalb neu laden. Danach gibt es ein Verzeichnis, und die Suche wiederholt sich nicht
  const fehler = schalteUm(u.speicher, neueId());
  return { neuLaden: fehler === null ? 'neuesSpiel' : null, hinweis: fehler ?? hinweis };
}

/** `localStorage` oder `null`, wenn der Browser ihn nicht hergibt. */
export function browserSpeicher(): Speicher | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

let start: Start | null = null;

/** Liest das offene Gestüt ein (einmal je Seite). */
export async function ladeStart(): Promise<Start> {
  if (!start) {
    const speicher = browserSpeicher();
    start = await bestimmeStart(speicher && { speicher, ablage: browserAblage });
  }
  return start;
}

/** Vor `ladeStart` und im Vorführstand der Platz aus dem Verzeichnis. */
export function offenerPlatz(): PlatzId {
  const speicher = browserSpeicher();
  return start?.platz ?? (speicher ? verzeichnisJetzt(speicher).aktiv : ERSTER_PLATZ);
}
