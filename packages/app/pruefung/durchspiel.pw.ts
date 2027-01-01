/**
 * Durchspieltest im echten Browser (echte Maus- und Tastaturereignisse), in unabhängigen Tests, die parallel laufen:
 *
 * - Einstieg: Info-Zeichen mit Maus und Tastatur, Handbuch über den Verweis im Erklärzettel.
 * - Neues Spiel, kurz: Vorladen ganz durch, Einstieg, Vorhaben wählen, zweimal „Weiter“.
 * - Gestüt gründen (ADR 0031) über die Werkstatt, nur mit der Tastatur: Urkunde, Startweg, Werkstatt, Siegel → erste Woche.
 * - Erstes Spieljahr (ein zusammenhängender Ablauf in Schritten): Plan der Jahreszeit (Vorhaben wählen) →
 *   Übersicht (Hover, Statuszeile) → Stall → Schiefertafel → Bruthaus (Ei ansehen) → Ausflug, Technik →
 *   Standardtafel → „Weiter“ über alle Halte bis ins zweite Jahr: Festtage am Anschlagbrett (je ein selbst geführter
 *   Start – einmal das echte Minispiel im Testmodus, sonst im Assistenzmodus – und einer vom Personal, Ergebnisfenster),
 *   Schlupf mit Namensgebung, Kinderstube, Plan zu jeder Jahreszeit, Rückfrage vor „Weiter“, „Nur eine Woche“,
 *   Schauvorbereitung, Bindungsmoment (falls einer entsteht) → Jahreswertung → Tastatur (Tab, H, A, B, Esc) → Handbuch
 *   im Regal des Kontors.
 * - Zucht (ADR 0012) im Vorführstand `zucht`: Verbandshaus → Deckkatalog → Verpaarung mit einem Deckrüden → Vergleich
 *   der Eier (eines selbst ausbrüten, eines an einen Halter) → Paarungsbuch mit Nachwuchs-Vorschau → Schlupfbrief ins
 *   Zuchtbuch → Zuchtbuch (Verwandtschaft, Plätze) → Farbschläge → Knochenleuchte.
 * - Steckbrief im Vorführstand `ausgebaut`: Handlungen im Fuß ohne Scrollen, „Abgeben …“ mit Rückfrage und Esc, Verkauf.
 * - Menü in den Vorführständen `ausgebaut` und `expedition`: „Häufig“, „Drachen“ und Orte ohne Scrollen, Raumwechsel mit Fenster, Tastaturhilfe.
 * - Kinderstube im Vorführstand `erwachsen`: Jungtier im Bruthaus anklicken, vermitteln.
 * - Vorbereiteter Spielstand laden (Menü), einmal „Weiter“, archivierte Rangliste eines alten Festtags.
 * - Zielschießen (ADR 0018) im Vorführstand `zielschiessen`: drittes Plakat, Minispiel im Testmodus, Ergebnis.
 * - Arbeitswand im Kontor (ADR 0030) im Vorführstand `kontor`: Zettel an der Pinnwand (neue mit roter Nadel) → Klick
 *   öffnet die Übersicht → ein Hinweis führt ins Abenteuerbuch → zurück → Aktenschrank (ein Rivale ohne Akte) → Dossier.
 * - Trophäenzimmer (ADR 0023, ADR 0026) im Vorführstand `trophaeenzimmer`: durch die Tür im Kontor; freie Plätze erst
 *   beim Zeigen; im Raum ziehen mit echter Mausbewegung in vielen Schritten (aus der Leiste der Truhe in die Vitrine,
 *   von der Vitrine auf einen Ehrenplatz, zurück in die Truhe) und – in Chromium – mit dem Finger (Berührungsereignisse);
 *   Antippen und Antippen; eine Erinnerung umhängen; im Fenster Einräumen mit der Tastatur aufstellen und mit der Maus
 *   ziehen; Pokalschrank von selbst einräumen nach Rückfrage; Erinnerung aufhängen, groß ansehen, abnehmen.
 * - Abenteuer (ADR 0024) im Vorführstand `proben`: Gerücht im Abenteuerbuch (Taste E) → Burgkeller, der Drache brennt
 *   die Ranken allein weg, Ausklang im Burghof → Spaten beim Krämer → Grabung mit „Karte lesen“ daneben (Maus), die
 *   Szene bleibt offen → beim nächsten Ausflug richtig (Tastatur; die Stelle liest der Test aus den Hinweisen, wie ein Spieler), am selben
 *   Tag die Schlussstation mit dem Helm →
 *   Wandkarte → der Helm steht in der Vitrine.
 * - Kampf (ADR 0028, Kampfliga ADR 0033) im Vorführstand `kampf`: Plakat mit Spieltag, Ringregel und Gegner laut
 *   Spielplan, Tabelle und Spielplan der Liga → Antreten → der Kampf mit der Tastatur bis zum Ende (einmal mit dem
 *   Ruhigen Auge); die Ansage liest der Test aus der Ansage für Bildschirmleser und die Antwort vom Spickzettel, wie ein
 *   Spieler → Ergebnis mit Ausgang, Punkten und Tabellenplatz (die Tabelle zählt den Kampf); dann ein Übungskampf.
 * - Werkbank und Expeditionen (ADR 0025) im Vorführstand `expedition`: Granat an der Esse fassen → Abenteuerbuch
 *   (unterwegs, das Fernrohr von der Werkbank fehlt) → Planung gesperrt → Box leer und Steckbrief „unterwegs“ → eine Woche:
 *   Brief von unterwegs, am Anschlagbrett nicht nennbar → Rückkehr als Halt mit Brief, Buch „gelungen“ → Fernrohr
 *   fertigen → Himmelsgletscher planen und aufbrechen → Wochen weiter bis zur Rückkehr → Buch.
 * - Atelier (ADR 0010) mit nachgestelltem Bildserver: Lupe auf der Ansicht → Auftrag → Fenster zu und Seite neu geladen,
 *   während sie malt → Brief der Malerin → „Ins Atelier“ → Lupe auf einem Entwurf → nach erneutem Laden noch da → übernehmen.
 * - Horn-Abenteuer (ADR 0032) im Vorführstand `horn`: Gerücht im Abenteuerbuch → Gerücht nachgehen auf den Wolkenkamm
 *   (Wolkenwand → Windscharte am selben Tag, 1. Probe allein misslingt, 2. am nächsten Tag gelingt → Kessel → Prüfung →
 *   Geschenk am dritten Tag mit geöffneten Wesenswahlen) → Beiname im Steckbrief, Fundstück in Buch und Vitrine, Wandkarte.
 *
 * Jeder Test endet ohne Fehler in der Browser-Konsole (`fixtures.ts`). Der Ablauf hängt am Seed, nicht an der Uhr:
 * Das eigene Spiel beginnt mit `?seed=<SEED>`; gewartet wird auf Zustände (`data-raum`, `data-fenster`, `data-woche`,
 * `data-beschaeftigt`, `data-bereit`, `data-bild`, `data-fenstertitel`). Die Verzögerung des Erklärzettels beim Zeigen
 * prüft der Einstieg mit angehaltener Uhr (Playwright `clock`), nicht gegen die Uhr des Rechners.
 * Fotos zum Ansehen nur mit `AUFNAHMEN=1` (screenshots/durchspiel/).
 *
 * Rauchtest: Die Tests mit dem Tag `@rauch` (neues Spiel, Festtag mit Minispiel bis zum Ergebnis, alter Spielstand
 * weitergespielt) fährt die CI (`--grep @rauch`, Job `browser` in `.github/workflows/ci.yml`). Die Abschlussprüfung
 * fährt alle Tests.
 */
import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import {
  gespeichertePortraets, gespeicherterStand, loeschePortraets, offenesGestuet, standSchluessel, stelleAltenEinzelstandHer, warteAufGestuet,
  wechsleGestuet,
} from './ablage.ts';
import { expect, test } from './fixtures.ts';
import { NOTBREMSE_MS, RAUM_DER_ADRESSE, Spieler } from './spieler.ts';

const SEED = Number(process.env['SEED'] ?? 2611);

/** Prüfung, die den Ablauf nicht anhält (wie bisher: alle Fehlschläge eines Laufs auf einmal sehen). */
function pruefe(bedingung: unknown, text: string): void {
  expect.soft(!!bedingung, text).toBe(true);
}

async function neuerSpieler(page: Page): Promise<Spieler> {
  const s = new Spieler(page);
  await s.einrichten();
  return s;
}

const ergebnisTitel = (t: string | null): boolean => !!t && (t.startsWith('Siegerurkunde') || t.startsWith('Urkunde') || t.startsWith('Ergebnisse'));
/** Ein Bindungsmoment (der selbst geführte Start stärkt die Bindung) kann über dem Ergebnis liegen. */
const moment = (t: string | null): boolean => !!t && / und du: (Verbunden|Seelenband)$/.test(t);

/**
 * Wartet auf die Ergebnisse (oder einen Bindungsmoment darüber). Wartet danach noch ein Start, geht es mit „Zum nächsten Start“
 * weiter, an einem Zuschaufenster dazwischen mit „Zum Ergebnis“ vorbei.
 */
async function bisErgebnis(s: Spieler, ms = NOTBREMSE_MS): Promise<string | null> {
  await expect.poll(async () => (await s.zaehle('[data-naechster-start]')) > 0 || /^(zuschauen|ergebnis|bindungsmoment)/.test((await s.zustand()).fenster ?? ''), { timeout: ms }).toBe(true);
  if ((await s.zaehle('[data-naechster-start]')) > 0) await s.klickeSelektor('[data-naechster-start]');
  await expect.poll(async () => (await s.zustand()).fenster, { timeout: ms }).toMatch(/^(zuschauen|ergebnis|bindungsmoment)/);
  if ((await s.zustand()).fenster === 'zuschauen') await s.klickeSelektor('[data-fensterschicht] [data-zum-ergebnis]');
  return s.warteAufFenster((t) => ergebnisTitel(t) || moment(t), ms);
}

/** Zähler des Spieljahrs für die Abnahme am Ende. */
type Zaehler = Record<'festtage' | 'selbst' | 'personal' | 'minispiel' | 'namen' | 'ausflug' | 'technik' | 'plan' | 'momente' | 'halte' | 'rueckfragen', number>;

class Jahr {
  readonly z: Zaehler = { festtage: 0, selbst: 0, personal: 0, minispiel: 0, namen: 0, ausflug: 0, technik: 0, plan: 0, momente: 0, halte: 0, rueckfragen: 0 };
  readonly s: Spieler;
  /** Woche des zuletzt ausgetragenen Festtags. */
  private festtagWoche = -1;
  constructor(s: Spieler) {
    this.s = s;
  }

  /**
   * Neues Spiel mit festem Seed: Einstieg, Plan des Frühlings (vorher nach Wunsch ansehen), Vorhaben wählen. Danach ist kein
   * Fenster mehr offen.
   */
  async neuesSpiel(planAnpassen?: () => Promise<void>): Promise<void> {
    const s = this.s;
    await s.gehe(`/?seed=${SEED}#/hof`);
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'Einstieg erscheint beim ersten Spiel');
    pruefe(await s.klickeKnopf('Plan festlegen'), 'Einstieg schließen');
    pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'danach der Plan des Frühlings');
    await planAnpassen?.();
    pruefe(await this.nimmVor(), 'Vorhaben für den Frühling');
    this.z.plan++;
    pruefe((await s.warteAufFenster((t) => t === null)) === null, 'kein Fenster mehr offen');
  }

  /** In einen Raum über die Leiste (Tasten 1–7). */
  async raum(taste: string, ziel: string): Promise<boolean> {
    const s = this.s;
    await s.taste('Escape');
    await s.taste(taste);
    await s.warteAuf(`location.hash.startsWith(${JSON.stringify(ziel)})`);
    await s.raumBereit();
    return (await s.hash()).startsWith(ziel);
  }

  /** In die Box des ersten Drachen im Stall. */
  async inDieBox(): Promise<boolean> {
    const s = this.s;
    if (!(await this.raum('2', '#/stall'))) return false;
    await s.hotspot('Box von');
    await s.warteAuf(`location.hash.startsWith('#/box/')`);
    return (await s.hash()).startsWith('#/box/');
  }

  /** In die Box des ersten Drachen im Stall und dort einen Gegenstand anklicken (etwa den Sattel); `fenster`: Anfang des Titels, den er öffnet. */
  async gegenstandInDerBox(gegenstand: string, text: string, fenster: string): Promise<boolean> {
    const s = this.s;
    if (!(await this.inDieBox())) return false;
    const p = await s.treffer(gegenstand, text);
    if (!p) return false;
    await s.klickeBuehne(p[0], p[1]);
    return (await s.warteAufFenster((t) => !!t?.startsWith(fenster)))?.startsWith(fenster) ?? false;
  }

  /**
   * Im offenen Plan der Jahreszeit „Kennenlernen“ mit dem ersten möglichen Drachen vornehmen; `false`, wenn der Plan es
   * gerade nicht anbietet. Ist es wählbar, muss jeder weitere Schritt gelingen.
   */
  async nimmVor(): Promise<boolean> {
    if (!(await this.s.klickeSelektorFallsDa('[data-fensterschicht] [data-vorhaben="kennenlernen"]'))) return false;
    await this.s.klickeSelektor('[data-fensterschicht] [data-vorhaben-drache]');
    return this.s.klickeKnopf('Vornehmen');
  }

  async ausflug(): Promise<void> {
    const s = this.s;
    if (!(await this.inDieBox())) return pruefe(false, 'Box des ersten Drachen');
    const ball = await s.treffer('ball', 'Ball');
    pruefe(ball, 'Ball in der Box');
    await s.klickeBuehne(ball![0], ball![1]);
    pruefe((await s.warteAufMeldung('Ball')).includes('Ball') && (await s.fensterTitel()) === null, 'der Ball ist eine kleine Geste ohne Fenster');
    await s.hotspot('– Zuwendung');
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Zuwendung')))?.startsWith('Zuwendung'), 'der Drache in der Box öffnet die Zuwendung');
    await s.foto('34-zuwendung-box');
    pruefe(await s.klickeKnopf('Ziel wählen'), 'Ausflug: Reisekarte öffnen');
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Ausflug mit')))?.startsWith('Ausflug mit'), `Reisekarte: „${await s.fensterTitel()}“`);
    await s.foto('35-ausflug-reisekarte');
    pruefe(await s.klickeKnopf('Aufbrechen'), 'Ausflug: aufbrechen');
    await s.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-ausflug-wahl] button').length === 2`);
    pruefe((await s.zaehle('[data-fensterschicht] [data-ausflug-wahl] button')) === 2, 'Szene mit zwei Wahlmöglichkeiten');
    await s.foto('36-ausflug-szene');
    // Weiter ist gesperrt, solange die Wahl aussteht – die Statuszeile sagt warum
    pruefe((await s.auswerten(`document.querySelector('[data-weiter="bis-halt"]').getAttribute('aria-disabled')`)) === 'true', '„Weiter“ ist während der Szene gesperrt');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button'), 'Ausflug: Wahl A');
    const titel = await s.warteAufFenster((t) => !!t && !t.startsWith('Ausflug'));
    pruefe(!!titel && !titel.startsWith('Ausflug'), `Ergebnis des Ausflugs: „${titel}“`);
    pruefe((await s.zaehle('[data-fensterschicht] [data-wirkungen] li')) > 0, 'Ergebnis nennt Wirkungen');
    await s.foto('37-ausflug-ergebnis');
    this.z.ausflug++;
    await s.schliesseAlles();
  }

  async technik(): Promise<void> {
    const s = this.s;
    if (!(await this.gegenstandInDerBox('sattel', 'Kampftechnik', 'Technik üben'))) return pruefe(false, 'Sattel öffnet die Techniken');
    await s.foto('38-technik-ueben');
    pruefe(await s.klickeKnopf('Üben (1 Tag)'), 'Technik: einen Tag üben');
    pruefe(await s.warteAufText('1 von 3'), 'Fortschritt 1 von 3');
    this.z.technik++;
    await s.schliesseAlles();
  }

  /** Assistenzmodus über das Menü einschalten. */
  async assistenzAn(): Promise<void> {
    const s = this.s;
    const schalter = '[data-fensterschicht] [data-einstellung="assistenzmodus"]';
    await s.taste('Escape');
    await s.taste('m');
    await s.klickeKnopf('Einstellungen');
    await s.warteAuf(`!!document.querySelector('${schalter} input')`);
    if (!(await s.auswerten(`document.querySelector('${schalter} input')?.checked`))) {
      const p = await s.auswerten<[number, number]>(`(() => { const r = document.querySelector('${schalter}').getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`);
      await s.klick(p[0], p[1]);
    }
    pruefe(await s.warteAuf(`document.querySelector('${schalter} input')?.checked === true`), 'Assistenzmodus über das Menü an');
    await s.taste('Escape');
  }

  /**
   * Festtag am Anschlagbrett: einen selbst führen, einen vom Personal, austragen, Ergebnisse. Liefert `false`, wenn der
   * Festtag schon ausgetragen ist und in der Schau niemand mehr starten kann. Der Halt bleibt dann offen, solange ein
   * Drache noch in der Kampfliga starten dürfte (eigenes Kontingent); dieser Ablauf lässt sie aus.
   */
  async festtag(mitMinispiel: boolean): Promise<boolean> {
    const s = this.s;
    pruefe((await s.fensterTitel()) === 'Anschlagbrett', 'Halt „Festtag“ führt zum Anschlagbrett');
    pruefe((await s.hash()).startsWith('#/stadt'), '… in der Stadt');
    await s.foto('31-anschlagbrett-festtag');
    await s.klickeSelektor('[data-fensterschicht] [data-disziplin-reiter="schau"]');
    const vorher = await s.zaehle('[data-fensterschicht] [data-nennung]');
    let neu = 0;
    if (await s.klickeKnopfFallsDa('Selbst führen', '[data-fensterschicht] [data-plakat] button')) {
      this.z.selbst++;
      neu++;
    }
    if (await s.klickeKnopfFallsDa('führt', '[data-fensterschicht] [data-plakat] button')) {
      this.z.personal++;
      neu++;
    }
    const nachher = await s.zaehle('[data-fensterschicht] [data-nennung]');
    const { woche } = await s.zustand();
    if (neu === 0 && this.festtagWoche === woche) return false;
    pruefe(neu > 0 && nachher === vorher + neu, `${neu} ${neu === 1 ? 'Drache' : 'Drachen'} genannt (zusammen ${nachher})`);
    pruefe((await s.fensterText()).includes('selbst geführt') && (await s.fensterText()).includes('führt'), 'ein Start selbst geführt, einer vom Personal');
    await s.foto('32-anschlagbrett-genannt');
    if (mitMinispiel) await s.setzeHash('#/stadt?test=gut');
    // Wartet ein eigener Start, beginnt „Antreten“ den Festtag; sonst trägt das Personal alle aus
    const los = (await s.zaehle('[data-nennungen] [data-zum-ergebnis]')) > 0 ? 'Zum Ergebnis' : 'Antreten';
    pruefe(await s.klickeKnopf(los), los);
    // Das Minispiel läuft in Echtzeit (Spielzeit aus der Uhr); die Zeitgrenze ist nur eine Notbremse
    let titel = await bisErgebnis(s, mitMinispiel ? 180000 : NOTBREMSE_MS);
    if (mitMinispiel) this.z.minispiel++;
    if (moment(titel)) {
      await this.bindungsmoment();
      titel = await bisErgebnis(s);
    }
    pruefe(ergebnisTitel(titel), `Ergebnisfenster für alle Starts: „${titel}“`);
    if (!ergebnisTitel(titel)) console.log(`     (Zustand ${JSON.stringify(await s.zustand())}, Meldungen: ${(await s.meldungsText()).slice(-300)})`);
    const jetzt = await s.fensterTitel();
    if (jetzt && !ergebnisTitel(jetzt)) await this.bindungsmoment();
    const starts = await s.zaehle('[data-fensterschicht] [data-startergebnis]');
    pruefe(starts >= 2, `Ergebnis zeigt ${starts} Starts`);
    pruefe((await s.fensterText()).includes('selbst geführt') && (await s.fensterText()).includes('vom Personal geführt'), 'Ergebnis: selbst geführt und vom Personal');
    await s.foto(mitMinispiel ? '33-ergebnis-festtag' : '33b-ergebnis-festtag');
    // Nach einem Sieg folgt auf das Ergebnis die Preisverleihung mit dem Pokal (Spieltest 2, Nr. 24)
    if ((await s.fensterTitel())?.startsWith('Siegerurkunde')) {
      pruefe(await s.klickeKnopf('Schließen'), 'Ergebnis schließen');
      pruefe((await s.warteAufFenster((t) => t === 'Preisverleihung')) === 'Preisverleihung', 'Preisverleihung nach dem Sieg');
      pruefe((await s.zaehle('[data-fensterschicht] [data-preis]')) > 0, 'Preisverleihung zeigt den Pokal');
      await s.foto('33c-preisverleihung');
    }
    this.z.festtage++;
    this.festtagWoche = woche;
    if (mitMinispiel) await s.setzeHash('#/stadt');
    await s.schliesseAlles();
    return true;
  }

  async bindungsmoment(): Promise<void> {
    const s = this.s;
    const t = await s.fensterTitel();
    pruefe(/(Reiten|Ausflugsziele|begleitet dich auf dem Hof)/.test(await s.fensterText()), `Bindungsmoment „${t}“ nennt die neue Möglichkeit`);
    await s.foto('40-bindungsmoment');
    this.z.momente++;
    await s.klickeKnopf('Schließen');
  }

  async namenGeben(name: string): Promise<void> {
    const s = this.s;
    pruefe((await s.warteAufFenster((t) => t === 'Namen geben')) === 'Namen geben', 'Namensfenster offen');
    await s.page.keyboard.insertText(name);
    await s.ruhe();
    pruefe(await s.klickeKnopf('Namen geben'), `Namen „${name}“ bestätigen`);
    this.z.namen++;
  }

  /** Ein Halt: alle Fenster abarbeiten, offene Anlässe behandeln. */
  async behandleHalt(nr: number): Promise<void> {
    const s = this.s;
    await s.warteAufFenster((t) => t !== null);
    for (let runde = 0; runde < 12; runde++) {
      const titel = await s.fensterTitel();
      if (titel === null) return;
      if (titel === 'Plan der Jahreszeit') {
        await s.foto('30-plan-der-jahreszeit');
        if (await this.nimmVor()) this.z.plan++;
        else await s.taste('Escape');
        continue;
      }
      if (titel === 'Halt' || titel === 'Die Zeit läuft') {
        this.z.halte++;
        if (nr === 1) await s.foto('41-halt-bericht');
        const anlaesse = await s.auswerten<string[]>(`[...document.querySelectorAll('[data-fensterschicht] [data-anlass="offen"]')].map((li) => li.textContent.trim())`);
        if (anlaesse.length === 0) {
          await s.taste('Escape');
          continue;
        }
        console.log(`     Halt: ${anlaesse[0]!.slice(0, 110)}`);
        await s.klickeSelektor('[data-fensterschicht] [data-anlass="offen"] button');
        // der Anlass führt in einen Raum und bzw. oder öffnet ein Fenster
        await s.warteAuf(`document.querySelector('[data-raum]')?.dataset.raum === location.hash.replace(/^#\\/?/, '').split(/[/?]/)[0]`);
        const ziel = await s.warteAufFenster((t) => t !== 'Halt' && t !== 'Die Zeit läuft');
        if (ziel === 'Anschlagbrett') {
          if (!(await this.festtag(this.z.festtage === 0))) {
            // weglegen; „Weiter“ fragt nach und bekommt „Trotzdem weiter“
            await s.schliesseAlles();
            return;
          }
          if (this.z.festtage === 1) await this.assistenzAn();
        } else if (ziel === 'Namen geben') {
          await this.namenGeben(['Glimmer', 'Zunder', 'Ember', 'Flimmer', 'Asche'][this.z.namen] ?? `Funke${this.z.namen}`);
          if (this.z.namen === 1) await s.foto('durchspiel-schluepfling');
        } else if (ziel === 'Kinderstube') {
          await s.foto('42-kinderstube');
          await s.klickeKnopfFallsDa('Behalten');
        } else if (ziel?.startsWith('Ei von') || ziel?.startsWith('Gelege von')) {
          if (!(await s.klickeKnopfFallsDa('Selbst ausbrüten'))) await s.klickeKnopfFallsDa('An einen Halter');
        } else if (ziel === 'Paarungsbuch' || ziel?.startsWith('Verpaarung')) {
          await s.klickeKnopfFallsDa('Verpaaren');
        } else if (ziel === 'Plan der Jahreszeit') {
          if (await this.nimmVor()) this.z.plan++;
        } else if (ziel) {
          // Brief, Bindungsmoment, Finanzen …: ansehen und weglegen
          if (moment(ziel)) await this.bindungsmoment();
        }
        await s.schliesseAlles();
        // zurück zum Halt, falls noch etwas offen ist
        if ((await s.auswerten(`!!document.querySelector('[data-halt-hinweis]')`)) && runde < 10) {
          await s.klickeSelektor('[data-halt-hinweis]');
        }
        continue;
      }
      if (titel === 'Weiter?' || titel === 'Eine Woche weiter?') return;
      if (moment(titel)) {
        await this.bindungsmoment();
        continue;
      }
      await s.taste('Escape');
    }
  }

  /** „Weiter“ in der Leiste; fragt das Spiel nach, geht es trotzdem weiter. */
  async weiter(einzel = false): Promise<void> {
    const s = this.s;
    await s.schliesseAlles();
    const vorher = (await s.zustand()).woche;
    pruefe(await s.klickeSelektor(einzel ? '[data-weiter="eine-woche"]' : '[data-weiter="bis-halt"]'), einzel ? '„1 Woche“ (nur eine Woche)' : '„Weiter“');
    // entweder die Rückfrage oder die Woche läuft (Sanduhr) und danach steht das Halt-Fenster
    const gelaufen = `(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return s.beschaeftigt === 'nein' && (s.fenster === 'weiterFragen' || Number(s.woche) !== ${vorher}); })()`;
    await s.warteAuf(gelaufen);
    if ((await s.zustand()).fenster === 'weiterFragen') {
      this.z.rueckfragen++;
      await s.foto('43-rueckfrage-weiter');
      await s.klickeKnopf('Trotzdem weiter');
      await s.warteAuf(`(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return s.beschaeftigt === 'nein' && Number(s.woche) !== ${vorher}; })()`);
    }
    await s.ruhe();
  }
}

/** Offene Erklärzettel (sichtbar). */
const ZETTEL = `[...document.querySelectorAll('[data-erklaerzettel]')].filter((z) => getComputedStyle(z).visibility === 'visible').map((z) => z.textContent.trim())`;

test('Einstieg: Info-Zeichen und Handbuch', async ({ page }) => {
  const s = await neuerSpieler(page);
  // Die Uhr der Seite ist steuerbar: Die Verzögerung des Zettels beim Zeigen wird mit angehaltener Uhr geprüft
  await page.clock.install();
  await s.gehe(`/?seed=${SEED}#/hof`);
  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'Einstieg erscheint beim ersten Spiel');
  pruefe(await s.auswerten(`!!document.querySelector('[data-fensterschicht] [data-info="grundton"]')`), 'Einstieg: Lehrgen am Grundton mit Info-Zeichen');
  await s.foto('durchspiel-1-einstieg');
  await s.ruhe();

  const mitte = (sel: string): Promise<[number, number] | null> =>
    s.auswerten(`(() => { const k = document.querySelector(${JSON.stringify(sel)}); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const zettel = (): Promise<string[]> => s.auswerten(ZETTEL);
  const sp = await mitte('[data-fensterschicht] [data-info="vorhaben"]');
  expect(sp, 'Info-Zeichen „Vorhaben“ im Einstieg').not.toBeNull();
  const [sx, sy] = sp!;

  await test.step('Zeigen mit der Maus öffnet nach kurzer Verzögerung', async () => {
    // Uhr anhalten: Solange keine Zeit vergeht, darf der Zettel nicht offen sein – unabhängig vom Tempo des Rechners.
    // Angehalten wird ein Stück in der Zukunft der Seitenuhr (sie läuft bis dahin weiter); der Abstand muss nur größer
    // sein als die Zeit bis zum Aufruf, auch auf langsamen Rechnern.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 30_000);
    await page.mouse.move(sx - 2, sy);
    await page.mouse.move(sx, sy);
    pruefe((await zettel()).length === 0, 'Info: beim Zeigen nicht sofort offen');
    // die Verzögerung ist eine kurze Pause der App; eine Sekunde Spielzeit genügt sicher
    await page.clock.runFor(1000);
    await page.clock.resume();
    await s.warteAuf(`${ZETTEL}.length > 0`);
    const z = await zettel();
    pruefe(z.length === 1 && z[0]!.startsWith('Vorhaben'), `Info: Zeigen öffnet den Zettel nach kurzer Verzögerung („${(z[0] ?? '').slice(0, 40)}“)`);
    const lage = await s.auswerten<{ drin: boolean; deckt: boolean }>(`(() => { const z = document.querySelector('[data-erklaerzettel]').getBoundingClientRect(); const i = document.querySelector('[data-fensterschicht] [data-info="vorhaben"]').getBoundingClientRect(); const bu = document.querySelector('[data-buehnenflaeche]').getBoundingClientRect();
      const drin = z.left >= bu.left && z.right <= bu.right && z.top >= bu.top && z.bottom <= bu.bottom; const deckt = !(z.right < i.left || z.left > i.right || z.bottom < i.top || z.top > i.bottom); return { drin, deckt }; })()`);
    pruefe(lage.drin && !lage.deckt, `Info: Zettel bleibt in der Bühne und verdeckt das Zeichen nicht (${JSON.stringify(lage)})`);
    await page.mouse.move(sx - 200, sy + 200);
    await s.warteAuf(`${ZETTEL}.length === 0`);
    pruefe((await zettel()).length === 0, 'Info: Weggehen mit der Maus schließt den Zettel');
  });

  await test.step('Klick, immer nur ein Zettel, Escape und Klick daneben', async () => {
    await s.klick(sx, sy);
    const halt = (await mitte('[data-fensterschicht] [data-info="halt"]'))!;
    await s.klick(halt[0], halt[1]);
    await s.warteAuf(`${ZETTEL}.some((t) => t.startsWith('Halt'))`);
    const zwei = await zettel();
    pruefe(zwei.length === 1 && zwei[0]!.startsWith('Halt'), `Info: immer nur ein Zettel offen (${zwei.length})`);
    await s.taste('Escape');
    await s.warteAuf(`${ZETTEL}.length === 0`);
    pruefe((await zettel()).length === 0 && (await s.fensterTitel())?.startsWith('Willkommen'), 'Info: Escape schließt den Zettel, das Fenster bleibt');
    await s.klick(halt[0], halt[1]);
    await s.klick(halt[0] - 300, halt[1] - 150);
    await s.warteAuf(`${ZETTEL}.length === 0`);
    pruefe((await zettel()).length === 0 && (await s.fensterTitel())?.startsWith('Willkommen'), 'Info: Klick daneben schließt den Zettel');
  });

  await test.step('Tastatur', async () => {
    await page.locator('[data-fensterschicht] [data-info="weiter"]').focus();
    await s.taste('Enter');
    await s.warteAuf(`${ZETTEL}.length > 0`);
    const tz = await zettel();
    pruefe(tz.length === 1 && tz[0]!.startsWith('Weiter') && (await s.auswerten(`document.activeElement?.getAttribute('aria-expanded')`)) === 'true', 'Info: Eingabetaste öffnet den Zettel');
    pruefe((await s.auswerten<string>(`document.activeElement?.getAttribute('aria-label') ?? ''`)).startsWith('Erklärung:'), 'Info: Zeichen ist für Bildschirmleser benannt');
    await s.taste('Escape');
    await s.warteAuf(`${ZETTEL}.length === 0`);
    pruefe((await zettel()).length === 0 && (await s.auswerten(`document.activeElement?.dataset.info ?? ''`)) === 'weiter', 'Info: Escape schließt, der Fokus bleibt am Zeichen');
  });

  await test.step('Handbuch über den Zettel', async () => {
    await s.klick(sx, sy);
    pruefe(await s.klickeSelektor('[data-erklaerzettel] [data-zum-handbuch]'), 'Info: Verweis „Im Handbuch“');
    pruefe((await s.warteAufFenster((t) => t === 'Handbuch')) === 'Handbuch', 'Handbuch aufgeschlagen');
    pruefe((await s.auswerten(`document.querySelector('[data-fensterschicht] [data-eintrag][data-markiert] dt')?.textContent ?? ''`)) === 'Vorhaben', 'Handbuch: Eintrag „Vorhaben“ markiert');
    await s.foto('durchspiel-2-handbuch');
    await s.taste('Escape');
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'Esc schließt das Handbuch, der Einstieg bleibt');
  });
});

/** Alle Wege, ein Fenster zu schließen; sie tun dasselbe (`oberflaeche.schliesseOberstes`). */
const SCHLIESSWEGE: readonly { name: string; schliesse: (s: Spieler) => Promise<void> }[] = [
  { name: 'Schließkreuz', schliesse: (s) => s.klickeKreuz() },
  { name: 'Esc', schliesse: (s) => s.taste('Escape') },
  { name: 'Klick daneben', schliesse: (s) => s.klickeDaneben() },
  { name: 'Zurück im Browser', schliesse: async (s) => { await s.page.goBack(); await s.ruhe(); } },
];

for (const { name: weg, schliesse } of SCHLIESSWEGE) {
  test(`Erster Start: Gründung und Einstieg schließen mit „${weg}“`, async ({ page }) => {
    const s = await neuerSpieler(page);
    // ohne `?seed=`: Das Spiel bietet die Gründung an
    await s.gehe('/#/hof');
    pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Gründung erscheint beim ersten Start');
    pruefe((await page.locator('[data-gruenden-zurueck]').textContent()) === 'Klassisch beginnen', 'der Knopf sagt, was geschieht');
    await page.locator('[data-feld="name"]').fill('Nebelhof');
    // im Eingabefeld gehört Esc dem Feld; aus einem mittleren Schritt schließt es wie das Kreuz
    await page.locator('[data-gruenden-weiter] button').click();
    pruefe(await s.warteAuf(`document.querySelector('[data-gruenden]')?.dataset.gruenden === 'start'`), 'Schritt Startweg');

    await s.klickeDaneben();
    pruefe((await s.auswerten(`document.querySelector('[data-gruenden]')?.dataset.gruenden`)) === 'start', 'ein Klick daneben schließt die Gründung nicht');
    if (weg === 'Klick daneben') {
      await page.locator('[data-gruenden-zurueck]').click();
      pruefe((await page.locator('[data-feld="name"]').inputValue()) === 'Nebelhof', 'der Name steht noch da');
      await page.locator('[data-gruenden-zurueck]').click();
    } else {
      await schliesse(s);
      pruefe((await s.fensterText()).includes('Dein Gestüt beginnt dann klassisch.'), 'die Rückfrage nennt die Folge');
      await s.taste('Escape');
      pruefe((await s.zaehle('[data-entwurf-frage]')) === 0 && (await s.zaehle('[data-gruenden]')) === 1, 'Esc in der Rückfrage: weiter bearbeiten');
      await schliesse(s);
      await page.getByRole('button', { name: 'Verwerfen' }).click();
    }
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'danach die Begrüßung');

    await schliesse(s);
    pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'danach der Plan der Jahreszeit');
    await schliesse(s);
    pruefe((await s.warteAufFenster((t) => t === null)) === null, 'kein Fenster mehr offen');

    // Neben einem vorhandenen Gestüt bricht die Gründung nur ab
    await s.taste('m');
    await page.getByRole('tab', { name: 'Spielstand' }).click();
    await page.locator('[data-neues-spiel] button').click();
    pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Gründung aus dem Menü');
    pruefe((await page.locator('[data-gruenden-zurueck]').textContent()) === 'Abbrechen', 'dort heißt der Knopf „Abbrechen“');
    await page.locator('[data-gruenden-zurueck]').click();
    pruefe((await s.warteAufFenster((t) => t === 'Menü')) === 'Menü', 'zurück im Menü, ohne Begrüßung');

    await page.reload();
    await s.raumBereit();
    pruefe((await s.fensterTitel()) === null, 'die Begrüßung gilt als gesehen');
  });
}

test('Erster Start: Raumwechsel und Fenstertasten überspringen Gründung und Begrüßung nicht', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/#/hof');
  pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Gründung erscheint beim ersten Start');
  const stall = page.getByRole('navigation', { name: 'Schnellnavigation' }).getByRole('button', { name: /Taste 2$/ });

  // Der klassische Stand darunter darf beim Neuladen nicht als eigenes Gestüt gelten (gespeichert wird nach 300 ms)
  await page.waitForTimeout(600);
  await page.reload();
  await s.raumBereit();
  pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Neuladen bietet die Gründung wieder an');

  await s.taste('2');
  pruefe((await s.zustand()).fenster === 'gruenden' && (await s.hash()) === '#/hof', 'Taste 2 lässt die Gründung stehen');
  pruefe((await s.status()) === '„Stall“ geht gerade nicht: Gründung noch offen.', `die Statuszeile sagt warum („${await s.status()}“)`);
  await s.taste('p');
  pruefe((await s.zustand()).fenster === 'gruenden' && (await s.status()).startsWith('„Post“'), 'Taste P öffnet nichts darüber');
  await expect(stall).toHaveAttribute('aria-disabled', 'true');

  await page.locator('[data-feld="name"]').fill('Nebelhof');
  await page.locator('[data-gruenden-weiter] button').click();
  await page.locator('[data-gruenden="start"]').waitFor();
  await s.taste('b');
  pruefe((await s.warteAufFenster((t) => t === 'Handbuch')) === 'Handbuch', 'Nachschlagen geht über der Gründung');
  await s.taste('Escape');
  await page.locator('[data-gruenden="start"]').waitFor();
  await page.locator('[data-gruenden-zurueck]').click();
  await expect(page.locator('[data-feld="name"]')).toHaveValue('Nebelhof');
  await page.locator('[data-gruenden-zurueck]').click();

  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'danach die Begrüßung');
  // gesperrte Knöpfe bleiben klickbar und nennen den Grund; Playwright hielte `aria-disabled` für nicht bedienbar
  await stall.click({ force: true });
  pruefe((await s.zustand()).fenster === 'einstieg' && (await s.status()).includes('Begrüßung noch offen.'), 'die Leiste überspringt die Begrüßung nicht');
  await s.taste('Escape');
  pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'der Plan der Jahreszeit folgt');
  await stall.click();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
});

test('Futterplan: ein Entwurf geht nicht stillschweigend verloren', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=erwachsen&fenster=plaene#/stall');
  pruefe((await s.warteAufFenster((t) => t === 'Futterpläne')) === 'Futterpläne', 'Futterpläne offen');
  const neuerPlan = page.getByRole('button', { name: 'Neuer Plan' });
  const name = page.getByLabel('Name', { exact: true });
  const frage = page.getByRole('alertdialog', { name: 'Entwurf verwerfen?' });

  await neuerPlan.click();
  await s.klickeDaneben();
  pruefe((await s.fensterTitel()) === null, 'ein unberührter Plan schließt ohne Frage');

  await page.reload();
  await neuerPlan.click();
  await name.fill('Winterkost');
  await s.klickeDaneben();
  await expect(name).toHaveValue('Winterkost');
  await expect(frage).toHaveCount(0);

  await s.klickeKreuz();
  await expect(frage.getByRole('button', { name: 'Weiter bearbeiten' })).toBeFocused();
  await s.taste('Escape');
  await expect(frage).toHaveCount(0);
  await expect(name).toHaveValue('Winterkost');

  // Taste und Zuweisung lassen den Entwurf stehen (der Fokus liegt auf dem Schließkreuz, nicht im Feld)
  await s.taste('1');
  pruefe((await s.status()) === '„Übersicht“ geht gerade nicht: Entwurf noch offen.', `die Statuszeile sagt warum („${await s.status()}“)`);
  await page.getByRole('tab', { name: 'Zuweisung' }).click();
  await page.getByRole('tab', { name: 'Pläne', exact: true }).click();
  await expect(name).toHaveValue('Winterkost');

  await page.getByRole('button', { name: 'Fertig' }).click();
  await frage.getByRole('button', { name: 'Verwerfen' }).click();
  pruefe((await s.warteAufFenster((t) => t === null)) === null, 'verworfen: Fenster zu');
});

test('Zurück im Browser schließt zuerst das oberste Fenster', { tag: '@rauch' }, async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=erwachsen#/hof');
  await s.taste('2');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });

  // Zwei Fenster: erst das obere, dann das untere, dann der Raum
  await s.taste('z');
  await s.taste('b');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: 'handbuch' });
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: 'zuchtbuch' });
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });

  // Mit × geschlossen: kein toter Eintrag, ein Zurück wechselt den Raum; Vor öffnet nichts wieder
  await s.taste('z');
  await s.klickeKreuz();
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'hof', fenster: '' });
  await page.goForward();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });

  // Neuladen mit offenem Fenster
  await s.taste('z');
  await expect.poll(() => s.zustand()).toMatchObject({ fenster: 'zuchtbuch' });
  await page.reload();
  await s.raumBereit();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'hof', fenster: '' });
  pruefe((await s.hash()) === '#/hof', 'die Adresse zeigt nur den Raum');
});

test('Zurück im Browser fragt bei einem Entwurf nach', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=erwachsen&fenster=plaene#/stall');
  await page.getByRole('button', { name: 'Neuer Plan' }).click();
  const name = page.getByLabel('Name', { exact: true });
  const frage = page.getByRole('alertdialog', { name: 'Entwurf verwerfen?' });
  await name.fill('Winterkost');
  await page.goBack();
  await expect(frage).toBeVisible();
  await page.goBack();
  await expect(frage).toHaveCount(0);
  await expect(name).toHaveValue('Winterkost');
  await page.goBack();
  await frage.getByRole('button', { name: 'Verwerfen' }).click();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
});

test('Kleine Wege: Codex im Regal, „Noch nicht“, übbare Techniken vorn, leere Kinderstube, ein Knopf je Start', async ({ page }) => {
  const s = await neuerSpieler(page);
  const knopf = (name: string) => page.locator('[data-fensterschicht]').getByRole('button', { name, exact: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const stufe of [1, 2, 3]) {
    await s.gehe(`/?demo=ausgebaut&stufen=labor:${stufe}#/labor?blick=1`);
    await s.raumBereit();
    // mit der Maus auf das gemalte Regal, nicht über den Knopf für die Tastatur; das Panorama gleitet erst an seinen Platz
    await expect.poll(async () => {
      const regal = (await page.getByRole('button', { name: /– Codex$/ }).boundingBox())!;
      await s.maus(regal.x + regal.width / 2, regal.y + regal.height / 3);
      return s.status();
    }).toContain('Codex');
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => s.zustand()).toMatchObject({ raum: 'labor', fenster: 'codex' });
  }
  await s.gehe('/?demo=start#/hof?fenster=weiterFragen');
  const { woche } = await s.zustand();
  await knopf('Noch nicht').click();
  await expect.poll(() => s.zustand()).toMatchObject({ fenster: '', woche });
  await s.gehe('/?demo=ausgebaut#/box/D3?fenster=technik:D3');
  await expect(page.getByRole('button', { name: 'Üben (1 Tag)' }).first()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-technik]').first()).toHaveAttribute('data-lernart', 'uebung');
  await s.gehe('/?demo=start#/bruthaus?fenster=kinderstube');
  await knopf('Paarungsbuch').click();
  await expect.poll(() => s.zustand()).toMatchObject({ fenster: 'paarung' });
  // Mit offenem eigenen Start nur „Antreten“; übernimmt ihn das Personal, kommen „Dem Personal zuschauen“ und „Zum Ergebnis“
  await s.gehe('/?demo=ausgebaut#/stadt?fenster=anschlagbrett');
  await expect(knopf('Antreten')).toHaveCount(1);
  await expect(knopf('Zum Ergebnis')).toHaveCount(0);
  await knopf('Personal führt').click();
  await expect(knopf('Antreten')).toHaveCount(0);
  await expect(knopf('Dem Personal zuschauen')).toBeVisible();
  await expect(knopf('Zum Ergebnis')).toBeVisible();
});

test('Zurück im Browser: Das laufende Minispiel bleibt unberührt', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=zielschiessen&fenster=anschlagbrett#/stadt');
  await page.getByRole('button', { name: 'Antreten' }).click();
  await page.getByRole('button', { name: 'Schießen beginnen' }).click();
  const spiel = page.locator('[data-minispiel="zielschiessen"]');
  await expect(spiel).toBeVisible();
  const eintraege = await s.auswerten<number>('history.length');
  /** Zurück ist abgeschlossen, wenn die Historie wieder auf dem Eintrag des Fensters steht. */
  const vorn = await s.auswerten<number>('history.state.platz');
  for (let i = 0; i < 2; i++) {
    await page.goBack();
    await expect.poll(() => s.auswerten('history.state.platz')).toBe(vorn);
  }
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stadt', fenster: 'minispiel' });
  // Der Lauf geht weiter; ist er angehalten, bleibt er es (der Knopf sagt es)
  await spiel.getByRole('button', { name: 'Pause' }).click();
  const angehalten = spiel.getByRole('button', { name: 'Weiter', pressed: true });
  await expect(angehalten).toBeVisible();
  await page.goBack();
  await expect.poll(() => s.auswerten('history.state.platz')).toBe(vorn);
  await expect(angehalten).toBeVisible();
  pruefe((await s.auswerten<number>('history.length')) === eintraege, 'die Historie ist nicht gewachsen');
});

/**
 * Rückfrage vor „Weiter“, gezielt herbeigeführt: Im Spieljahr kam sie nur zufällig vor (je nach Tempo des Rechners
 * erreichte der alte Ablauf „Weiter“ mal vor, mal nach dem Bestätigen eines Plans).
 */
test('Rückfrage vor „Weiter“ bei offenem Plan', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  pruefe(await s.klickeKnopf('Plan festlegen'), 'Einstieg schließen');
  pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'Plan des Frühlings offen');
  // nichts vornehmen, sondern den Plan weglegen
  await s.schliesseAlles();
  await s.raumBereit();
  const vorher = (await s.zustand()).woche;
  pruefe(await s.klickeSelektor('[data-weiter="bis-halt"]'), '„Weiter“');
  pruefe(await s.warteAuf(`document.querySelector('[data-raum]')?.dataset.fenster === 'weiterFragen'`), 'Rückfrage erscheint');
  pruefe((await s.fensterTitel()) === 'Weiter?', `Rückfrage „${await s.fensterTitel()}“`);
  pruefe(await s.warteAufText('noch nichts vorgenommen'), 'Rückfrage nennt das offene Vorhaben');
  await s.foto('43-rueckfrage-weiter');
  pruefe(await s.klickeKnopf('Trotzdem weiter'), 'ohne Vorhaben weiter');
  pruefe(await s.warteAuf(`(() => { const d = document.querySelector('[data-raum]')?.dataset ?? {}; return d.beschaeftigt === 'nein' && Number(d.woche) !== ${vorher}; })()`), 'die Zeit läuft danach');
});

/** Rauchtest: ein neues Spiel beginnt und läuft (das ganze Jahr prüft „Erstes Spieljahr“). */
test('Neues Spiel, kurz', { tag: '@rauch' }, async ({ page }) => {
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  await j.neuesSpiel();
  pruefe(await s.warteAuf(`document.documentElement.dataset.vorladen === 'fertig'`, 60000), 'Vorladen ganz durch (auch Stufe 2)');
  const beginn = await s.datum();
  const woche = await s.wocheImJahr();
  await j.weiter();
  await j.weiter();
  pruefe((await s.jahr()) === 1 && (await s.wocheImJahr()) >= woche + 2, `zweimal „Weiter“: ${beginn} → ${await s.datum()}`);
});

/**
 * Antwortet IndexedDB beim ersten Start nicht rechtzeitig (langsamer Rechner), weicht das neue Spiel auf einen anderen
 * Platz aus und lädt dafür neu (`lib/offener-platz.ts`). Die Angaben der Adresse gelten danach weiter: Mit `?seed=` kommt
 * der Einstieg, nicht „Gestüt gründen“.
 */
test('Neues Spiel, wenn die Ablage der Gestüte nicht antwortet', async ({ page }) => {
  await page.addInitScript(() => {
    const oeffne = indexedDB.open.bind(indexedDB);
    // eine Anfrage, die nie antwortet
    indexedDB.open = (name, version) => (name === 'drachen-gestuete-v1' ? (new EventTarget() as IDBOpenDBRequest) : oeffne(name, version));
  });
  let geladen = 0;
  page.on('domcontentloaded', () => geladen++);
  const s = await neuerSpieler(page);
  await new Jahr(s).neuesSpiel();
  pruefe(geladen === 2, `einmal neu geladen (Seite ${geladen}-mal geladen)`);
  pruefe(new URL(page.url()).searchParams.get('seed') === String(SEED), `der Seed bleibt in der Adresse: ${page.url()}`);
});

/**
 * Gestüt gründen (ADR 0031) über die Werkstatt, nur mit der Tastatur: Urkunde (Name, Kürzel, Wappen aus den Rastern
 * für Feld, Figur und Symbol, Voreinstellung), Startweg, Werkstatt (ein Gen ändern, „Überrasch mich“), siegeln → Einstieg
 * → Plan → erste Woche.
 */
test('Gestüt gründen über die Werkstatt mit der Tastatur', async ({ page }) => {
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  await s.gehe(`/?seed=${SEED}&gruenden=1#/hof`);
  pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', '„Gestüt gründen“ öffnet sich');
  const fokus = `document.activeElement?.closest('[data-fensterschicht]') ? (document.activeElement.dataset.feld ?? document.activeElement.dataset.grad ?? document.activeElement.textContent.trim()) : ''`;
  // das Namensfeld ist mit Tab erreichbar
  let erreicht = false;
  for (let i = 0; i < 8 && !erreicht; i++) {
    await s.taste('Tab');
    erreicht = (await s.auswerten(fokus)) === 'name';
  }
  pruefe(erreicht, 'Tab erreicht den Namen des Gestüts');
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Wolkenfels');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  pruefe((await s.auswerten(fokus)) === 'kuerzel', 'Tab führt zum Kürzel');
  await page.keyboard.press('Control+A');
  await page.keyboard.type('wf');
  // Wappen: Reiter mit den Pfeilen, Tab ins Raster zum gewählten Feld, Pfeile wählen (Nachtrag 2026-11-17)
  const wahl = (teil: string) => s.auswerten(`document.querySelector('[data-wappen-raster="${teil}"] [aria-checked="true"]')?.dataset.wappenWahl`);
  await page.focus('[data-wappen-teil="feld"]');
  await s.taste('Tab');
  await page.keyboard.press('ArrowUp');
  pruefe((await wahl('feld')) === 'kupfer', 'Pfeil hoch wählt über Rot das Kupfer');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await s.taste('Tab');
  await page.keyboard.press('ArrowUp');
  pruefe((await wahl('figur')) === 'strohgelb', 'Reiter „Figur“: Pfeil hoch wählt über Gold das Strohgelb');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await s.taste('Tab');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  pruefe((await wahl('symbol')) === 'mond', 'Reiter „Symbol“: Pfeile rechts und runter wählen die Mondsichel');
  const urkunde = '[data-gruenden] [data-gruendungsurkunde]';
  pruefe((await s.auswerten(`document.querySelector('${urkunde} [data-wappen]')?.dataset.wappen`)) === 'kupfer-strohgelb-mond', 'die Urkunde zeigt das gewählte Wappen');
  pruefe((await s.auswerten(`document.querySelector('${urkunde} [data-gestuet-siegel]')?.dataset.gestuetSiegel`)) === 'kupfer-strohgelb-mond', 'das Siegel der Urkunde trägt Figur und Farben des Wappens');
  pruefe(String(await s.auswerten(`document.querySelector('${urkunde} [data-gestuet-siegel] image:last-of-type')?.getAttribute('href')`)).includes('mond'), 'das Siegel zeigt die gemalte Mondsichel');
  await page.focus('[data-grad="ausgewogen"]');
  await page.keyboard.press('ArrowRight');
  pruefe((await s.auswerten(`document.querySelector('[data-gruenden]')?.dataset.voreinstellung`)) === 'sandbox', 'Pfeiltaste wählt „Sandbox“');
  await page.keyboard.press('ArrowLeft');
  pruefe((await s.auswerten(`document.querySelector('[data-gruenden]')?.dataset.voreinstellung`)) === 'ausgewogen', 'Pfeiltaste wählt wieder „Normal“');
  await s.foto('gruenden-1-urkunde');
  await page.focus('[data-gruenden-weiter] button');
  await s.taste('Enter');
  pruefe(await s.warteAuf(`document.querySelector('[data-gruenden]')?.dataset.gruenden === 'start'`), 'weiter zum Startweg');
  await page.focus('[data-weg="klassisch"]');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  pruefe((await s.auswerten(`document.querySelector('[data-gruenden]')?.dataset.startweg`)) === 'werkstatt', 'Pfeiltasten wählen die Werkstatt');
  await page.focus('[data-gruenden-weiter] button');
  await s.taste('Enter');
  pruefe(await s.warteAuf(`document.querySelector('[data-gruenden]')?.dataset.gruenden === 'werkstatt'`), 'Werkstatt offen');
  pruefe(await s.warteAuf(`document.querySelectorAll('[data-gruender] [data-bild="fertig"]').length === 2`), 'Vorschau beider Drachen');
  // Großansicht eines Gründers per Lupe: Escape schließt nur sie, die Werkstatt bleibt offen (F1)
  pruefe(await s.klickeSelektor('[data-gruender="maennlich"] [data-lupe]'), 'Großansicht öffnen');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-grossansicht] [data-bild="fertig"]')`), 'Großansicht zeigt den Drachen');
  await s.taste('Escape');
  pruefe(await s.warteAuf(`!document.querySelector('[data-grossansicht]') && document.querySelector('[data-gruenden]')?.dataset.gruenden === 'werkstatt'`), 'Escape schließt nur die Großansicht');
  // ein Gen ändern: der Punktestand folgt
  await page.focus('[data-gen="HUE"] select');
  await page.keyboard.press('ArrowDown');
  pruefe(Number(await s.auswerten(`document.querySelector('[data-punkte-summe]')?.dataset.punkteSumme`)) !== 0, 'ein geändertes Gen kostet Punkte');
  await page.focus('[data-ueberrasche]');
  await s.taste('Enter');
  const rest = Number(await s.auswerten(`document.querySelector('[data-punkte-rest]')?.dataset.punkteRest`));
  pruefe(rest >= 0, `„Überrasch mich“ bleibt in den Punkten (noch ${rest})`);
  await s.foto('gruenden-2-werkstatt');
  await page.focus('[data-siegeln] button');
  // Neben dem Gestüt aus `?seed=` entsteht ein weiteres: Die Seite lädt neu (ADR 0050)
  await page.keyboard.press('Enter');
  await page.getByText('Willkommen im Gestüt Wolkenfels').first().waitFor();
  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen im Gestüt Wolkenfels'), 'gegründet: Einstieg des neuen Gestüts');
  pruefe(await s.klickeKnopf('Plan festlegen'), 'Einstieg schließen');
  pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'danach der Plan des Frühlings');
  pruefe(await j.nimmVor(), 'Vorhaben für den Frühling');
  const woche = await s.wocheImJahr();
  await j.weiter(true);
  pruefe((await s.wocheImJahr()) === woche + 1, 'die erste Woche läuft');
});

test('Erstes Spieljahr', async ({ page }, info) => {
  // Ein ganzes Spieljahr in einem Ablauf: braucht deutlich länger als die übrigen Tests
  test.setTimeout(info.timeout * 8);
  const s = await neuerSpieler(page);
  const j = new Jahr(s);

  await test.step('Einstieg und Plan des Frühlings', async () => {
    await j.neuesSpiel(async () => {
      pruefe((await s.zaehle('[data-fensterschicht] [data-vorhaben]')) === 4, 'vier Vorhaben zur Wahl');
      await s.foto('30-plan-der-jahreszeit');
    });
  });

  await test.step('Übersicht, Stall und Schiefertafel', async () => {
    // Übersicht: Hover über dem Stall → Statuszeile und Hervorhebung
    await s.raumBereit();
    await s.ueber(1029, 540);
    pruefe((await s.status()).includes('Holzstall'), `Statuszeile beim Stall: „${await s.status()}“`);
    await s.klickeBuehne(1029, 540);
    await s.warteAuf(`location.hash === '#/stall'`);
    pruefe((await s.hash()) === '#/stall', 'Klick auf den Stall betritt ihn');
    await s.raumBereit();
    pruefe((await s.zaehle('[data-buehne] [data-figur="drache"]')) === 2, 'im Stall stehen die zwei Gründer');
    const tafel = await s.treffer('tafel', 'Plan der Jahreszeit');
    pruefe(tafel !== null, `Schiefertafel nennt den Plan der Jahreszeit: „${await s.status()}“`);
    if (tafel) await s.klickeBuehne(tafel[0], tafel[1]);
    pruefe((await s.warteAufFenster((t) => t === 'Plan der Jahreszeit')) === 'Plan der Jahreszeit', 'Schiefertafel öffnet den Plan der Jahreszeit');
    await s.taste('Escape');
  });

  await test.step('Bruthaus und besondere Tage des Frühlings: Ei ansehen, Ausflug, Technik', async () => {
    const tageAmAnfang = await s.tageUebrig();
    await s.taste('3');
    await s.warteAuf(`location.hash.startsWith('#/bruthaus')`);
    await s.raumBereit();
    const ei = await s.ersteFigur('ei');
    const eiMitte = ei ? await s.treffer(ei, 'Ei von') : null;
    pruefe(eiMitte !== null, 'das erste Ei liegt im Nest');
    if (eiMitte) await s.klickeBuehne(eiMitte[0], eiMitte[1]);
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Ei von')))?.startsWith('Ei von'), 'Klick auf das Ei öffnet das Ei-Fenster');
    await s.schliesseAlles();
    await j.ausflug();
    pruefe((await s.tageUebrig()) === tageAmAnfang - 1, 'Leiste: ein besonderer Tag verbraucht');
    await j.technik();
    await j.ausflug();
    pruefe((await s.tageUebrig()) === 0, 'Leiste: alle Tage des Frühlings verbraucht');
  });

  await test.step('Standardtafel im Kontor', async () => {
    await j.raum('5', '#/kontor');
    pruefe(await s.hotspot('Standardtafel'), 'Hotspot „Standardtafel“ im Kontor');
    pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Standardtafel')))?.startsWith('Standardtafel'), `Standardtafel im Kontor: „${await s.fensterTitel()}“`);
    await s.foto('45-standardtafel');
    await s.taste('Escape');
  });

  await test.step('„Weiter“ über alle Halte bis ins zweite Jahr', async () => {
    let nr = 0;
    let einzelGetestet = false;
    for (let i = 0; i < 60 && (await s.jahr()) <= 1; i++) {
      const vorher = await s.datum();
      const einzel = !einzelGetestet && i === 3;
      await j.weiter(einzel);
      if (einzel) {
        einzelGetestet = true;
        pruefe((await s.datum()) !== vorher, `„1 Woche“: eine Woche weiter (${await s.datum()})`);
      }
      nr++;
      await j.behandleHalt(nr);
      const w = await s.wocheImJahr();
      // Sommer: Schauvorbereitung für den nächsten Festtag
      if (w >= 7 && w < 8 && j.z.ausflug < 2) await j.ausflug();
      if (w >= 13 && !s.hatFoto('46-kalender') && process.env['AUFNAHMEN'] === '1') {
        await j.raum('5', '#/kontor');
        await s.hotspot('Wandkalender');
        await s.foto('46-kalender');
        await s.schliesseAlles();
      }
    }
    pruefe((await s.jahr()) === 2, `ein ganzes Jahr gespielt (${await s.datum()})`);
  });

  await test.step('Jahreswertung', async () => {
    await j.raum('6', '#/stadt');
    await s.schliesseAlles();
    pruefe(await s.hotspot('Anschlagbrett'), 'Anschlagbrett über die Hotspot-Liste');
    pruefe(await s.klickeKnopf('Alle Wertungen'), 'Jahreswertung vom Anschlagbrett');
    pruefe((await s.warteAufFenster((t) => t === 'Jahreswertung der Gestüte')) === 'Jahreswertung der Gestüte', 'Jahreswertung offen');
    pruefe((await s.fensterText()).includes('dein Gestüt'), 'das eigene Gestüt ist markiert');
    await s.foto('47-jahreswertung');
    await s.schliesseAlles();
  });

  await test.step('Tastatur: Tab, H, A, B, Esc und das Handbuch im Kontor', async () => {
    await s.auswerten(`document.activeElement?.blur()`);
    await s.taste('Tab');
    await s.taste('Tab');
    const fokus = await s.auswerten<string>(`document.activeElement?.closest('nav[aria-label^="Dinge im Raum"], [data-leiste]') ? document.activeElement.textContent.trim() : ''`);
    pruefe(fokus.length > 0, `Tab erreicht Bedienelemente: „${fokus.slice(0, 60)}“`);
    await s.taste('h');
    pruefe(await s.warteAuf(`document.querySelector('[data-buehne]')?.dataset.hotspotsZeigen === 'ja'`), 'Taste H hebt alle Hotspots hervor');
    await s.taste('h');
    await s.taste('a');
    pruefe(['Halt', 'Die Zeit läuft'].includes((await s.warteAufFenster((t) => t === 'Halt' || t === 'Die Zeit läuft')) ?? ''), 'Taste A zeigt, was ansteht');
    await s.taste('Escape');
    await s.taste('b');
    pruefe((await s.warteAufFenster((t) => t === 'Handbuch')) === 'Handbuch', 'Taste B öffnet das Handbuch');
    pruefe((await s.zaehle('[data-fensterschicht] [data-thema]')) >= 6, 'Handbuch: Themen im Inhalt');
    await s.taste('Escape');
    await s.taste('Escape');
    await s.warteAuf(`location.hash === '#/hof'`);
    pruefe((await s.hash()) === '#/hof', 'Esc führt aus der Stadt zur Übersicht');
    await j.raum('5', '#/kontor');
    pruefe(await s.hotspot('Handbuch'), 'Hotspot „Handbuch“ im Kontor');
    pruefe((await s.warteAufFenster((t) => t === 'Handbuch')) === 'Handbuch', 'Regal im Kontor öffnet das Handbuch');
    await s.schliesseAlles();
  });

  const z = j.z;
  console.log(`     Zähler: ${JSON.stringify(z)}`);
  test.info().annotations.push({ type: 'Zähler', description: JSON.stringify(z) });
  pruefe(z.festtage >= 2, `mindestens zwei Festtage ausgetragen (${z.festtage})`);
  pruefe(z.selbst >= 2 && z.personal >= 2, `selbst geführte (${z.selbst}) und vom Personal geführte Starts (${z.personal})`);
  pruefe(z.minispiel >= 1, 'ein echtes Minispiel (Testmodus)');
  pruefe(z.namen >= 1, `Schlupf mit Namensgebung (${z.namen})`);
  pruefe(z.ausflug >= 1 && z.technik >= 1, 'besondere Tage: Ausflug und Technik einmal');
  pruefe(z.plan >= 4, `Vorhaben gewählt (${z.plan}×)`);
});

test('Zucht: Deckrüde, Eier, Paarungsbuch, Schlupfbrief, Zuchtbuch', async ({ page }, info) => {
  // Der zweitlängste Ablauf (Verpaarung, Wochen bis zum Schlupf, Briefe): Im ersten CI-Lauf mit Software-Rendering war
  // er nach 600 s beim letzten Schritt, als die einfache Zeitgrenze griff
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  await s.gehe('/?demo=zucht#/stadt');
  await s.raumBereit();
  pruefe((await s.hash()).startsWith('#/stadt'), 'Vorführstand „zucht“ in der Stadt');

  await test.step('Deckkatalog und Verpaarung mit einem Deckrüden', async () => {
    pruefe(await s.hotspot('Verbandshaus'), 'Hotspot „Verbandshaus“');
    pruefe((await s.warteAufFenster((t) => t === 'Verbandshaus')) === 'Verbandshaus', `Verbandshaus: „${await s.fensterTitel()}“`);
    pruefe(await s.klickeKnopf('Deckkatalog'), 'Verbandshaus → Deckkatalog');
    pruefe((await s.warteAufFenster((t) => t === 'Deckkatalog des Verbands')) === 'Deckkatalog des Verbands', `Deckkatalog offen: „${await s.fensterTitel()}“`);
    await s.bilderFertig();
    const rueden = await s.zaehle('[data-fensterschicht] [data-deckruede]');
    pruefe(rueden >= 3, `Deckkatalog zeigt ${rueden} Deckrüden mit Bild`);
    pruefe((await s.zaehle('[data-fensterschicht] [data-deckruede] img')) >= 3, 'Deckrüden sind gezeichnet');
    // ein Rüde einer verbreiteten Art: seltene (Lindwurm) stehen vorn, kreuzen sich mit der Stute aber nur fern
    pruefe(await s.klickeKnopf('Wählen', '[data-fensterschicht] [data-deckruede]:not(:has([data-selten])) button'), 'einen Deckrüden wählen');
    pruefe(await s.warteAufText('Chance auf ein Gelege'), 'Verpaarungsvorschau erscheint');
    await s.foto('70-deckkatalog-gewaehlt');
    pruefe(await s.klickeKnopf('Verpaaren', '[data-fensterschicht] footer button'), 'mit dem Deckrüden verpaaren');
  });

  await test.step('Eier vergleichen und entscheiden', async () => {
    const eiTitel = await s.warteAufFenster((t) => !!t && (t.startsWith('Gelege von') || t.startsWith('Ei von')));
    pruefe(!!eiTitel && (eiTitel.startsWith('Gelege von') || eiTitel.startsWith('Ei von')), `nach dem Gelege: Vergleich der Eier („${eiTitel}“) – ${await s.meldungsText()}`);
    await s.bilderFertig();
    const spalten = await s.zaehle('[data-fensterschicht] [data-ei-spalte]');
    pruefe(spalten >= 2, `${spalten} Eier nebeneinander`);
    pruefe((await s.zaehle('[data-fensterschicht] [data-ei-spalte] img')) === spalten, 'jedes Ei ist gezeichnet');
    pruefe((await s.fensterText()).includes('Zuchtziele') || (await s.fensterText()).includes('Pigmentprisma'), 'Befunde der Geräte je Bereich');
    await s.foto('71-ei-vergleich-deckrued');
    pruefe(await s.klickeKnopf('Selbst ausbrüten'), 'Ei 1 selbst ausbrüten');
    pruefe(await s.warteAufText('im Nest'), 'Ei 1 liegt im Nest');
    pruefe(await s.klickeKnopf('An einen Halter'), 'Ei 2 an einen Halter');
    pruefe(await s.warteAufText('abgegeben'), `Ei 2 abgegeben (${await s.meldungsText()})`);
    await s.foto('72-ei-entschieden');
    await s.schliesseAlles();
  });

  await test.step('Paarungsbuch mit Nachwuchs-Vorschau', async () => {
    await j.raum('3', '#/bruthaus');
    pruefe(await s.hotspot('Paarungsbuch'), 'Hotspot „Paarungsbuch“');
    pruefe((await s.warteAufFenster((t) => t === 'Paarungsbuch')) === 'Paarungsbuch', 'Paarungsbuch offen');
    const gruppen = await s.auswerten<string[]>(`[...document.querySelectorAll('[data-fensterschicht] optgroup')].map((g) => g.label)`);
    pruefe(gruppen.length === 3, `Vater aus ${gruppen.join(', ')}`);
    await s.bilderFertig();
    const kinder = await s.zaehle('[data-fensterschicht] [data-moegliches-kind] img');
    pruefe(kinder >= 2, `Nachwuchs-Vorschau: ${kinder} mögliche Kinder gezeichnet`);
    await s.foto('73-paarungsbuch-nachwuchs');
    await s.schliesseAlles();
  });

  await test.step('Schlupfbrief ins Zuchtbuch, Zuchtbuch', async () => {
    await s.taste('p');
    pruefe(await s.klickeKnopf('ist geschlüpft'), 'Post: den Schlupfbrief öffnen');
    await s.bilderFertig();
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-briefbild] img')`), 'Schlupfbrief zeigt den gezeichneten Schlüpfling');
    pruefe((await s.fensterText()).includes('Was du über'), 'Schlupfbrief nennt, was bekannt ist');
    pruefe(await s.klickeKnopf('Ins Zuchtbuch'), 'Schlupfbrief: ins Zuchtbuch eintragen');
    pruefe((await s.warteAufMeldung('Zuchtbuch')).includes('Zuchtbuch'), `eingetragen: ${await s.meldungsText()}`);
    await s.foto('74-schlupfbrief-eingetragen');
    pruefe(await s.klickeKnopf('Im Zuchtbuch'), 'vom Brief ins Zuchtbuch');
    pruefe((await s.warteAufFenster((t) => t === 'Zuchtbuch')) === 'Zuchtbuch', 'Zuchtbuch offen');
    await s.bilderFertig();
    pruefe(await s.warteAufText('Im Zuchtbuch eingetragen'), 'das neue Tier ist eingetragen');
    // ein Tier mit Eltern wählen: Verwandte nennen ihre Beziehung
    pruefe(await s.klickeKnopf('Stammbaum der Linie'), 'Zuchtbuch: Stammbaum');
    pruefe(await s.klickeKnopf('Funkel', '[data-fensterschicht] [data-karte]'), 'Zuchtbuch: Funkel wählen');
    pruefe(await s.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-karte][data-verwandt]').length >= 2`), 'Verwandte sind markiert (Wort an der Karte)');
    pruefe(await s.klickeKnopf('Zuchtbuch (', '[data-fensterschicht] [role="tab"]'), 'Zuchtbuch: die zwölf Plätze');
    pruefe(await s.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-zuchtbuchplatz]').length === 12`), 'zwölf Plätze');
    await s.schliesseAlles();
  });

  await test.step('Farbschläge und Knochenleuchte', async () => {
    await j.raum('6', '#/stadt');
    await s.hotspot('Verbandshaus');
    pruefe(await s.klickeKnopf('Farbschläge'), 'Verbandshaus → Farbschläge');
    pruefe((await s.warteAufFenster((t) => t === 'Farbschläge')) === 'Farbschläge', 'Farbschläge offen');
    pruefe((await s.fensterText()).includes('von 3'), 'Fortschritt in Zahlen');
    await s.schliesseAlles();
    await j.raum('4', '#/labor');
    pruefe(await s.hotspot('Knochenleuchte'), 'Knochenleuchte im Labor');
    pruefe(await s.warteAufText('Potenzial'), 'Knochenleuchte zeigt das Potenzial');
    await s.schliesseAlles();
  });
});

/** Handlungen im Fuß des Steckbriefs: ohne Scrollen sichtbar, „Abgeben …“ fragt an Ort und Stelle, Esc geht je einen Schritt zurück. */
test('Steckbrief: Handlungen im Fuß, Abgeben mit Rückfrage', async ({ page }) => {
  const s = await neuerSpieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await s.gehe('/?demo=ausgebaut#/box/D3?fenster=steckbrief:D3');
  await s.warteAufFenster((t) => t !== null);
  const fenster = page.locator('[data-fensterschicht]');
  const zuwendung = fenster.getByRole('button', { name: 'Zuwendung' });
  const abgeben = fenster.getByRole('button', { name: 'Abgeben …' });
  for (const gross of [false, true]) {
    await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
    await s.ruhe();
    for (const knopf of [zuwendung, abgeben]) await expect(knopf).toBeInViewport({ ratio: 1 });
  }
  await fenster.getByRole('tab', { name: 'Gene' }).click();
  await expect(zuwendung).toBeInViewport({ ratio: 1 });

  await abgeben.click();
  const zurueck = fenster.getByRole('button', { name: 'Zurück' });
  await expect(zurueck).toBeFocused();
  await expect(fenster.locator('[data-abgabe]')).toHaveCount(3);
  await fenster.locator('[data-abgabe="verkaufen"] button').click();
  const frage = fenster.getByRole('alertdialog', { name: /verkaufen\?$/ });
  await expect(frage.getByRole('button', { name: 'Nein' })).toBeFocused();
  await s.taste('Escape');
  await expect(frage).toHaveCount(0);
  await expect(fenster.locator('[data-abgabe="verkaufen"] button')).toBeFocused();
  await s.taste('Escape');
  await expect(abgeben).toBeFocused();

  await abgeben.click();
  await fenster.locator('[data-abgabe="verkaufen"] button').click();
  await frage.getByRole('button', { name: 'Ja, verkaufen' }).click();
  pruefe((await s.warteAufMeldung('verkauft für')).includes('verkauft für'), `verkauft: ${await s.meldungsText()}`);
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
});

test('Von einem Drachen zum nächsten: Pfeile in Steckbrief und Box, Browser-Zurück, gemerkter Ausschnitt des Stalls', async ({ page }) => {
  const s = await neuerSpieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  const fenster = page.locator('[data-fensterschicht]');
  const adresse = (): Promise<string> => s.hash();

  // Reihenfolge des Menüs
  await s.gehe('/?demo=ausgebaut#/hof?fenster=menue');
  await expect(fenster.locator('[data-menue-drache]').first()).toBeVisible();
  const reihe = await fenster.locator('[data-menue-drache]').evaluateAll((l) => l.map((e) => ({ id: (e as HTMLElement).dataset['menueDrache']!, name: e.textContent!.trim() })));
  pruefe(reihe.length >= 3, `mehrere Drachen im Gestüt (${reihe.length})`);
  const erster = reihe[0]!, zweiter = reihe[1]!, letzter = reihe.at(-1)!;

  // Stall → Box des ersten → Steckbrief
  await s.taste('Escape');
  await s.taste('2');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
  await s.raumBereit();
  const blick = (): Promise<number> => page.locator('[data-buehne-welt]').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
  const tuer = page.getByRole('button', { name: `Box von ${erster.name} – betreten` });
  await tuer.focus();
  const verlassen = await blick();
  await tuer.press('Enter');
  await expect.poll(adresse).toBe(`#/box/${erster.id}`);
  await page.getByRole('button', { name: `Steckbrief von ${erster.name}`, exact: true }).press('Enter');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'box', fenster: 'steckbrief' });

  // Vor: Reiter und Fokus bleiben, die Rückfrage ist zu, die Box dahinter geht mit
  const vor = fenster.locator('[data-blaettern="naechster"]');
  const reiter = fenster.getByRole('tab', { name: 'Gene' });
  await reiter.click();
  await fenster.getByRole('button', { name: 'Abgeben …' }).click();
  await expect(vor).toHaveAccessibleName(`Nächster Drache: ${zweiter.name}`);
  await vor.click();
  await expect.poll(adresse).toBe(`#/box/${zweiter.id}`);
  await expect(reiter).toHaveAttribute('aria-selected', 'true');
  await expect(fenster.locator('[data-steckbrief-fuss]')).toHaveAttribute('data-steckbrief-fuss', 'zu');
  await expect(vor).toBeFocused();
  // Zurück mit der Taste, über den Anfang hinaus zum letzten und wieder herum
  await s.taste('ArrowLeft');
  await expect.poll(adresse).toBe(`#/box/${erster.id}`);
  await expect(vor).toBeFocused();
  await s.taste('ArrowLeft');
  await expect.poll(adresse).toBe(`#/box/${letzter.id}`);
  await expect(vor).toHaveAccessibleName(`Nächster Drache: ${erster.name}`);
  await s.taste('ArrowRight');
  await s.taste('ArrowRight');
  await expect.poll(adresse).toBe(`#/box/${zweiter.id}`);

  // Browser-Zurück: erst das Fenster, dann gleich der Stall, mit demselben Ausschnitt
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'box', fenster: '' });
  await expect.poll(adresse).toBe(`#/box/${zweiter.id}`);
  await page.goBack();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });

  // Box: Pfeile am Namensschild; Fokus und Statuszeile nennen danach das nächste Ziel
  await s.setzeHash(`#/box/${erster.id}`);
  const schild = page.locator('[data-buehne-schild="blaettern-naechster"]');
  await expect(schild).toHaveAccessibleName(`Nächster Drache: ${zweiter.name}`);
  await schild.click();
  await expect.poll(adresse).toBe(`#/box/${zweiter.id}`);
  await expect(schild).toBeFocused();
  await expect(page.locator('[data-statuszeile]')).toHaveText(`Nächster Drache: ${reihe[2]!.name}`);
  await s.taste('ArrowLeft');
  await s.taste('ArrowLeft');
  await expect.poll(adresse).toBe(`#/box/${letzter.id}`);
  await s.taste('ArrowRight');
  await expect.poll(adresse).toBe(`#/box/${erster.id}`);
  await s.taste('Escape');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall', fenster: '' });
  expect(await blick()).toBeCloseTo(verlassen, 0);

  // Der gemerkte Ausschnitt: am rechten Rand verlassen, über die Übersicht zurück; aus der ersten Box ist deren Tür im Bild
  for (let i = 0; i < 8; i++) await s.taste('ArrowRight');
  const rechts = await blick();
  pruefe(rechts < verlassen, `der Stall ist ein Panorama (${verlassen} → ${rechts})`);
  await s.taste('1');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'hof' });
  await s.taste('2');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall' });
  expect(await blick()).toBeCloseTo(rechts, 0);
  await s.setzeHash(`#/box/${erster.id}`);
  await s.taste('Escape');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'stall' });
  await expect(tuer).toBeInViewport({ ratio: 1 });

  // Die Pfeilschilder am Rand schieben auch auf Klick (Finger: ohne Zeigerbewegung davor)
  const pfeil = page.locator('[data-buehne-pfeil="rechts"]');
  const vorKlick = await blick();
  await expect(pfeil).not.toHaveAttribute('data-ende');
  await pfeil.dispatchEvent('click');
  await expect.poll(blick).toBeLessThan(vorKlick);

  // Über einem anderen Raum bleibt der Raum stehen
  await s.gehe(`/?demo=ausgebaut&fenster=steckbrief:${erster.id}#/kontor`);
  await vor.click();
  await expect(vor).toHaveAccessibleName(`Nächster Drache: ${reihe[2]!.name}`);
  await s.klickeKreuz();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'kontor', fenster: '' });
});

/** Rückfrage vor dem Ruhestand mit ihrem „Nein“, das den Fokus bekommt. */
function ruhestandsfrage(page: Page): { frage: Locator; nein: Locator } {
  const frage = page.locator('[data-fensterschicht]').getByRole('alertdialog', { name: /in den Ruhestand schicken\?$/ });
  return { frage, nein: frage.getByRole('button', { name: 'Nein' }) };
}

test('Sonnenwiese: Ruhestand mit Rückfrage', async ({ page }) => {
  const s = await neuerSpieler(page);
  const { frage, nein } = ruhestandsfrage(page);
  await s.gehe('/?demo=ausgebaut&ruhestandsreif=D3#/hof?fenster=sonnenwiese');
  const zeile = page.locator('[data-fensterschicht] [data-ruhestand="D3"]');
  await zeile.getByRole('button').click();
  await expect(nein).toBeFocused();
  await s.taste('Escape');
  await expect(frage).toHaveCount(0);
  await expect(zeile.getByRole('button')).toBeFocused();
  await zeile.getByRole('button').click();
  await frage.getByRole('button', { name: 'Ja, in den Ruhestand' }).click();
  await expect(zeile).toHaveCount(0);
  pruefe((await s.warteAufMeldung('zieht auf die Sonnenwiese')).includes('zieht auf die Sonnenwiese'), 'in den Ruhestand');
});

test('Steckbrief: Ruhestand mit Rückfrage', async ({ page }) => {
  const s = await neuerSpieler(page);
  const { frage, nein } = ruhestandsfrage(page);
  await s.gehe('/?demo=ausgebaut&ruhestandsreif=D3#/box/D3?fenster=steckbrief:D3');
  const fenster = page.locator('[data-fensterschicht]');
  const ruhestand = fenster.locator('[data-abgabe="ruhestand"] button');
  await fenster.getByRole('button', { name: 'Abgeben …' }).click();
  await ruhestand.click();
  await expect(nein).toBeFocused();
  await nein.click();
  await expect(ruhestand).toBeFocused();
  await ruhestand.click();
  await s.foto('ruhestand-rueckfrage');
  await frage.getByRole('button', { name: 'Ja, in den Ruhestand' }).click();
  await expect(fenster.locator('[data-steckbrief-fuss]')).toHaveAttribute('data-steckbrief-fuss', 'zu');
  pruefe((await s.warteAufMeldung('zieht auf die Sonnenwiese')).includes('zieht auf die Sonnenwiese'), 'in den Ruhestand');
});

test('Menü: Häufig und Drachen ohne Scrollen, Einträge wechseln Raum und Fenster, Tastaturhilfe', async ({ page }) => {
  const s = await neuerSpieler(page);
  const fenster = page.locator('[data-fensterschicht]');
  const menue = async (stand: string): Promise<void> => {
    await s.gehe(`/?demo=${stand}#/hof?fenster=menue`);
    await s.warteAufFenster((t) => t === 'Menü');
  };
  await page.setViewportSize({ width: 1280, height: 720 });
  await menue('ausgebaut&stufen=schiessstand:1');
  for (const teil of ['[data-menue-haeufig]', '[data-menue-drachen]']) await expect(fenster.locator(teil)).toBeInViewport({ ratio: 1 });
  await expect(fenster.locator('[data-menue-ort="kontor"]').getByRole('button', { name: 'Expedition' })).toBeDisabled();
  await fenster.getByRole('tab', { name: 'Tastatur' }).click();
  await expect(fenster.locator('[data-raumtasten] dt')).toHaveText(['1', '2', '3', '4', '5', '6', '7']);
  await expect(fenster.locator('[data-raumtasten] dd').last()).toHaveText('Trainingsplatz');
  await fenster.getByRole('tab', { name: 'Alle Funktionen' }).click();
  await fenster.locator('[data-menue-drache="D3"]').press('Enter');
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'box', fenster: 'steckbrief' });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await menue('expedition');
  // je Zeile, nicht je Ort: Ein langer Ort bricht über zwei Spalten um
  for (const zeile of await fenster.locator('[data-menue-ort] :is(h3, li)').all()) await expect(zeile).toBeInViewport({ ratio: 1 });
  await expect(fenster.locator('[data-menue-drachen] li').filter({ hasText: 'unterwegs' })).toHaveCount(1);
  await fenster.locator('[data-menue-ort="labor"]').getByRole('button', { name: 'Werkbank' }).click();
  await expect.poll(() => s.zustand()).toMatchObject({ raum: 'labor', fenster: 'werkbank' });
});

test('Ausflug und Technik: kurze Wege aus Plan und Box, zurück dorthin, gesperrter Knopf mit Grund', async ({ page }) => {
  const s = await neuerSpieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  const fenster = page.locator('[data-fensterschicht]');
  const zeile = (id: string) => fenster.locator(`[data-plan-drache="${id}"]`);
  const erwarte = (raum: string, art: string): Promise<void> => expect.poll(() => s.zustand()).toMatchObject({ raum, fenster: art });

  await test.step('Plan: „Ausflug …“ und „Technik …“ öffnen gleich die Wahl, Esc und Zurück führen in den Plan', async () => {
    await s.gehe('/?demo=ausgebaut#/stall');
    await s.raumBereit();
    await s.taste('j');
    await erwarte('stall', 'jahreszeit');
    await zeile('D3').getByRole('button', { name: 'Technik …' }).click();
    await erwarte('stall', 'technik');
    await s.taste('Escape');
    await erwarte('stall', 'jahreszeit');
    await zeile('D3').getByRole('button', { name: 'Ausflug …' }).click();
    await erwarte('stall', 'ausflug');
    await page.goBack();
    await erwarte('stall', 'jahreszeit');
  });

  await test.step('Zwei Klicks bis zum Aufbruch; der begonnene Ausflug wird im Plan fortgesetzt', async () => {
    await zeile('D3').getByRole('button', { name: 'Ausflug …' }).click();
    await fenster.getByRole('button', { name: 'Aufbrechen' }).first().click();
    await expect(fenster.locator('[data-ausflug-wahl]')).toBeVisible();
    await s.taste('Escape');
    await erwarte('stall', 'jahreszeit');
    await expect(zeile('D1').getByRole('button', { name: 'Ausflug …' })).toHaveAccessibleDescription(/Erst den Ausflug beenden/);
    await zeile('D3').getByRole('button', { name: 'Fortsetzen' }).click();
    await expect(fenster.locator('[data-ausflug-wahl]')).toBeVisible();
  });

  await test.step('Box: der Sattel öffnet die Techniken und nennt den Grund, wenn Üben nicht geht', async () => {
    await s.schliesseAlles();
    await s.setzeHash('#/box/D3');
    await s.raumBereit();
    const sattel = await s.treffer('sattel', 'Erst den Ausflug beenden.');
    pruefe(sattel, 'die Statuszeile nennt am Sattel den Grund');
    if (sattel) await s.klickeBuehne(sattel[0], sattel[1]);
    await erwarte('box', 'technik');
    await expect(fenster.locator('[data-technik-grund]')).toContainText('Erst den Ausflug beenden.');
    await s.taste('Escape');
    await erwarte('box', '');
  });

  await test.step('Plan: ein Schlüpfling kann noch nichts davon, die gesperrten Knöpfe nennen den Grund', async () => {
    await s.gehe('/?demo=schlupf#/stall?fenster=jahreszeit');
    const ausflug = zeile('D3').getByRole('button', { name: 'Ausflug …' });
    const technik = zeile('D3').getByRole('button', { name: 'Technik …' });
    await expect(ausflug).toBeDisabled();
    await expect(ausflug).toHaveAccessibleDescription(/noch zu klein für einen Ausflug/);
    await expect(technik).toBeDisabled();
    await expect(technik).toHaveAccessibleDescription(/noch zu jung für Techniken/);
    // der Zettel erscheint, sobald man über den gesperrten Knopf fährt
    await technik.scrollIntoViewIfNeeded();
    const k = (await technik.boundingBox())!;
    await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
    await expect(fenster.getByText(/noch zu jung für Techniken/)).toBeVisible();
    await s.foto('plan-gesperrter-knopf');
  });
});

test('Erster Ausflug von der Wandkarte und vom leeren Abenteuerbuch aus', async ({ page }) => {
  const s = await neuerSpieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  const fenster = page.locator('[data-fensterschicht]');
  const planen = fenster.locator('[data-ausflug-planen]').getByRole('button', { name: 'Ausflug planen' });
  const erwarte = (raum: string, art: string): Promise<void> => expect.poll(() => s.zustand()).toMatchObject({ raum, fenster: art });

  await test.step('Wandkarte: sechs Ziele, noch nicht besucht; „Ausflug planen“ führt in den Plan', async () => {
    await s.gehe('/?demo=start#/kontor?fenster=karte');
    await expect(fenster.locator('[data-karte-ziel][data-ansicht="unbesucht"]')).toHaveCount(6);
    await fenster.getByRole('button', { name: 'Wald: noch nicht besucht' }).click();
    await planen.click();
    await erwarte('stall', 'jahreszeit');
  });

  await test.step('Leeres Abenteuerbuch: „Ausflug planen“, dann bis zur Szene', async () => {
    await s.taste('Escape');
    await s.taste('e');
    await expect(fenster.locator('[data-abenteuerbuch-leer]')).toBeVisible();
    await planen.click();
    await erwarte('stall', 'jahreszeit');
    await fenster.getByRole('button', { name: 'Ausflug …' }).and(page.locator(':enabled')).first().click();
    await fenster.getByRole('button', { name: 'Aufbrechen' }).first().click();
    await expect(fenster.locator('[data-ausflug-wahl]')).toBeVisible();
  });

  await test.step('Mit offener Szene führt „Ausflug planen“ zu ihr', async () => {
    await s.schliesseAlles();
    await s.setzeHash('#/kontor');
    pruefe(await s.raumBereit(), 'Kontor bereit');
    pruefe(await s.hotspot('Wandkarte'), 'Wandkarte anklicken');
    await fenster.locator('[data-karte-ziel="ruinen"]').click();
    await planen.click();
    await expect(fenster.locator('[data-ausflug-wahl]')).toBeVisible();
  });
});

test('Kinderstube: Jungtier vermitteln', async ({ page }) => {
  const s = await neuerSpieler(page);
  // die Kinderstube liegt rechts im Panorama des Bruthauses
  await s.gehe('/?demo=erwachsen#/bruthaus?blick=1');
  await s.raumBereit();
  const jung = await s.ersteFigur('drache');
  const p = jung ? await s.treffer(jung, 'Kinderstube') : null;
  pruefe(p !== null, `das Jungtier steht in der Kinderstube: „${await s.status()}“`);
  if (p) await s.klickeBuehne(p[0], p[1]);
  pruefe((await s.warteAufFenster((t) => t === 'Kinderstube')) === 'Kinderstube', 'Klick auf das Jungtier öffnet die Kinderstube');
  pruefe((await s.fensterText()).includes('Standardtreue') && (await s.fensterText()).includes('Drei Wege'), 'Entscheidung mit Standardvergleich und drei Wegen');
  pruefe(await s.klickeKnopf('Vermitteln'), 'Kinderstube: vermitteln');
  pruefe((await s.warteAufMeldung('lebt jetzt bei')).includes('lebt jetzt bei'), `vermittelt: ${await s.meldungsText()}`);
  pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-kinderstube-leer]')`), 'die Kinderstube ist danach leer');
  await s.schliesseAlles();
});

test('Vorbereiteter Spielstand und archivierte Rangliste', { tag: '@rauch' }, async ({ page, baseURL }) => {
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  await s.gehe('/#/hof');
  await s.warteAufFenster((t) => t !== null);
  await s.schliesseAlles();
  await s.taste('m');
  await s.klickeKnopf('Spielstand');
  pruefe(await s.klickeKnopf('Spielstände'), 'Menü → Vorbereitete Spielstände');
  // die Liste wird nachgeladen (spielstaende/index.json)
  await s.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-spielstand]').length > 0 || /keine/i.test(document.querySelector('[data-fensterschicht]')?.textContent ?? '')`);
  const staende = await s.zaehle('[data-fensterschicht] [data-spielstand]');
  if (staende === 0) {
    console.log(`     (keine vorbereiteten Spielstände: ${(await s.fensterText()).slice(0, 120)})`);
    pruefe(/keine/i.test(await s.fensterText()), 'ohne Verzeichnis: Hinweis statt Fehler');
    return;
  }

  await test.step('laden und einmal „Weiter“', async () => {
    pruefe(staende >= 1, `${staende} vorbereitete Spielstände mit Titel und Beschreibung`);
    await s.foto('75-vorbereitete-spielstaende');
    pruefe(await s.klickeKnopf('Laden …'), 'einen Stand wählen');
    pruefe(await s.warteAufText('ersetzt'), 'Hinweis: der laufende Stand wird ersetzt');
    pruefe(await s.auswerten(`[...document.querySelectorAll('[data-fensterschicht] button')].some((k) => k.textContent.includes('sichern'))`), 'Angebot, ihn vorher als Datei zu sichern');
    const vorher = await s.datum();
    pruefe(await s.klickeKnopf('Laden und ersetzen'), 'laden und ersetzen');
    pruefe((await s.warteAufMeldung('geladen')).includes('geladen'), `geladen: ${await s.meldungsText()}`);
    await s.warteAufFenster((t) => t === 'Halt' || t === 'Die Zeit läuft');
    pruefe((await s.datum()) !== vorher, `anderes Datum: ${await s.datum()}`);
    pruefe(['Halt', 'Die Zeit läuft'].includes((await s.fensterTitel()) ?? ''), 'danach: was ansteht');
    const geladen = await s.datum();
    await j.weiter();
    await s.warteAufFenster((x) => x !== null);
    pruefe((await s.datum()) !== geladen, `einmal „Weiter“: ${geladen} → ${await s.datum()}`);
    await s.schliesseAlles();
  });

  // Archivierte Rangliste (Spielstand-Version 5): Im eben geladenen Stand (der erste der Liste) zeigt ein Festtag, der
  // älter als ein Spieljahr ist, nur Podest und eigene Drachen mit ihren Plätzen, dazwischen „…“.
  await test.step('archivierte Rangliste eines alten Festtags', async () => {
    type Ergebnis = { festtag: string; teilnehmer: number; rangliste: { platz: number }[] };
    const index = (await (await page.request.get(`${baseURL}/spielstaende/index.json`)).json()) as { datei: string }[];
    const roh = (await (await page.request.get(`${baseURL}/spielstaende/${index[0]!.datei}`)).json()) as { stand: { wettbewerb: { ergebnisse: Ergebnis[] } } };
    const alt = roh.stand.wettbewerb.ergebnisse.find((e) => e.rangliste.length < e.teilnehmer && e.rangliste.some((x) => x.platz > 3));
    if (!alt) {
      console.log('     (kein archiviertes Ergebnis mit Lücke im ersten vorbereiteten Stand)');
      return;
    }
    // neu laden (anderer Suchteil), damit das Fenster aus der Adresse aufgeht; der geladene Stand ist gespeichert
    await s.gehe(`/?ansicht=archiv#/kontor?fenster=ergebnis:${alt.festtag}`);
    await s.warteAufFenster((x) => x !== null && x !== 'Halt');
    pruefe(await s.warteAufText('(Auszug)'), `Ergebnisse ${alt.festtag}: Rangliste als Auszug`);
    pruefe(await s.klickeSelektor('[data-fensterschicht] details summary'), 'Rangliste aufklappen');
    await s.auswerten(`document.querySelectorAll('[data-fensterschicht] details').forEach((d) => { d.open = true; })`);
    await s.ruhe();
    const plaetze = await s.auswerten<string[][]>(`[...document.querySelectorAll('[data-fensterschicht] details')].map((d) => [...d.querySelectorAll('tbody tr:not([data-luecke]) td:first-child')].map((t) => t.textContent.trim()))`);
    const luecken = await s.zaehle('[data-fensterschicht] details tbody tr[data-luecke]');
    pruefe(plaetze.some((p) => p.includes(`${alt.rangliste.at(-1)!.platz}.`)) && luecken > 0, `Plätze aus der vollständigen Liste mit Lücken: ${JSON.stringify(plaetze)}`);
    await s.foto('88-ergebnis-rangliste-archiviert');
    await s.schliesseAlles();
  });
});

test('Zielschießen am Anschlagbrett', { tag: '@rauch' }, async ({ page }, info) => {
  // Ein Minispiel in Echtzeit: Das Testlimit muss über dessen Notbremse liegen
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  await s.gehe('/?demo=zielschiessen#/stadt?fenster=anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett im Vorführstand „zielschiessen“');
  const reiter = await s.auswerten<string[]>(`[...document.querySelectorAll('[data-fensterschicht] [data-disziplin-reiter]')].map((x) => x.dataset.disziplinReiter)`);
  pruefe(JSON.stringify(reiter) === JSON.stringify(['schau', 'rennen', 'zielschiessen', 'kampf']), `vier Disziplin-Reiter je Liga (C11): ${reiter.join(', ')}`);
  await s.foto('34-anschlagbrett-zielschiessen');
  await s.setzeHash('#/stadt?test=gut');
  pruefe(await s.klickeKnopf('Antreten'), 'Antreten (Zielschießen selbst geführt)');
  pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="zielschiessen"]') !== null`), 'Minispiel Zielschießen läuft');
  // Das Minispiel läuft in Echtzeit; die Zeitgrenze ist nur eine Notbremse
  let titel = await bisErgebnis(s, 180000);
  if (moment(titel)) {
    await j.bindungsmoment();
    titel = await s.warteAufFenster(ergebnisTitel);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Zielschießen: „${titel}“`);
  pruefe((await s.fensterText()).includes('schießen'), 'Ergebnis nennt das Zielschießen');
  await s.foto('35-ergebnis-zielschiessen');
  await s.setzeHash('#/stadt');
  await s.schliesseAlles();
});

/**
 * Spielt einen laufenden Kampf mit der Tastatur zu Ende und liest dabei nur, was gezeigt wird: die Ansage (wie ein
 * Bildschirmleser sie hört) und den Spickzettel. Glaubt dem feinen Zeichen mehr als dem groben. `auge`: im ersten Gang
 * das Ruhige Auge einsetzen. Liefert die Zahl der gespielten Gänge.
 */
async function kaempfe(s: Spieler, auge: boolean): Promise<number> {
  const buehne = '[data-minispiel="kampf"]';
  let gaenge = 0;
  for (let g = 0; g < 16; g++) {
    await s.warteAuf(`document.querySelector('${buehne}')?.dataset.phase === 'wahl' || !document.querySelector('${buehne}')`);
    if ((await s.zaehle(buehne)) === 0) break;
    // Der Spickzettel ist zu Beginn zu (K4); der Test klappt ihn mit H auf, wie ein Spieler, der die Zeichen nachschlägt
    if ((await s.zaehle(`${buehne} [data-spickzettel]`)) === 0) {
      await s.taste('h');
      pruefe(await s.warteAuf(`!!document.querySelector('${buehne} [data-spickzettel]')`), 'H klappt den Spickzettel auf');
    }
    if (auge && g === 0) {
      await s.taste('5');
      pruefe(await s.warteAuf(`!!document.querySelector('${buehne} [data-sicher]')`), 'Ruhiges Auge: die Ansage ist als sicher markiert');
      await s.warteAuf(`document.querySelector('${buehne}')?.dataset.phase === 'wahl'`);
    }
    const taste = await s.auswerten<number>(`(() => {
      const ansage = document.querySelector('${buehne} [aria-live="polite"]').textContent;
      const zeilen = [...document.querySelectorAll('${buehne} [data-spickzettel] li')].map((li) => {
        const [grob, rest] = li.textContent.split('→');
        const [kommando, fein] = rest.split('·');
        return { grob: grob.trim(), kommando: kommando.trim(), fein: (fein ?? '').trim().replace(/^die /, '') };
      });
      const fein = zeilen.find((z) => z.fein && ansage.toLowerCase().includes(z.fein.toLowerCase()));
      const grob = zeilen.find((z) => ansage.includes(z.grob));
      const erwartet = (fein ?? grob)?.kommando;
      const kreis = document.querySelector('${buehne} [data-tafel]').textContent;
      const antwort = [...kreis.matchAll(/([A-Za-zäöüß]+) schlägt ([A-Za-zäöüß]+)/g)].find((m) => m[2] === erwartet)?.[1];
      const knoepfe = [...document.querySelectorAll('${buehne} [data-kommando]')];
      return knoepfe.findIndex((k) => antwort && k.textContent.includes(antwort)) + 1;
    })()`);
    pruefe(taste >= 1, `Gang ${g + 1}: Antwort aus Ansage und Spickzettel gefunden`);
    await s.taste(String(taste));
    await s.taste(' ');
    gaenge++;
  }
  return gaenge;
}

/**
 * Spielt einen Kampf bis zum K. o. in Echtzeit mit der Tastatur: kontert, was der Gegner ansagt, und greift sonst an.
 * Liefert die Zahl der gedrückten Kommandos.
 */
async function kaempfeEchtzeit(s: Spieler, page: Page): Promise<number> {
  const buehne = '[data-minispiel="kampf"]';
  let gedrueckt = 0;
  // Höchstdauer eines Kampfs (Kern) plus Vorlauf und Endtafel
  const ende = Date.now() + 140_000;
  while (Date.now() < ende) {
    const lage = await s.auswerten<{ phase: string; angriff: string | null; haltung: string } | null>(`(() => {
      const d = document.querySelector('${buehne}')?.dataset;
      return d ? { phase: d.phase, angriff: d.angriffGegner ?? null, haltung: d.haltungEigen } : null;
    })()`);
    if (lage === null) break;
    if (lage.phase === 'kampf' && lage.haltung === 'frei') {
      await page.keyboard.press(lage.angriff === 'vorstoss' ? 'ArrowLeft' : lage.angriff === 'odem' ? 'ArrowDown' : 'ArrowRight');
      gedrueckt++;
    }
    await page.waitForTimeout(60);
  }
  return gedrueckt;
}

test('Kampf: Plakat, Kampf mit der Tastatur und dem Ruhigen Auge, Ergebnis, Übungskampf', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=kampf#/stadt?fenster=anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett im Vorführstand „kampf“');
  await page.locator('[data-fensterschicht] [data-disziplin-reiter="kampf"]').click();
  const plakat = '[data-fensterschicht] [data-plakat$="-kampf"]';
  pruefe((await s.zaehle(`${plakat} [data-ringregel]`)) === 0, 'das Plakat zeigt keine Ringregel mehr (ADR 0037)');
  pruefe((await s.zaehle(`${plakat} [data-ligagegner] [data-zuechter], ${plakat} [data-ligagegner] [data-aushaengeschild]`)) >= 1, 'das Plakat nennt den Gegner laut Spielplan, einen Rivalen mit Züchter');
  pruefe((await s.zaehle('[data-fensterschicht] [data-ligatabelle] [data-ligazeile]')) === 8, 'die Tabelle der Kampfliga hat acht Gestüte');
  const gespielt = await s.zaehle('[data-fensterschicht] [data-spielplan] [data-zustand="gespielt"]');
  pruefe(gespielt >= 3 && (await s.zaehle('[data-fensterschicht] [data-spielplan] [data-zustand="offen"]')) === 1, `Spielplan: ${gespielt} Spieltage gekämpft, heute einer offen`);
  pruefe((await s.zaehle('[data-fensterschicht] [data-spielplan] [data-turniertag]')) === 1, 'Spielplan: die Kampfmeisterschaft als Kampfturnier');
  const kaempfeVorher = Number(await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-ligazeile="eigen"] td:nth-of-type(2)').textContent`));
  await s.foto('95-kampf-anschlagbrett');
  pruefe(await s.klickeKnopf('Antreten'), 'Antreten (Kampf selbst geführt)');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-lagetafel]')`), 'die Einführung zeigt die Lage je Kommando');
  pruefe(await s.klickeKnopf('Kampf beginnen', 'button'), 'Einführung: Kampf beginnen');
  pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]') !== null`), 'der Kampf läuft');
  const gaenge = await kaempfe(s, true);
  pruefe(gaenge >= 2 && gaenge <= 7, `zwei bis sieben Gänge gespielt (${gaenge})`);
  let titel = await s.warteAufFenster((t) => ergebnisTitel(t) || moment(t));
  if (moment(titel)) {
    await new Jahr(s).bindungsmoment();
    titel = await bisErgebnis(s);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Kampf: „${titel}“`);
  pruefe((await s.zaehle('[data-fensterschicht] [data-zweikampf]')) > 0, 'das Ergebnis nennt den Gegner');
  const zeile = await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-ligaausgang]')?.textContent ?? ''`);
  pruefe(/(Sieg|Unentschieden|Niederlage)/.test(zeile) && /\d : \d Bänder/.test(zeile) && /\d Punkte?/.test(zeile), `Ergebnis: Ausgang, Bänder und Punkte („${zeile.replace(/\s+/g, ' ').trim()}“)`);
  const platz = Number(await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-tabellenplatz]')?.dataset.tabellenplatz ?? '0'`));
  pruefe(platz >= 1 && platz <= 8 && /jetzt \S+ der/.test(zeile), `Ergebnis: Tabellenplatz nach dem Kampf (${platz})`);
  pruefe(!/Platz \d+ von/.test(zeile), 'kein Platz in einer Rangliste');
  await s.foto('96-kampf-ergebnis');
  pruefe(await s.klickeKnopf('Zum Anschlagbrett'), 'Ergebnis: zum Anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'zurück am Anschlagbrett');
  const kaempfeNachher = Number(await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-ligazeile="eigen"] td:nth-of-type(2)').textContent`));
  pruefe(kaempfeNachher === kaempfeVorher + 1, `die Tabelle zählt den Kampf (${kaempfeVorher} → ${kaempfeNachher})`);
  await s.schliesseAlles();

  // Übungskampf am Kampfring: ohne Lohn, beliebig oft
  await s.gehe('/?demo=kampf&teil=uebung#/trainingsplatz?fenster=anlage:kampfring');
  pruefe(await s.klickeKnopf('Üben'), 'Kampfring: Üben');
  pruefe(await s.klickeKnopf('Kampf beginnen', 'button'), 'Übungskampf beginnen');
  pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]') !== null`), 'der Übungskampf läuft');
  pruefe((await kaempfe(s, false)) >= 2, 'Übungskampf gespielt');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-noch-einmal]')`), 'nach dem Übungskampf: noch einmal');
  await s.schliesseAlles();
});

test('Dem Coach zuschauen: Kampf ohne Kommandos bis zum Ergebnis, Turnier mit „Zum Ergebnis“', async ({ page }) => {
  const s = await neuerSpieler(page);
  const personalFuehrt = async (demo: string): Promise<void> => {
    await s.gehe(`/?demo=${demo}#/stadt?fenster=anschlagbrett`);
    await page.getByRole('button', { name: 'Personal führt', exact: true }).click();
    await page.locator('[data-nennungen] [data-zuschauen]').click();
    await expect.poll(() => s.zustand()).toMatchObject({ fenster: 'zuschauen' });
  };
  await personalFuehrt('kampf');
  await page.locator('[data-minispiel-start]').click();
  const spiel = page.locator('[data-minispiel="kampf"]');
  await expect(spiel.locator('[data-coach-fuehrt]')).toContainText('führt');
  await expect(spiel.locator('[data-kommando]')).toHaveCount(0);
  await expect(page.locator('[data-startergebnis]')).toContainText('vom Personal geführt', { timeout: 60_000 });

  await personalFuehrt('turnier');
  await page.locator('[data-turnier-weiter]').click();
  await page.locator('[data-minispiel-start]').click();
  await expect(spiel.locator('[data-coach-fuehrt]')).toBeVisible();
  await expect(spiel.locator('[data-kommando]')).toHaveCount(0);
  await spiel.locator('[data-ausstieg]').click();
  // Je nach Ausgang der Runde: Ergebnisse oder der Baum der nächsten, auch dort geht es gleich zum Ergebnis
  const ergebnis = page.locator('[data-startergebnis]');
  const baum = page.locator('[data-turnier-ansicht]');
  await expect(ergebnis.or(baum)).toBeVisible();
  if (await baum.isVisible()) await page.locator('[data-zum-ergebnis]').click();
  await expect(ergebnis).toContainText('vom Personal geführt');
});

test('Mehrere Starts selbst führen: Vorschlag beim ersten, freie Wahl bei jedem, Antreten nacheinander (ADR 0068)', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=kampf&test=gut#/stadt?fenster=anschlagbrett');
  await page.locator('[data-fensterschicht] [data-disziplin-reiter="schau"]').click();
  const selbst = page.locator('[data-fensterschicht] [data-plakat] button', { hasText: 'Selbst führen' }).first();
  const marken = page.locator('[data-nennung]', { hasText: 'selbst geführt' });
  // Ein Kampf wartet schon selbst geführt; ein Start im Feld kommt dazu, vom Personal gemeldet und umgestellt
  const vorher = await marken.count();
  expect(vorher).toBeGreaterThan(0);
  await selbst.click();
  await expect(marken).toHaveCount(vorher + 1);
  await page.locator('[data-fensterschicht] [data-plakat] [data-anmelden] button', { hasText: 'führt' }).first().click();
  await page.locator('[data-nennung]').getByRole('button', { name: 'Selbst führen' }).click();
  await expect(marken).toHaveCount(vorher + 2);
  await s.foto('mehrere-selbst-gefuehrt');
  // Zuerst die Starts im Feld, der Kampf zuletzt: Nach jedem gewerteten Lauf wartet gleich der nächste
  await page.locator('[data-nennung]', { hasText: 'selbst geführt' }).filter({ hasNotText: 'kampf' }).getByRole('button', { name: 'Antreten' }).first().click();
  for (let lauf = 0; lauf <= vorher + 1; lauf++) {
    await expect(page.locator('[data-minispiel-start]')).toBeEnabled({ timeout: 30_000 });
    await s.foto(`mehrere-selbst-lauf-${lauf + 1}`);
    await page.locator('[data-minispiel-start]').click();
    await page.locator('[data-ausstieg]').click();
    await page.locator('[data-aufgeben]').click();
  }
  await expect(page.locator('[data-startergebnis]').filter({ hasText: 'selbst geführt' })).toHaveCount(vorher + 2, { timeout: 30_000 });
});

// Vorführstände mit einem Start der Disziplin, einmal als Meisterschaft (Zwischenwertung bzw. ganzes Feld im Bild)
for (const [demo, disziplin] of [
  ['ausgebaut', 'schau'], ['schaumeisterschaft', 'schau'], ['zielschiessen', 'zielschiessen'], ['schiessmeisterschaft', 'zielschiessen'],
  ['lindwurm', 'rennen'], ['rennmeisterschaft', 'rennen'],
] as const) {
  test(`Dem Coach zuschauen (${demo}): Das gezeigte Ergebnis ist das gewertete`, async ({ page }) => {
    test.slow();
    const s = await neuerSpieler(page);
    await s.gehe(`/?demo=${demo}#/stadt?fenster=anschlagbrett`);
    await page.getByRole('button', { name: 'Personal führt', exact: true }).first().click();
    await page.locator('[data-nennungen] [data-zuschauen]').click();
    const spiel = page.locator(`[data-minispiel="${disziplin}"]`);
    await page.locator('[data-minispiel-start]').click();
    await expect(spiel.locator('[data-coach-fuehrt]')).toContainText('führt');
    // Eingaben des Zuschauers ändern nichts
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowUp');
    const weiter = page.locator('[data-finalring-start], [data-schau-beenden], [data-etappe-weiter], [data-schiess-beenden]');
    const ende = page.locator('[data-endwert]');
    await expect(async () => {
      if (await weiter.isVisible()) await weiter.click();
      expect(await ende.count()).toBe(1);
    }).toPass({ timeout: 200_000 });
    const gezeigt = (await ende.textContent())!.trim();
    await expect(page.locator('[data-startergebnis]').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-fensterschicht]')).toContainText(gezeigt);
  });
}

test('Kampfturnier: Anschlagbrett zur Kampfmeisterschaft, K.-o.-Baum über die Runden, Ergebnis und Spielplan', async ({ page }) => {
  // Kämpfe in Echtzeit dauern so lange, wie sie dauern
  test.slow();
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=turnier#/stadt?fenster=anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett im Vorführstand „turnier“');
  const plakat = '[data-fensterschicht] [data-plakat$="-kampf"]';
  pruefe((await s.zaehle(`${plakat} [data-turnierpraemie]`)) === 1, 'das Plakat nennt das K.-o.-Turnier und das Preisgeld');
  pruefe((await s.zaehle(`${plakat} [data-turniergegner]`)) === 1, 'das Plakat nennt den Viertelfinal-Gegner');
  pruefe((await s.zaehle(`${plakat} [data-setzplatz]`)) === 1, 'das Plakat nennt den Setzplatz');
  pruefe((await s.zaehle('[data-fensterschicht] [data-spielplan] [data-turniertag]')) === 1, 'Spielplan hebt den Turniertag hervor');
  await s.foto('97-turnier-anschlagbrett');

  pruefe(await s.klickeKnopf('Antreten'), 'Antreten (Kampfturnier)');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-turnier-ansicht="viertelfinale"]')`), 'vor dem Kampf erscheint der K.-o.-Baum für das Viertelfinale');
  pruefe((await s.zaehle('[data-fensterschicht] [data-turnierbaum] [data-turnier-runde]')) === 3, 'der Baum zeigt alle drei Runden (VF, HF, Finale)');
  await s.foto('97-turnier-baum');

  let runden = 0;
  for (let r = 0; r < 3; r++) {
    if ((await s.zaehle('[data-fensterschicht] [data-turnier-ansicht]')) === 0) break;
    runden++;
    await page.locator('[data-fensterschicht] button[data-turnier-weiter]').click();
    pruefe(await s.warteAuf(`!!document.querySelector('[data-lagetafel]')`), `Runde ${runden}: Einführung zeigt die Lage`);
    pruefe(await s.klickeKnopf('Kampf beginnen', 'button'), `Runde ${runden}: Kampf beginnen`);
    pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]') !== null`), `Runde ${runden}: Kampf läuft`);
    pruefe(
      await s.auswerten<boolean>(`(() => { const el = document.querySelector('[data-minispiel="kampf"]'); return el?.dataset.kampfart === 'ko' && el?.dataset.lpEigen !== undefined && el?.dataset.lpGegner !== undefined; })()`),
      `Runde ${runden}: K.-o.-Kampf zeigt LP-Leisten`,
    );
    if (runden === 1) {
      await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]')?.dataset.phase === 'kampf'`);
      await s.foto('97-turnier-kampf');
    }
    pruefe((await kaempfeEchtzeit(s, page)) >= 2, `Runde ${runden}: in Echtzeit gekämpft`);
    await s.warteAuf(
      `!!document.querySelector('[data-fensterschicht] [data-turnier-ansicht]')`
      + ` || !!document.querySelector('[data-fensterschicht] [data-startergebnis]')`
      + ` || / und du: (Verbunden|Seelenband)$/.test(document.querySelector('[data-fenstertitel]')?.textContent ?? '')`,
      30000,
    );
    const titelJetzt = await s.auswerten<string | null>(`document.querySelector('[data-fenstertitel]')?.textContent ?? null`);
    if (moment(titelJetzt)) {
      await new Jahr(s).bindungsmoment();
      break;
    }
    if (ergebnisTitel(titelJetzt)) break;
  }
  pruefe(runden >= 1 && runden <= 3, `zwischen einer und drei Turnierrunden gespielt (${runden})`);

  const titel = await s.warteAufFenster(ergebnisTitel);
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Kampfturnier: „${titel}“`);
  pruefe((await s.zaehle('[data-fensterschicht] [data-turnierbaum]')) === 1, 'das Ergebnis zeigt den fertigen K.-o.-Baum');
  await s.foto('97-turnier-ergebnis');

  pruefe(await s.klickeKnopf('Zum Anschlagbrett'), 'Ergebnis: zum Anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'zurück am Anschlagbrett');
  const turnierZeile = await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-spielplan] [data-turniertag]')?.textContent ?? ''`);
  pruefe(turnierZeile.includes('Sieger:'), `Spielplan nennt Turniersieger (${turnierZeile.replace(/\s+/g, ' ').trim()})`);
  await s.schliesseAlles();
});

test('Grauschwinge (K.-o.-Abenteuerprobe): Skelettdrache, LP-Leiste ohne Bänder und ohne Ringregel', async ({ page }) => {
  // Kämpfe in Echtzeit dauern so lange, wie sie dauern
  test.slow();
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=ausflug:D1');
  pruefe(await s.klickeKnopf('Selbst kämpfen', 'button'), 'Begegnung mit Grauschwinge: Selbst kämpfen');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-lagetafel]')`), 'Vorstellung der K.-o.-Kampfprobe gegen Grauschwinge');
  pruefe((await s.zaehle('[data-fensterschicht] [data-ringregel]')) === 0, 'Abenteuer-Kampfprobe zeigt keine Turnier-Ringregel');
  pruefe(await s.klickeKnopf('Kampf beginnen', 'button'), 'Kampf gegen Grauschwinge beginnen');
  pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]')?.dataset.phase === 'kampf'`), 'der Kampf gegen Grauschwinge beginnt nach dem Vorlauf');
  pruefe(
    await s.auswerten<boolean>(`(() => { const el = document.querySelector('[data-minispiel="kampf"]'); return el?.dataset.kampfart === 'ko' && Number(el?.dataset.lpEigen) > 0 && Number(el?.dataset.lpGegner) > 0; })()`),
    'Grauschwinge-Kampf nutzt K.-o.-Modus mit LP-Leisten',
  );
  await page.keyboard.press('ArrowRight');
  await s.warteAuf(`document.querySelector('[data-minispiel="kampf"]')?.dataset.haltungEigen === 'anlauf'`);
  await s.foto('98-grauschwinge-kampf');
  await kaempfeEchtzeit(s, page);
  await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-ausflug-ergebnis]') || !!document.querySelector('[data-fensterschicht] button')`);
  await s.foto('98-grauschwinge-nachher');
  await s.schliesseAlles();
});

test('Rivalen: Aushängeschild am Anschlagbrett und in der Rangliste, Dossier, Brief, Festtag austragen', async ({ page }, info) => {
  // Ein Minispiel in Echtzeit: Das Testlimit muss über dessen Notbremse liegen
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  // Vorführstand „rivalen“ (ADR 0027): Festtag im zweiten Jahr, Briefe der Rivalen in der Post
  await s.gehe('/?demo=rivalen#/stadt?fenster=anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett im Vorführstand „rivalen“');
  pruefe((await s.zaehle('[data-fensterschicht] [data-am-start] [data-aushaengeschild]')) > 0, 'ein Plakat nennt ein Aushängeschild am Start');
  // Rangliste des letzten Festtags: Dort lief ein Aushängeschild mit
  pruefe(await s.klickeKnopf('Letzte Ergebnisse'), 'Anschlagbrett → letzte Ergebnisse');
  pruefe(ergebnisTitel(await s.warteAufFenster(ergebnisTitel)), 'Ergebnisfenster des letzten Festtags');
  await s.auswerten(`document.querySelectorAll('[data-fensterschicht] details').forEach((d) => { d.open = true; })`);
  pruefe((await s.zaehle('[data-fensterschicht] [data-rangliste] button[data-aushaengeschild]')) > 0, 'in der Rangliste steht ein Aushängeschild');
  await s.foto('40-rivalen-rangliste');
  pruefe(await s.klickeSelektor('[data-fensterschicht] [data-rangliste] button[data-aushaengeschild]'), 'Klick auf das Aushängeschild');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-rivalenkarte]') !== null`), 'das Dossier öffnet sich');
  pruefe((await s.fensterText()).includes('Bilanz'), 'das Dossier zeigt die Bilanz');
  await s.foto('41-rivalen-dossier');
  await s.schliesseAlles();
  // Brief eines Rivalen: zeigt sein Aushängeschild und führt zum Dossier
  // neue Adresse (anderer Suchteil), damit die Seite neu lädt und das Fenster aus der Adresse öffnet
  await s.gehe('/?demo=rivalen&teil=brief#/kontor?fenster=brief:rivale');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-briefbild][data-aushaengeschild]') !== null`), 'Brief eines Rivalen mit seinem Aushängeschild');
  // gesiegelt mit dem Siegel seines Gestüts (ADR 0027, Nachtrag 2026-11-17), das Bild ist geladen
  pruefe(await s.warteAuf(`(() => {
    const brief = [...document.querySelectorAll('[data-fensterschicht] [data-briefsiegel]')][0];
    const bild = brief?.querySelector('img');
    const rivale = document.querySelector('[data-fensterschicht] [data-aushaengeschild]')?.getAttribute('data-aushaengeschild');
    return !!bild && bild.complete && bild.naturalWidth > 0 && brief.getAttribute('data-briefsiegel') === 'siegel-' + rivale
      && brief.querySelector('[data-siegel]')?.getAttribute('data-siegel') === 'siegel-' + rivale;
  })()`), 'Brief eines Rivalen mit dem Siegel seines Absenders');
  pruefe(await s.klickeKnopf('Dossier'), 'Brief → Dossier');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-rivalenkarte]') !== null`), 'Dossier aus dem Brief');
  await s.schliesseAlles();
  // Festtag austragen (der selbst geführte Start läuft im Testmodus)
  await s.gehe('/?demo=rivalen&teil=festtag#/stadt?fenster=anschlagbrett');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'zurück am Anschlagbrett');
  await s.setzeHash('#/stadt?test=gut');
  pruefe(await s.klickeKnopf('Antreten'), 'Antreten');
  let titel = await bisErgebnis(s, 180000);
  if (moment(titel)) {
    await new Jahr(s).bindungsmoment();
    titel = await bisErgebnis(s);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Festtag: „${titel}“`);
  await s.setzeHash('#/stadt');
  await s.schliesseAlles();
  // Vorstellungs-Szene der persönlichen Begegnung → Knopf ins Dossier
  await s.gehe('/?demo=rivalen&teil=vorstellung#/kontor?fenster=rivalenVorstellung:ammerland');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-rivalenvorstellung="ammerland"]') !== null`), 'Vorstellungs-Szene von Haus Ammerland öffnet sich');
  await s.foto('42-rivalen-vorstellung');
  pruefe(await s.klickeKnopf('Dossier ansehen'), 'Vorstellungs-Szene → Dossier ansehen');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-rivalenkarte="ammerland"]') !== null`), 'Dossier von Haus Ammerland aus Vorstellungs-Szene');
  await s.schliesseAlles();
});

test('Arbeitswand im Kontor: Pinnwand → Hinweis im Abenteuerbuch → zurück; Aktenschrank → Dossier (ADR 0030)', async ({ page }) => {
  const s = await neuerSpieler(page);
  // Vorführstand „kontor“: volle Pinnwand (alle Zettel neu), Aktenschrank mit einem Rivalen ohne Akte
  await s.gehe('/?demo=kontor#/kontor');
  pruefe(await s.raumBereit(), 'Kontor bereit');
  const zettel = await s.zaehle('[data-buehne] [data-id^="zettel-"]:not([data-id$="-neu"])');
  pruefe(zettel >= 6 && zettel <= 8, `sechs bis acht Zettel an der Pinnwand (${zettel})`);
  pruefe((await s.zaehle('[data-buehne] [data-id$="-neu"]')) > 0, 'neue Zettel tragen die rote Nadel');
  await s.foto('120-kontor-pinnwand');
  // ein Klick auf einen Zettel trifft die Pinnwand dahinter
  const p = await s.treffer('zettel-0', 'Pinnwand');
  pruefe(p !== null, 'über einem Zettel sagt die Statuszeile „Pinnwand“');
  await s.klickeBuehne(p![0], p![1]);
  pruefe((await s.warteAufFenster((t) => t === 'Pinnwand')) === 'Pinnwand', 'Klick öffnet die Übersicht');
  for (const g of ['hinweise', 'unterwegs', 'festtag', 'laufendes', 'zeitung']) {
    pruefe((await s.zaehle(`[data-fensterschicht] [data-pinnwand-gruppe="${g}"]`)) === 1, `Gruppe „${g}“`);
  }
  pruefe((await s.zaehle('[data-fensterschicht] [data-pinnwand-gruppe="auftraege"]')) === 0, 'ohne Aufträge keine leere Gruppe');
  pruefe((await s.zaehle('[data-fensterschicht] [data-neu]')) > 0, 'was neu war, bleibt im offenen Fenster markiert');
  await s.foto('121-pinnwand-uebersicht');
  // ein Hinweis führt ins Abenteuerbuch, Schließen zurück zur Pinnwand
  pruefe(await s.klickeSelektor('[data-fensterschicht] [data-pinnwand-eintrag="geruecht"]'), 'Hinweis anklicken');
  pruefe((await s.warteAufFenster((t) => t === 'Abenteuerbuch')) === 'Abenteuerbuch', 'Hinweis → Abenteuerbuch');
  await s.taste('Escape');
  pruefe((await s.warteAufFenster((t) => t === 'Pinnwand')) === 'Pinnwand', 'zurück zur Pinnwand');
  await s.taste('Escape');
  pruefe(await s.warteAuf(`document.querySelectorAll('[data-buehne] [data-id$="-neu"]').length === 0`), 'nach dem Ansehen trägt kein Zettel mehr die rote Nadel');
  // Aktenschrank über die Liste für Tastatur und Bildschirmleser, dann ein Dossier
  pruefe(await s.hotspot('Aktenschrank'), 'Hotspot „Aktenschrank“');
  pruefe((await s.warteAufFenster((t) => t === 'Aktenschrank')) === 'Aktenschrank', 'Aktenschrank öffnet sich');
  pruefe((await s.zaehle('[data-fensterschicht] [data-akte]')) >= 2, 'mindestens zwei Akten');
  pruefe((await s.zaehle('[data-fensterschicht] [data-akte-leer]')) === 1, 'ein Rivale hat noch keine Akte');
  await s.foto('122-aktenschrank');
  pruefe(await s.klickeKnopf('Dossier'), 'Akte → Dossier');
  pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-rivalenkarte]') !== null`), 'das Dossier öffnet sich');
  pruefe((await s.zaehle('[data-fensterschicht] [data-kartensiegel] [data-siegel]')) === 1, 'im Dossier das Siegel des Gestüts');
  await s.foto('123-dossier');
  pruefe(await s.klickeKnopf('Aktenschrank'), 'Dossier → zurück in den Aktenschrank');
  pruefe((await s.warteAufFenster((t) => t === 'Aktenschrank')) === 'Aktenschrank', 'wieder im Aktenschrank');
  await s.schliesseAlles();
});

test('Himmelsdrache: kaufen, anmelden, ein Flugrennen fliegen', async ({ page }, info) => {
  // Ein Minispiel in Echtzeit: Das Testlimit muss über dessen Notbremse liegen
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  // Vorführstand „himmelsdrache“ (ADR 0029): Ruf der seltenen Art, ein Himmelsdrache bei der Händlerin, Festtag
  await s.gehe('/?demo=himmelsdrache#/haendlerhof?fenster=haendler');
  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Drachenhändlerin')))?.startsWith('Drachenhändlerin'), 'Händlerin im Vorführstand „himmelsdrache“');
  pruefe((await s.zaehle('[data-fensterschicht] [data-angebot][data-art="himmelsdrache"]')) > 0, 'die Händlerin bietet einen Himmelsdrachen an');
  await s.foto('h1-himmelsdrache-haendlerin');
  pruefe(await s.klickeKnopf('Kaufen', '[data-fensterschicht] [data-angebot][data-art="himmelsdrache"] button'), 'Himmelsdrachen kaufen');
  pruefe((await s.warteAufMeldung('gehört jetzt zu deinem Gestüt')).includes('gehört jetzt zu deinem Gestüt'), 'Kauf gemeldet');
  pruefe((await s.zaehle('[data-fensterschicht] [data-angebot][data-art="himmelsdrache"]')) === 0, 'der Himmelsdrache steht nicht mehr im Angebot');
  await s.schliesseAlles();
  // Nennen: ein zweiter Himmelsdrache des Gestüts für das Dorfrennen, vom Personal geführt (dort fliegt auch Kaltfurts Aushängeschild)
  await s.setzeHash('#/stadt');
  await s.raumBereit();
  pruefe(await s.hotspot('Anschlagbrett'), 'Anschlagbrett über die Hotspot-Liste');
  pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett');
  await page.locator('[data-fensterschicht] [data-disziplin-reiter="rennen"]').click();
  const plakat = '[data-fensterschicht] [data-plakat="dorf-rennen"]';
  const gewaehlt = await s.auswerten<boolean>(`(() => {
    const e = document.querySelector(${JSON.stringify(`${plakat} select`)});
    const o = e && [...e.options].find((x) => x.textContent.includes('Himmelsdrache') && !x.textContent.includes('geht nicht'));
    if (!o) return false;
    e.value = o.value;
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  pruefe(gewaehlt, 'am Plakat des Dorfrennens einen weiteren Himmelsdrachen wählen');
  pruefe(await s.warteAuf(`(document.querySelector(${JSON.stringify(`${plakat} [data-startet]`)})?.textContent ?? '').includes('Flugrennen')`), 'das Plakat sagt: Er startet im Flugrennen');
  pruefe(await s.klickeKnopf('führt', `${plakat} button`), 'Himmelsdrachen anmelden (Personal)');
  pruefe(await s.warteAuf(`document.querySelectorAll(${JSON.stringify(`${plakat} p`)}).length > 0 && [...document.querySelectorAll(${JSON.stringify(`${plakat} p`)})].some((p) => p.textContent.includes('angemeldet'))`), 'angemeldet am Plakat');
  await s.foto('h2-himmelsdrache-anschlagbrett');
  // Austragen: Die Stute fliegt selbst geführt (Testmodus), der zweite läuft mit dem Personal
  await s.setzeHash('#/stadt?test=gut');
  pruefe(await s.klickeKnopf('Antreten'), 'Antreten');
  pruefe(await s.warteAuf(`document.querySelector('[data-minispiel="rennen"]') !== null`), 'Minispiel Rennen läuft');
  let titel = await bisErgebnis(s, 180000);
  if (moment(titel)) {
    await new Jahr(s).bindungsmoment();
    titel = await bisErgebnis(s);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Flugrennen: „${titel}“`);
  await s.foto('h3-himmelsdrache-ergebnis');
  await s.setzeHash('#/stadt');
  await s.schliesseAlles();
});

test('Titelschild: öffnet per Klick und Tastatur den Ausbau des Raums; ohne Ausbau bloßes Schild', async ({ page }) => {
  const s = await neuerSpieler(page);
  const schild = page.locator('[data-buehne-titel]');
  const titel = page.locator('[data-fensterschicht] [data-fenstertitel]');
  await s.gehe('/?demo=ausgebaut#/stall');
  pruefe(await s.raumBereit(), 'Stall betreten');
  const knopf = page.getByRole('button', { name: /stall – Ausbau ansehen$/ });
  await knopf.hover();
  await expect(page.locator('[data-statuszeile]')).toHaveText(/stall – Ausbau ansehen$/);
  // Das Schild fängt den Klick: genau ein Fenster, nichts von dahinter
  await knopf.click();
  await expect(titel).toHaveText('Bauplan: Stall');
  await s.taste('Escape');
  await expect(titel).toHaveCount(0);
  await expect(schild).toBeFocused();

  for (const [raum, name] of [['bruthaus', 'Bruthaus'], ['labor', 'Labor'], ['kontor', 'Kontor']] as const) {
    await s.setzeHash(`#/${raum}`);
    pruefe(await s.raumBereit(), `${name} betreten`);
    // mit Tab vom letzten Ding im Raum auf das Schild
    await page.locator('[data-buehne-hotspots] button').last().focus();
    await s.taste('Tab');
    await expect(schild).toBeFocused();
    await expect(page.locator('[data-statuszeile]')).toHaveText(/ – Ausbau ansehen$/);
    await s.taste('Enter');
    await expect(titel).toHaveText(`Bauplan: ${name}`);
    await s.taste('Escape');
    await expect(titel).toHaveCount(0);
    await expect(schild).toBeFocused();
  }

  for (const raum of ['hof', 'stadt', 'box/D3', 'trophaeenzimmer']) {
    await s.setzeHash(`#/${raum}`);
    pruefe(await s.raumBereit(), `${raum} betreten`);
    await expect(schild).toBeVisible();
    pruefe((await s.zaehle('button[data-buehne-titel]')) === 0, `${raum}: Das Schild ist kein Knopf`);
  }
});

test('Trainingsplatz: Anlage bauen, Lehrauftrag, Technik gelernt', async ({ page }) => {
  const s = await neuerSpieler(page);
  const j = new Jahr(s);
  // Vorführstand „ausgebaut“: Flugjockey Wendel ist angestellt, der Trainingsplatz noch nicht gebaut
  await s.gehe('/?demo=ausgebaut&gold=20000#/kontor?fenster=bauplaene');
  pruefe((await s.warteAufFenster((t) => t === 'Baupläne')) === 'Baupläne', 'Baupläne am Bautisch');
  pruefe((await s.zaehle('[data-fensterschicht] [data-bau-gruppe="trainingsplatz"] [data-bauplan]')) === 4, 'vier Anlagen in der Gruppe Trainingsplatz');
  for (const stufe of [1, 2]) {
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-bauplan="flugparcours"] [data-ausbauen] button'), `Flugparcours Stufe ${stufe} bauen`);
    await s.warteAufMeldung('Fertig');
  }
  await s.schliesseAlles();

  await s.setzeHash('#/trainingsplatz');
  pruefe(await s.raumBereit(), 'Trainingsplatz betreten');
  pruefe(await s.hotspot('Flugjockey Wendel'), 'Wendel steht am Flugparcours');
  pruefe((await s.warteAufFenster((t) => t === 'Lehrauftrag')) === 'Lehrauftrag', 'Klick auf den Coach öffnet den Lehrauftrag');
  pruefe(await s.klickeKnopf('Lehrauftrag geben'), 'Lehrauftrag geben');
  pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-lehrauftrag="laeuft"]')`), 'der Lehrauftrag läuft');
  const [drache, technik] = await s.auswerten<[string, string]>(`(() => { const x = document.querySelector('[data-lehrauftrag="laeuft"]'); return [x.dataset.drache, x.querySelector('h3').childNodes[0].textContent.trim()]; })()`);
  await s.foto('90-trainingsplatz-lehrauftrag');

  // eine Jahreszeit lang Woche für Woche weiter, bis der Lehrauftrag durch ist; der Steckbrief nennt erst die gelernte
  // Meistertechnik (während des Lehrauftrags ist ihr Fortschritt 0)
  const steckbriefNenntTechnik = async (): Promise<boolean> => {
    await s.schliesseAlles();
    await s.setzeHash(`#/box/${drache}`);
    await s.raumBereit();
    await s.hotspot('Steckbrief von');
    await s.warteAufFenster((t) => t !== null);
    await s.klickeKnopf('Laufbahn', '[data-fensterschicht] [role="tab"]');
    const ja = /Techniken/.test(await s.fensterText()) && (await s.fensterText()).includes(technik);
    return ja;
  };
  let gelernt = false;
  for (let i = 0; i < 9 && !gelernt; i++) {
    await j.weiter(true);
    gelernt = await steckbriefNenntTechnik();
  }
  pruefe(gelernt, `${drache} beherrscht ${technik}`);
  await s.foto('91-trainingsplatz-meistertechnik-gelernt');
  await s.setzeHash(`#/box/${drache}`);
  await s.schliesseAlles();
});

/** Mitte eines Elements auf dem Bildschirm. */
async function mitte(page: Page, selektor: string): Promise<[number, number]> {
  // Einträge der Leiste rollt der Spieler in Sicht (die Liste scrollt); Dinge im Raum nicht (der Blick ist eingestellt)
  // (nur die Liste rollen: scrollIntoView verschöbe auch die Bühne, die nicht rollen soll)
  if (selektor.startsWith('[data-tz-leiste] ')) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const liste = el?.closest('[data-tz-liste]');
      if (el && liste) liste.scrollTop += el.getBoundingClientRect().top - liste.getBoundingClientRect().top - 8;
    }, selektor);
  }
  const r = await page.locator(selektor).first().boundingBox();
  if (!r) throw new Error(`nicht sichtbar: ${selektor}`);
  return [r.x + r.width / 2, r.y + r.height / 2];
}

/**
 * Zieht wie ein Spieler mit der Maus: drücken, in vielen kleinen Schritten bewegen, loslassen. `mittendrin` läuft vor
 * dem Loslassen (Foto, Prüfung des Zwischenzustands). Kein synthetisches Drag-Ereignis: Es zählt, was die App aus
 * echten Zeigerbewegungen macht.
 */
async function zieheMitMaus(page: Page, von: string, nach: string, mittendrin?: () => Promise<void>): Promise<void> {
  const [ax, ay] = await mitte(page, von);
  const [zx, zy] = await mitte(page, nach);
  await page.mouse.move(ax, ay);
  await page.mouse.down();
  for (let i = 1; i <= 24; i++) await page.mouse.move(ax + ((zx - ax) * i) / 24, ay + ((zy - ay) * i) / 24);
  await mittendrin?.();
  await page.mouse.up();
}

/** Zieht mit dem Finger: echte Berührungsereignisse über das Chrome-Protokoll (nur Chromium; Playwright kann kein Wischen). */
async function zieheMitFinger(page: Page, von: string, nach: string): Promise<void> {
  const [ax, ay] = await mitte(page, von);
  const [zx, zy] = await mitte(page, nach);
  const cdp = await page.context().newCDPSession(page);
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await finger('touchStart', ax, ay);
  for (let i = 1; i <= 24; i++) await finger('touchMove', ax + ((zx - ax) * i) / 24, ay + ((zy - ay) * i) / 24);
  await finger('touchEnd', zx, zy);
  await cdp.detach();
}

/**
 * Ein Ding im Raum über die Tastatur öffnen: die Liste „Dinge im Raum“ der Bühne (Tab, Eingabe). Im Trophäenzimmer
 * fängt die Einlage Klicks auf Möbel ab (freie Plätze, Leisten); der Weg in die Fenster ist die Tastatur.
 */
async function perTastatur(s: Spieler, name: RegExp): Promise<boolean> {
  const knopf = s.page.getByRole('navigation', { name: /Dinge im Raum/ }).getByRole('button', { name });
  if ((await knopf.count()) === 0) return false;
  await knopf.first().focus();
  await s.taste('Enter');
  return true;
}

test('Trophäenzimmer: Pokal ansehen; im Modus Umräumen ziehen (Maus, Finger), antippen, umhängen; Einräumen mit Tastatur; Erinnerung aufhängen und abnehmen', async ({ page, browserName }) => {
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=trophaeenzimmer#/kontor?blick=1');
  pruefe(await s.raumBereit(), 'Kontor bereit');
  pruefe(await s.hotspot('Tür ins Trophäenzimmer'), 'Tür im Kontor');
  pruefe(await s.warteAuf(`(${RAUM_DER_ADRESSE}) === 'trophaeenzimmer'`), 'im Trophäenzimmer');
  pruefe(await s.raumBereit(), 'Trophäenzimmer bereit');
  await s.foto('95-trophaeenzimmer');
  const einlage = '[data-tz-einlage]';
  const griff = (k: string) => `${einlage} [data-griff="${k}"]`;
  const blick = async (taste: 'ArrowLeft' | 'ArrowRight', mal: number) => {
    for (let i = 0; i < mal; i++) await s.taste(taste);
    await s.ruhe();
  };

  await test.step('Ohne „Umräumen“ ist ein Klick auf ein Pokal eine Frage: wann, wo, mit welchem Drachen (Spieltest 2, Nr. 25)', async () => {
    await blick('ArrowLeft', 4);
    pruefe((await s.zaehle(`${einlage}[data-tz-modus="ansehen"]`)) === 1, 'Ansehen ist die Vorgabe');
    pruefe((await s.zaehle(`${einlage} [data-ablage]`)) === 0, 'ohne Umräumen keine Plätze und keine Ablagen');
    const pokal = await s.auswerten<string>(`[...document.querySelectorAll('${einlage} [data-griff^="trophaee:"]')].find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; })?.dataset.griff ?? ''`);
    pruefe(pokal !== '', 'ein Pokal ist im Blick');
    pruefe(await s.klickeSelektor(griff(pokal)), 'Pokal anklicken');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-stueck-gross]')`), 'das Stück groß mit seiner Geschichte');
    pruefe((await s.zaehle('[data-fensterschicht] [data-gewinn]')) > 0, 'mindestens ein Gewinn mit Datum und Veranstaltung');
    await s.foto('94-trophaeenzimmer-pokal-info');
    await s.schliesseAlles();
    pruefe(await s.klickeSelektor(`${einlage} [data-tz-bearbeiten]`), 'Umräumen einschalten');
    pruefe(await s.warteAuf(`!!document.querySelector('${einlage}[data-tz-modus="umraeumen"]')`), 'Modus Umräumen');
  });

  await test.step('Freie Plätze zeigen sich erst beim Zeigen', async () => {
    pruefe((await s.zaehle(`${einlage} [data-sichtbar]`)) === 0, 'ohne Zeigen ist kein Platz zu sehen');
    // ein freier Platz im Schrank (welcher frei ist, hängt an der Automatik)
    const [x, y] = await mitte(page, `${einlage} [data-ablage^="raster:pokalschrank:"][data-frei]`);
    await page.mouse.move(x, y);
    pruefe(await s.warteAuf(`document.querySelectorAll('${einlage} [data-ablage^="raster:pokalschrank"][data-sichtbar]').length > 0`), 'beim Zeigen auf den Schrank: seine freien Plätze');
    await s.foto('95b-trophaeenzimmer-zeigen');
    await page.mouse.move(5, 5);
  });

  await test.step('Aus der Leiste der Truhe in die Vitrine ziehen (Maus, viele Schritte)', async () => {
    await blick('ArrowRight', 7);
    pruefe(await s.klickeSelektor(`${einlage} [data-ablage="truhe"]`), 'Truhe anklicken');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-tz-leiste="truhe"]')`), 'Leiste der Truhe offen');
    await zieheMitMaus(page, '[data-tz-leiste] [data-eintrag="fundstueck:nebelkrone"]', `${einlage} [data-ablage="raster:vitrine:3,1"]`, async () => {
      pruefe((await s.zaehle('[data-tz-ziehbild]')) === 1, 'beim Ziehen: das Stück hängt am Zeiger');
      pruefe((await s.zaehle(`${einlage} [data-ablage^="raster:vitrine"][data-moeglich]`)) > 0, 'beim Ziehen: mögliche Plätze in der Vitrine');
      pruefe((await s.zaehle(`${einlage} [data-ziel]`)) > 0, 'beim Ziehen: der Umriss am Ziel');
      await s.foto('96-trophaeenzimmer-ziehen');
    });
    pruefe(await s.warteAuf(`!!document.querySelector('${griff('fundstueck:nebelkrone')}')`), 'die Krone steht in der Vitrine');
    pruefe((await s.zaehle('[data-tz-leiste] [data-eintrag="fundstueck:nebelkrone"]')) === 0, 'und nicht mehr in der Truhe');
  });

  await test.step('Im Raum umstellen: von der Vitrine auf einen Ehrenplatz, dann zurück in die Truhe', async () => {
    await blick('ArrowLeft', 3);
    await zieheMitMaus(page, griff('fundstueck:nebelkrone'), `${einlage} [data-ablage="ehrenplatz:1"]`);
    pruefe(await s.warteAuf(`document.querySelector('${einlage} [data-ablage="ehrenplatz:1"]')?.dataset.frei === undefined`), 'die Krone steht auf dem Ehrenplatz');
    await s.foto('97-trophaeenzimmer-ehrenplatz');
    await zieheMitMaus(page, griff('fundstueck:nebelkrone'), '[data-tz-leiste="truhe"]');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-tz-leiste] [data-eintrag="fundstueck:nebelkrone"]')`), 'zurück in der Truhe');
  });

  await test.step('Antippen und Antippen: Stück in der Leiste wählen, dann einen möglichen Platz', async () => {
    pruefe(await s.klickeSelektor('[data-tz-leiste] [data-eintrag="fundstueck:holzdrache"]'), 'Holzdrache wählen');
    pruefe(await s.warteAuf(`!!document.querySelector('${einlage} [data-ablage="ehrenplatz:1"][data-moeglich]')`), 'mögliche Plätze sichtbar');
    pruefe(await s.klickeSelektor(`${einlage} [data-ablage="ehrenplatz:1"]`), 'Ehrenplatz antippen');
    pruefe(await s.warteAuf(`!!document.querySelector('${griff('fundstueck:holzdrache')}')`), 'der Holzdrache steht auf dem Ehrenplatz');
  });

  if (browserName === 'chromium') {
    await test.step('Mit dem Finger ziehen (Berührung): Holzdrache zurück in die Truhe', async () => {
      await zieheMitFinger(page, griff('fundstueck:holzdrache'), '[data-tz-leiste="truhe"]');
      pruefe(await s.warteAuf(`!!document.querySelector('[data-tz-leiste] [data-eintrag="fundstueck:holzdrache"]')`), 'mit dem Finger in die Truhe gezogen');
    });
  }

  await test.step('Eine Erinnerung im Raum umhängen', async () => {
    await blick('ArrowRight', 3);
    const von = await s.auswerten<string>(`[...document.querySelectorAll('${einlage} [data-griff^="bildnis:"]')][0]?.dataset.griff ?? ''`);
    pruefe(von !== '', 'ein Bildnis hängt');
    await zieheMitMaus(page, griff(von), `${einlage} [data-ablage="rahmen:1"]`);
    pruefe(await s.warteAuf(`document.querySelector('${einlage} [data-ablage="rahmen:1"]')?.dataset.frei === undefined`), 'umgehängt in den zweiten Rahmen');
    await s.taste('Escape');
  });

  await test.step('Einräumen-Fenster: mit der Tastatur aufstellen, mit der Maus ziehen', async () => {
    pruefe(await perTastatur(s, /^Vitrine/), 'Vitrine über die Tastatur öffnen');
    pruefe((await s.warteAufFenster((t) => t === 'Vitrine')) === 'Vitrine', 'Einräumen der Vitrine offen');
    const horn = (ort: string) => `[data-fensterschicht] [data-stueck="fundstueck:wilddrachenhorn"][data-ort="${ort}"]`;
    const lage = (l: string) => s.warteAuf(`document.querySelector(${JSON.stringify(horn('raster'))})?.dataset.lage === '${l}'`);
    await page.focus(horn('lager'));
    await s.taste('Enter');
    pruefe(await s.warteAuf(`!!document.activeElement?.dataset.platz`), 'Fokus auf dem ersten möglichen Platz');
    await s.taste('Enter');
    pruefe(await s.warteAuf(`!!document.querySelector(${JSON.stringify(horn('raster'))})`), 'mit der Tastatur aufgestellt');
    // im Fenster mit der Maus ziehen (Zeigerereignisse, nicht HTML-Drag-and-Drop)
    await zieheMitMaus(page, horn('raster'), '[data-fensterschicht] [data-platz="3,1"]');
    pruefe(await lage('3,1'), 'im Fenster gezogen');
    await zieheMitMaus(page, horn('raster'), '[data-fensterschicht] [data-lager]');
    pruefe(await s.warteAuf(`!!document.querySelector(${JSON.stringify(horn('lager'))})`), 'zurück in die Truhe gezogen');
    await s.schliesseAlles();
  });

  await test.step('Pokalschrank von selbst einräumen erst nach Rückfrage', async () => {
    await blick('ArrowLeft', 12);
    pruefe(await perTastatur(s, /^Pokalschrank/), 'Pokalschrank über die Tastatur öffnen');
    pruefe((await s.warteAufFenster((t) => t === 'Pokalschrank')) === 'Pokalschrank', 'Einräumen des Pokalschranks offen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-von-selbst]'), 'Von selbst einräumen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-rueckfrage]')`), 'Rückfrage erscheint');
    pruefe(await s.klickeKnopf('Von selbst einräumen'), 'Rückfrage bestätigen');
    pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-von-selbst]')?.disabled === true`), 'jetzt von selbst eingeräumt');
    await s.schliesseAlles();
  });

  await test.step('Schubladenschrank: aufhängen, groß ansehen, abnehmen', async () => {
    await blick('ArrowRight', 12);
    pruefe(await perTastatur(s, /^Schubladenschrank/), 'Schubladenschrank über die Tastatur öffnen');
    pruefe((await s.warteAufFenster((t) => t === 'Schubladenschrank')) === 'Schubladenschrank', 'Schubladenschrank offen');
    const platz = await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-rahmen][data-gewaehlt]')?.dataset.rahmen ?? ''`);
    pruefe(platz !== '' && (await s.zaehle(`[data-fensterschicht] [data-rahmen="${platz}"][data-belegt]`)) === 0, 'ein freier Rahmen ist gewählt');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-erinnerung] button:not([disabled])'), 'aufhängen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-rahmen="${platz}"][data-belegt]')`), 'der Rahmen ist belegt');
    await s.foto('98-trophaeenzimmer-schubladenschrank');
    pruefe(await s.klickeSelektor(`[data-fensterschicht] [data-rahmen="${platz}"]`), 'den belegten Rahmen wählen');
    pruefe(await s.klickeKnopf('Ansehen'), 'die neue Erinnerung groß ansehen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-erinnerung-gross]')`), 'Erinnerung groß');
    pruefe(await s.klickeKnopf('Abnehmen'), 'abnehmen');
    pruefe(await s.warteAuf(`!document.querySelector('[data-fensterschicht] [data-erinnerung-gross]')`), 'Fenster der Erinnerung geschlossen');
    pruefe(await s.warteAuf(`!document.querySelector('[data-fensterschicht] [data-rahmen="${platz}"][data-belegt]')`), 'der Rahmen ist wieder leer');
    await s.schliesseAlles();
  });
});

/**
 * Karte lesen wie ein Spieler: die Felder und die Hinweise, wie sie auf dem Bildschirm stehen (Haken am Raster und an
 * den Hinweisen), keine Lage des Schatzes. Liefert die Felder, die zu allen Hinweisen passen und nicht gestrichen sind,
 * und ein Feld, das nicht passt (für den falschen Versuch).
 */
async function liesKarte(s: Spieler): Promise<{ passend: string[]; falsch: string | null; zeiger: string }> {
  return s.auswerten(`(() => {
    const feld = (n) => ({ spalte: n.charCodeAt(0) - 65, zeile: Number(n.slice(1)) - 1 });
    const felder = [...document.querySelectorAll('[data-minispiel="kartelesen"] [data-feld]')].map((el) => ({
      name: el.dataset.feld, ...feld(el.dataset.feld), gelaende: el.dataset.gelaende, landmarke: el.dataset.landmarke !== undefined,
      gestrichen: el.dataset.ausgeschlossen !== undefined,
    }));
    const hinweise = [...document.querySelectorAll('[data-minispiel="kartelesen"] [data-hinweis-art]')].map((el) => ({ ...JSON.parse(el.dataset.hinweisArt), bei: el.dataset.bei ? feld(el.dataset.bei) : null }));
    const RICHTUNG = { nord: [0, -1], sued: [0, 1], ost: [1, 0], west: [-1, 0] };
    const passt = (f, h) => {
      if (h.art === 'gelaende') return f.gelaende === h.gelaende;
      if (h.art === 'nahe') return Math.max(Math.abs(f.spalte - h.bei.spalte), Math.abs(f.zeile - h.bei.zeile)) === 1;
      const [ds, dz] = RICHTUNG[h.richtung];
      return dz !== 0 ? Math.sign(f.zeile - h.bei.zeile) === dz : Math.sign(f.spalte - h.bei.spalte) === ds;
    };
    const grabbar = felder.filter((f) => !f.landmarke && !f.gestrichen);
    const passend = grabbar.filter((f) => hinweise.every((h) => passt(f, h))).map((f) => f.name);
    const falsch = grabbar.find((f) => !hinweise.every((h) => passt(f, h)))?.name ?? null;
    const zeiger = document.querySelector('[data-minispiel="kartelesen"] [data-zeiger]')?.dataset.feld ?? '';
    return { passend, falsch, zeiger };
  })()`);
}

test('Abenteuer: Schatzsuche vom Gerücht bis in die Vitrine, mit „Karte lesen“ daneben und richtig', async ({ page }, info) => {
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=proben#/kontor');
  pruefe(await s.raumBereit(), 'Kontor bereit');

  // Der Vorführstand wird nicht gespeichert: Alles geht ohne neues Laden der Seite, über Raum und Hotspots
  // `geruecht`: über „Gerücht nachgehen“ (Spieltest 2, Nr. 31) statt „Aufbrechen“. Funkel (D3) geht, denn für ihn
  // ist die Ranken-Probe allein „machbar“ und gelingt (für Rauchfang „schwer“; seit ADR 0045 alle Ranken ab Ring 6, vier Schüsse).
  const ausflugZuDenRuinen = async (geruecht = false): Promise<void> => {
    await s.setzeHash('#/box/D3');
    pruefe(await s.hotspot('– Zuwendung'), 'Zuwendung über den Drachen in der Box');
    pruefe(await s.klickeKnopf('Ziel wählen'), 'Reisekarte öffnen');
    if (geruecht) pruefe(await s.klickeSelektor('[data-fensterschicht] [data-geruecht-spur="ruinen"] button:has-text("Gerücht nachgehen")'), 'dem Gerücht in den Ruinen nachgehen');
    else pruefe(await s.klickeSelektor('[data-fensterschicht] li:has-text("Ruinen") button:has-text("Aufbrechen")'), 'zu den Ruinen aufbrechen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-ausflug-wahl]')`), 'Szene mit Wahl');
  };
  const seiteRuinen = async (): Promise<string> => {
    await s.taste('e');
    pruefe((await s.warteAufFenster((t) => t === 'Abenteuerbuch')) === 'Abenteuerbuch', 'Abenteuerbuch mit Taste E');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ziel="ruinen"]'), 'Seite der Ruinen');
    const text = await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-abenteuer-seite="ruinen"]')?.textContent ?? ''`);
    await s.schliesseAlles();
    return text;
  };

  await test.step('Gerücht im Abenteuerbuch', async () => {
    const text = await seiteRuinen();
    pruefe(text.includes('Der Helm des Drachenreiters') && text.includes('Gerücht'), 'Schatzsuche als Gerücht bekannt');
    await s.foto('a1-abenteuerbuch-geruecht');
  });

  await test.step('Schritt 1: dem Gerücht nachgehen; Burgkeller, der Drache brennt die Ranken allein weg', async () => {
    await ausflugZuDenRuinen(true);
    pruefe(await s.warteAufText('Der Burgkeller'), 'Szene „Der Burgkeller“');
    pruefe((await s.zaehle('[data-fensterschicht] [data-wahl-probe="0"][data-probe-art="zielschiessen"]')) === 1, 'Wahl mit Probe im Zielschießen');
    pruefe((await s.zaehle('[data-fensterschicht] [data-einschaetzung]')) === 1, 'Einschätzung allein steht dabei');
    await s.foto('a2-ausflug-probe');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-wahl-probe="0"] [data-allein]'), 'Allein versuchen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-probe-ergebnis]')`), 'Ausgang der Probe im Tagesbericht');
    const gelungen = await s.zaehle('[data-fensterschicht] [data-probe-ergebnis="gelungen"]');
    pruefe(gelungen === 1, 'die Probe gelingt allein (Einschätzung leicht)');
    pruefe(await s.warteAufText('Plan der Burg'), 'Plan der Burg gefunden');
    // Ausklang am selben Tag (K9): Text des Gelingens, danach endet der Tag
    // Esc tut im Tagesbericht dasselbe wie „Weiter“: Die Folgeszene geht nicht verloren
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'der Tag geht weiter');
    await s.taste('Escape');
    pruefe(await s.warteAufText('Im Burghof'), 'Ausklang „Im Burghof“');
    pruefe(await s.warteAufText('kleines Kreuz'), 'Ausklang nach gelungener Probe');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Heimkehren")'), 'Heimkehren');
    pruefe((await s.zaehle('[data-fensterschicht] [data-folgeszene]')) === 0, 'Tag endet nach dem Ausklang');
    await s.schliesseAlles();
    pruefe((await seiteRuinen()).includes('Dafür fehlt mir noch: Spaten'), 'das Buch nennt den fehlenden Spaten');
  });

  await test.step('Ausrüstung kaufen: Spaten beim Krämer', async () => {
    await s.setzeHash('#/stadt?blick=1');
    pruefe(await s.raumBereit(), 'Stadt bereit');
    pruefe(await s.hotspot('Krämer Kaspar'), 'Krämer ansprechen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-gegenstand="spaten"] button'), 'Spaten kaufen');
    pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-gegenstand="spaten"]')?.dataset.besessen !== undefined`), 'Spaten im Besitz');
    await s.foto('a3-kraemer-ausruestung');
    await s.schliesseAlles();
  });

  await test.step('Grabung: daneben gegraben, die Szene bleibt offen', async () => {
    await ausflugZuDenRuinen();
    pruefe(await s.warteAufText('Im Burggraben'), 'Szene „Im Burggraben“');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-wahl-probe="0"] button:has-text("Selbst lesen")'), 'Selbst lesen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-minispiel="kartelesen"] [role="grid"]')`), 'Karte offen');
    const k = await liesKarte(s);
    pruefe(k.passend.length === 1, `die Hinweise lassen genau eine Stelle (${k.passend.join(', ')})`);
    pruefe(k.falsch !== null, 'es gibt eine Stelle, die nicht passt');
    // mit der Maus: Feld anklicken, „Hier graben“
    pruefe(await s.klickeSelektor(`[data-minispiel="kartelesen"] [data-feld="${k.falsch}"]`), 'falsches Feld wählen');
    pruefe(await s.klickeKnopf('Hier graben'), 'graben');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-probe-ergebnis="misslungen"]')`), 'Karte lesen misslungen');
    pruefe((await s.zaehle('[data-fensterschicht] [data-nochmal]')) === 1, 'der Bericht sagt, dass es wieder geht');
    await s.foto('a4-karte-lesen-daneben');
    // Auch nach der misslungenen Grabung klingt der Tag aus; erst danach ist ein neuer Ausflug möglich
    // Auch ein Klick neben den Tagesbericht führt weiter
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'der Tag geht weiter');
    await s.klickeDaneben();
    pruefe(await s.warteAufText('Am Rand des Grabens'), 'Ausklang „Am Rand des Grabens“');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Den Heimweg antreten")'), 'Den Heimweg antreten');
    await s.schliesseAlles();
    const text = await seiteRuinen();
    pruefe(text.includes('auf der Spur') && text.includes('Ich vermute, die Spur führt weiter: Ruinen') && !text.includes('Gehoben'), 'die Schatzsuche ist noch offen');
  });

  await test.step('Grabung mit der Tastatur: Pfeile, Leertaste streicht durch, Eingabe gräbt', async () => {
    await ausflugZuDenRuinen();
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-wahl-probe="0"] button:has-text("Selbst lesen")'), 'Selbst lesen');
    pruefe(await s.warteAuf(`document.activeElement?.getAttribute('role') === 'grid'`), 'das Raster hat den Fokus');
    const k = await liesKarte(s);
    pruefe(k.passend.length === 1, 'eine Stelle passt');
    const ziel = k.passend[0]!;
    // erst ein Feld durchstreichen, das nicht passt (Notiz), dann zum Ziel
    const geh = async (von: string, nach: string): Promise<void> => {
      const dx = nach.charCodeAt(0) - von.charCodeAt(0);
      const dy = Number(nach.slice(1)) - Number(von.slice(1));
      for (let i = 0; i < Math.abs(dx); i++) await s.taste(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      for (let i = 0; i < Math.abs(dy); i++) await s.taste(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    };
    if (k.falsch) {
      await geh(k.zeiger, k.falsch);
      await s.taste(' ');
      pruefe((await s.zaehle(`[data-minispiel="kartelesen"] [data-feld="${k.falsch}"][data-notiert]`)) === 1, 'Leertaste streicht durch');
      await geh(k.falsch, ziel);
    } else {
      await geh(k.zeiger, ziel);
    }
    pruefe((await liesKarte(s)).zeiger === ziel, `Zeiger auf ${ziel}`);
    await s.foto('a5-karte-lesen-tastatur');
    await s.taste('Enter');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-probe-ergebnis="gelungen"]')`), 'Karte lesen gelungen');
    // Schlussstation am selben Tag (C3): Sie bringt den Helm.
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'Folgeszene nach der Grabung');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'weiter zum Helm im Graben');
    pruefe(await s.warteAufText('Der Helm im Graben'), 'Szene „Der Helm im Graben“');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Den Rost abreiben")'), 'Den Rost abreiben');
    pruefe(await s.warteAufText('Helm des letzten Drachenreiters'), 'der Helm ist gehoben');
    await s.foto('a6-schatz-gehoben');
    await s.schliesseAlles();
    pruefe((await seiteRuinen()).includes('Gehoben'), 'das Buch nennt den Schatz');
  });

  await test.step('Wandkarte: Kreuz bei den Ruinen, Klick führt ins Buch', async () => {
    await s.setzeHash('#/kontor');
    pruefe(await s.raumBereit(), 'Kontor bereit');
    pruefe(await s.hotspot('Wandkarte'), 'Wandkarte anklicken');
    pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-karte-ziel="ruinen"]')?.dataset.ansicht === 'abgeschlossen'`), 'Ruinen mit gehobenem Schatz');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-karte-ziel="ruinen"]'), 'Ziel anklicken');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-karte-aktion="ruinen"]')`), 'Aktionszeile für Ruinen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-karte-buch]'), 'Im Buch lesen anklicken');
    pruefe((await s.warteAufFenster((t) => t === 'Abenteuerbuch')) === 'Abenteuerbuch', 'Abenteuerbuch bei den Ruinen');
    await s.schliesseAlles();
  });

  await test.step('Der Schatz steht von selbst in der Vitrine', async () => {
    await s.setzeHash('#/trophaeenzimmer');
    pruefe(await s.raumBereit(), 'Trophäenzimmer bereit');
    pruefe(await perTastatur(s, /^Vitrine/), 'Vitrine über die Tastatur öffnen');
    const helm = (ort: string) => `[data-fensterschicht] [data-stueck="fundstueck:reiterhelm"][data-ort="${ort}"]`;
    pruefe(await s.warteAuf(`!!document.querySelector(${JSON.stringify(helm('raster'))})`), 'Helm in der Vitrine');
    await s.foto('a7-vitrine-helm');
    await s.schliesseAlles();
  });
});

/**
 * Werkbank und Expeditionen (ADR 0025) im Vorführstand `expedition`: Rauchfang (D1) ist zu den Kristallhöhlen
 * unterwegs, der Granat wartet auf die Esse, der Himmelsgletscher braucht das Fernrohr.
 */
test('Werkbank und Expedition: Rezept fertigen, planen, aufbrechen, Brief von unterwegs, Rückkehr, Buch', async ({ page }, info) => {
  test.setTimeout(info.timeout * 4);
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=expedition#/labor');
  pruefe(await s.raumBereit(), 'Labor bereit');

  /** „1 Woche“: eine Woche weiter; fragt das Spiel nach (Festtag, Plan), geht es trotzdem weiter. */
  const einWoche = async (): Promise<void> => {
    await s.schliesseAlles();
    const vorher = (await s.zustand()).woche;
    pruefe(await s.klickeSelektor('[data-weiter="eine-woche"]'), '„1 Woche“');
    await s.warteAuf(`(() => { const z = document.querySelector('[data-raum]')?.dataset ?? {}; return z.beschaeftigt === 'nein' && (z.fenster === 'weiterFragen' || Number(z.woche) !== ${vorher}); })()`);
    if ((await s.zustand()).fenster === 'weiterFragen') await s.klickeKnopf('Trotzdem weiter');
    await s.warteAuf(`(() => { const z = document.querySelector('[data-raum]')?.dataset ?? {}; return z.beschaeftigt === 'nein' && Number(z.woche) !== ${vorher}; })()`);
    await s.ruhe();
  };
  /** Ist im Halt-Fenster die Rückkehr einer Expedition angezeigt? */
  const rueckkehrImHalt = (): Promise<boolean> =>
    s.auswerten<boolean>(`[...document.querySelectorAll('[data-fensterschicht] [data-anlass]')].some((l) => l.textContent.includes('von der Expedition zurück'))`);
  /** Eine Seite des Abenteuerbuchs (Taste E); liefert ihren Text, das Buch bleibt offen. */
  const buchseite = async (ziel: string): Promise<string> => {
    await s.schliesseAlles();
    await s.taste('e');
    pruefe((await s.warteAufFenster((t) => t === 'Abenteuerbuch')) === 'Abenteuerbuch', 'Abenteuerbuch mit Taste E');
    pruefe(await s.klickeSelektor(`[data-fensterschicht] [data-ziel="${ziel}"]`), `Seite ${ziel}`);
    return s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-abenteuer-seite="${ziel}"]')?.textContent ?? ''`);
  };
  const werkbank = async (): Promise<void> => {
    await s.schliesseAlles();
    await s.setzeHash('#/labor');
    pruefe(await s.raumBereit(), 'Labor bereit');
    pruefe(await s.hotspot('Werkbank mit Esse'), 'Werkbank im Labor anklicken');
    pruefe((await s.warteAufFenster((t) => t === 'Werkbank')) === 'Werkbank', 'Fenster „Werkbank“');
  };
  const fertigen = async (rezept: string): Promise<void> => {
    pruefe(await s.klickeSelektor(`[data-fensterschicht] [data-rezept="${rezept}"] button:has-text("Fertigen")`), `${rezept}: Fertigen …`);
    pruefe(await s.klickeSelektor(`[data-fensterschicht] [data-rezept="${rezept}"] [data-fertigen-ja]`), `${rezept}: Rückfrage bestätigen`);
  };

  await test.step('Werkbank: den Granat fassen, die Esse heizt ein Drache', async () => {
    await werkbank();
    pruefe((await s.zaehle('[data-fensterschicht] [data-rezept-gefertigt="schluessel"]')) === 1, 'der Schlüssel ist schon gefertigt');
    pruefe((await s.zaehle('[data-fensterschicht] [data-rezept="ring"] [data-wahl="esse"]')) === 1, 'Wahl des Drachen an der Esse');
    await s.foto('w1-werkbank');
    await fertigen('ring');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-rezept-gefertigt="ring"]')`), 'Granatring gefertigt');
    await s.foto('w2-werkbank-gefertigt');
  });

  await test.step('Abenteuerbuch: Rauchfang unterwegs, der Gletscher braucht das Fernrohr von der Werkbank', async () => {
    pruefe((await buchseite('bergsee')).includes('ist unterwegs'), 'Kristallhöhlen: Rauchfang ist unterwegs');
    const gletscher = await buchseite('wolkenkamm');
    pruefe(gletscher.includes('Der Himmelsgletscher') && gletscher.includes('Fernrohr'), 'Himmelsgletscher mit fehlendem Fernrohr');
    pruefe((await s.zaehle('[data-fensterschicht] [data-werkbank-hinweis]')) === 1, 'das Buch sagt, was an der Werkbank entsteht');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-expedition-planen="himmelsgletscher"]'), 'Planen');
    pruefe((await s.warteAufFenster((t) => t === 'Expedition')) === 'Expedition', 'Planungsfenster');
    pruefe(await s.warteAufText('Dafür fehlt euch: Fernrohr'), 'Sperrgrund: Fernrohr');
    pruefe((await s.zaehle('[data-fensterschicht] [data-einschaetzung]')) >= 1, 'Einschätzung je Drache');
    await s.foto('w3-planung-gesperrt');
    await s.schliesseAlles();
  });

  await test.step('Stall: die Box von Rauchfang ist leer, das Schild sagt „unterwegs“, der Steckbrief wohin', async () => {
    await s.setzeHash('#/stall');
    pruefe(await s.raumBereit(), 'Stall bereit');
    pruefe(await s.hotspot('Rauchfang ist unterwegs'), 'Box von Rauchfang anklicken');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-unterwegs="kristallhoehlen"]')`), 'Steckbrief: unterwegs zu den Kristallhöhlen');
    await s.foto('w4-steckbrief-unterwegs');
    await s.schliesseAlles();
  });

  await test.step('Eine Woche: Festtag und Brief von unterwegs; am Anschlagbrett ist Rauchfang nicht nennbar', async () => {
    await einWoche();
    await s.schliesseAlles();
    await s.taste('p');
    pruefe(await s.klickeKnopf('Von unterwegs: Die Kristallhöhlen'), 'Post: Brief von unterwegs');
    pruefe(await s.warteAufText('Kundschafterin Merle'), 'Brief der Kundschafterin');
    await s.foto('w5-brief-von-unterwegs');
    // Merles Frage (ADR 0071): mit „Zeit“ steht die Antwort fest und die Rückkehr eine Woche später
    const zurueckZeile = () => s.auswerten<string>(`[...document.querySelectorAll('[data-fensterschicht] .folgen li')].map((x) => x.textContent).join(' ')`);
    const geplant = await zurueckZeile();
    pruefe((await s.zaehle('[data-fensterschicht] [data-reisefrage="offen"] button.knopf')) === 2, 'zwei Antworten');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-reisefrage] button:has-text("Geht links weiter")'), 'Antwort „Zeit“');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-reisefrage="zeit"]')`), 'Antwort steht im Brief');
    pruefe((await zurueckZeile()) !== geplant, `andere Woche der Rückkehr (vorher „${geplant}“)`);
    await s.foto('w5b-antwort-an-merle');
    await s.schliesseAlles();
    await s.setzeHash('#/stadt');
    pruefe(await s.raumBereit(), 'Stadt bereit');
    pruefe(await s.hotspot('Anschlagbrett'), 'Anschlagbrett');
    pruefe((await s.warteAufFenster((t) => t === 'Anschlagbrett')) === 'Anschlagbrett', 'Anschlagbrett offen');
    const optionen = await s.auswerten<string[]>(`[...document.querySelectorAll('[data-fensterschicht] option')].map((o) => o.textContent).filter((t) => t.includes('Rauchfang'))`);
    pruefe(optionen.length > 0 && optionen.every((t) => t.includes('unterwegs')), `Rauchfang am Anschlagbrett „unterwegs“ (${optionen.join(' / ')})`);
    await s.foto('w6-anschlagbrett-unterwegs');
    await s.schliesseAlles();
  });

  await test.step('Rückkehr als Halt mit Brief; das Buch nennt die Kristallhöhlen gelungen', async () => {
    let zurueck = false;
    for (let i = 0; i < 3 && !zurueck; i++) {
      await einWoche();
      zurueck = await rueckkehrImHalt();
    }
    pruefe(zurueck, 'Halt: Rauchfang ist von der Expedition zurück');
    await s.foto('w7-halt-rueckkehr');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-anlass]:has-text("von der Expedition zurück") button'), 'Brief lesen');
    pruefe(await s.warteAufText('Kundschafterin Merle'), 'Brief der Rückkehr');
    await s.foto('w8-brief-rueckkehr');
    pruefe((await buchseite('bergsee')).includes('gelungen'), 'Kristallhöhlen gelungen');
    await s.schliesseAlles();
  });

  await test.step('Fernrohr fertigen, Himmelsgletscher planen und aufbrechen, Wochen weiter bis zur Rückkehr', async () => {
    await werkbank();
    await fertigen('fernrohr');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-rezept-gefertigt="fernrohr"]')`), 'Fernrohr direkt gefertigt');
    // diesmal von der Wandkarte aus: Der Ort mit dem Fähnchen bietet die Expedition an
    await s.schliesseAlles();
    await s.setzeHash('#/kontor');
    pruefe(await s.raumBereit(), 'Kontor bereit für die Wandkarte');
    pruefe(await s.hotspot('Wandkarte'), 'Wandkarte anklicken');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-karte-expedition="himmelsgletscher"]')`), 'Fähnchen am Wolkenkamm');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-karte-ziel="wolkenkamm"]'), 'Wolkenkamm anklicken');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-karte-expedition-planen="himmelsgletscher"]'), 'Expedition planen');
    pruefe((await s.warteAufFenster((t) => t === 'Expedition')) === 'Expedition', 'Planungsfenster');
    await s.foto('w9-planung');
    const wer = await s.auswerten<string | null>(`document.querySelector('[data-fensterschicht] [data-kandidat] input:checked')?.closest('[data-kandidat]')?.dataset.kandidat ?? null`);
    pruefe(wer !== null && (await s.zaehle(`[data-fensterschicht] [data-kandidat="${wer}"][data-grund]`)) === 0, 'ein Drache kann aufbrechen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] button:has-text("Aufbrechen")'), 'Aufbrechen …');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-aufbrechen-ja]'), 'Rückfrage bestätigen');
    pruefe((await s.warteAufMeldung('bricht auf')).includes('bricht auf'), 'Meldung: bricht auf');
    await s.schliesseAlles();
    await s.setzeHash('#/stall');
    pruefe(await s.raumBereit(), 'Stall bereit');
    pruefe(await s.auswerten<boolean>(`[...document.querySelectorAll('nav[aria-label^="Dinge im Raum"] button')].some((b) => b.textContent.includes('ist unterwegs'))`), 'im Stall: unterwegs');
    // Die Rückkehr hält; liegt ein Bindungsmoment darüber, steht sie trotzdem in der Post
    let zurueck = false;
    for (let i = 0; i < 6 && !zurueck; i++) {
      await einWoche();
      await s.schliesseAlles();
      await s.taste('p');
      zurueck = await s.auswerten<boolean>(`[...document.querySelectorAll('[data-fensterschicht] button')].some((b) => b.textContent.includes('Zurück: Der Himmelsgletscher'))`);
    }
    pruefe(zurueck, 'Rückkehr vom Himmelsgletscher: Brief in der Post');
    pruefe(await s.klickeKnopf('Zurück: Der Himmelsgletscher'), 'Brief der Rückkehr öffnen');
    pruefe(await s.warteAufText('Kundschafterin Merle'), 'Brief der Kundschafterin');
    pruefe(/versucht|gelungen/.test(await buchseite('wolkenkamm')), 'das Buch nennt den Versuch');
    await s.foto('w10-buch-gletscher');
    await s.schliesseAlles();
  });
});

/**
 * Horn-Abenteuer (ADR 0032) im Vorführstand `horn`: mit Funkel (D3) vom Gerücht auf dem Wolkenkamm über die
 * Windscharten-Probe (erster Versuch allein misslingt, zweiter gelingt; je ein Ausklang am selben Tag, K9) und die geöffneten Wesenswahlen im Kessel
 * und bei der Prüfung bis zum Wilddrachenhorn in Buch, Steckbrief, Wandkarte und Vitrine.
 */
test('Horn-Abenteuer auf dem Wolkenkamm: Gerücht, Probe, geöffnete Wahlen, Beiname, Fundstück', async ({ page }, info) => {
  test.setTimeout(info.timeout * 3);
  const s = await neuerSpieler(page);
  await s.gehe('/?demo=horn#/box/D3');
  pruefe(await s.raumBereit(), 'Box von Funkel bereit');

  const buchseite = async (ziel: string): Promise<string> => {
    await s.schliesseAlles();
    await s.taste('e');
    pruefe((await s.warteAufFenster((t) => t === 'Abenteuerbuch')) === 'Abenteuerbuch', 'Abenteuerbuch mit Taste E');
    pruefe(await s.klickeSelektor(`[data-fensterschicht] [data-ziel="${ziel}"]`), `Seite ${ziel}`);
    return s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-abenteuer-seite="${ziel}"]')?.textContent ?? ''`);
  };

  const ausflugZumWolkenkamm = async (): Promise<void> => {
    await s.schliesseAlles();
    await s.setzeHash('#/box/D3');
    pruefe(await s.raumBereit(), 'Box D3 bereit');
    pruefe(await s.hotspot('– Zuwendung'), 'Zuwendung über den Drachen in der Box');
    pruefe(await s.klickeKnopf('Ziel wählen'), 'Reisekarte öffnen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-geruecht-spur="wolkenkamm"] button:has-text("Gerücht nachgehen")'), 'dem Gerücht am Wolkenkamm nachgehen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-ausflug-wahl]')`), 'Szene mit Wahl');
  };

  await test.step('Gerücht im Abenteuerbuch', async () => {
    const text = await buchseite('wolkenkamm');
    pruefe(text.includes('Das Horn des uralten Wilddrachen') && text.includes('Gerücht'), 'Abenteuer als Gerücht bekannt');
    await s.schliesseAlles();
  });

  await test.step('Tag 1: Wolkenwand zur Windscharte am selben Tag, erste Probe allein misslingt', async () => {
    await ausflugZumWolkenkamm();
    pruefe(await s.warteAufText('Die Wolkenwand'), 'Szene „Die Wolkenwand“');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Die Wolkenwand umfliegen")'), 'Die Wolkenwand umfliegen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'Folgeszene desselben Ausflugs');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'zur Windscharte weitergehen');
    pruefe(await s.warteAufText('Die Windscharte'), 'Szene „Die Windscharte“');
    pruefe((await s.zaehle('[data-fensterschicht] [data-wahl-probe="0"][data-probe-art="rennen"]')) === 1, 'Wahl mit Flugprobe durch die Windscharte');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-wahl-probe="0"] [data-allein]'), 'Windscharte beim ersten Mal allein versuchen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-probe-ergebnis="misslungen"]')`), 'erste Windscharten-Probe misslingt');
    pruefe((await s.zaehle('[data-fensterschicht] [data-nochmal]')) === 1, 'Hinweis auf nächsten Versuch');
    // Ausklang am selben Tag (K9): Text des Misslingens, danach endet der Tag
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'weiter zum Ausklang');
    pruefe(await s.warteAufText('Über den Wolken'), 'Ausklang „Über den Wolken“');
    pruefe(await s.warteAufText('Windschatten'), 'Ausklang nach misslungener Probe');
    await s.foto('horn-ausklang-misslungen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Heimfliegen")'), 'Heimfliegen');
    pruefe((await s.zaehle('[data-fensterschicht] [data-folgeszene]')) === 0, 'Tag endet nach dem Ausklang');
    await s.schliesseAlles();
  });

  await test.step('Tag 2: Windscharte allein im zweiten Versuch bestanden', async () => {
    await ausflugZumWolkenkamm();
    pruefe(await s.warteAufText('Die Windscharte'), 'wieder an der Windscharte');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-wahl-probe="0"] [data-allein]'), 'Windscharte beim zweiten Mal allein versuchen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-probe-ergebnis="gelungen"]')`), 'zweite Windscharten-Probe gelingt');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'weiter zum Ausklang');
    pruefe(await s.warteAufText('Rand des Kessels'), 'Ausklang nach gelungener Probe');
    await s.foto('horn-ausklang-gelungen');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Noch eine Weile sitzen")'), 'Noch eine Weile sitzen');
    await s.schliesseAlles();
  });

  await test.step('Tag 3: Kessel, Prüfung und Geschenk am selben Tag über geöffnete Wesenswahlen', async () => {
    await ausflugZumWolkenkamm();
    pruefe(await s.warteAufText('Der Kessel des Alten'), 'Szene „Der Kessel des Alten“');
    pruefe((await s.zaehle('[data-fensterschicht] [data-geoeffnet]')) === 1, 'geöffnete Wesenswahl im Kessel');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Sich neben ihn legen")'), 'Sich neben ihn legen');
    pruefe(await s.warteAufText('Wolkenruh'), 'Beiname „Wolkenruh“ im Tagesbericht');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'Folgeszene zur Prüfung');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'weiter zur Prüfung des Alten');
    pruefe(await s.warteAufText('Die Prüfung des Alten'), 'Szene „Die Prüfung des Alten“');
    pruefe((await s.zaehle('[data-fensterschicht] [data-geoeffnet]')) === 1, 'geöffnete Wesenswahl bei der Prüfung');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Sein Steinspiel verstehen")'), 'Sein Steinspiel verstehen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-folgeszene]')`), 'Folgeszene zum Geschenk');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-folgeszene]'), 'weiter zum Geschenk des Alten');
    pruefe(await s.warteAufText('Das Geschenk des Alten'), 'Szene „Das Geschenk des Alten“');
    pruefe(await s.klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button:has-text("Den Proviant mit ihm teilen")'), 'Den Proviant mit ihm teilen');
    pruefe(await s.warteAufText('Horn eines uralten Wilddrachen'), 'Wilddrachenhorn im Tagesbericht');
    await s.schliesseAlles();
  });

  await test.step('Abenteuerbuch, Steckbrief, Wandkarte und Vitrine zeigen den Abschluss', async () => {
    const buchText = await buchseite('wolkenkamm');
    pruefe(buchText.includes('abgeschlossen'), 'Abenteuerbuch zeigt Abschluss');
    pruefe((await s.zaehle('[data-fensterschicht] [data-eintrag="abenteuer:wilddrachenhorn"][data-zustand="abgeschlossen"]')) === 1, 'Abenteuer als abgeschlossen markiert');
    pruefe((await s.zaehle('[data-fensterschicht] [data-fund="wilddrachenhorn"]')) === 1, 'Fundstück im Abenteuerbuch vermerkt');
    pruefe(buchText.includes('Horn eines uralten Wilddrachen'), 'Fundstückname im Abenteuerbuch');
    await s.schliesseAlles();

    await s.setzeHash('#/box/D3');
    pruefe(await s.raumBereit(), 'Box D3 bereit für Steckbrief');
    pruefe(await s.hotspot('Steckbrief von'), 'Steckbrief von Funkel öffnen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-beiname]')`), 'Beiname im Steckbrief sichtbar');
    pruefe((await s.auswerten<string>(`document.querySelector('[data-fensterschicht] [data-beiname]')?.textContent ?? ''`)).includes('Wolkenruh'), 'Beiname lautet Wolkenruh');
    await s.schliesseAlles();

    await s.setzeHash('#/kontor');
    pruefe(await s.raumBereit(), 'Kontor bereit für Wandkarte');
    pruefe(await s.hotspot('Wandkarte'), 'Wandkarte anklicken');
    pruefe(await s.warteAuf(`document.querySelector('[data-fensterschicht] [data-karte-ziel="wolkenkamm"]')?.dataset.ansicht === 'abgeschlossen'`), 'Wolkenkamm auf der Wandkarte abgeschlossen');
    await s.schliesseAlles();

    await s.setzeHash('#/trophaeenzimmer');
    pruefe(await s.raumBereit(), 'Trophäenzimmer bereit');
    pruefe(await perTastatur(s, /^Vitrine/), 'Vitrine über die Tastatur öffnen');
    pruefe(await s.warteAuf(`!!document.querySelector('[data-fensterschicht] [data-stueck="fundstueck:wilddrachenhorn"][data-ort="raster"]')`), 'Wilddrachenhorn steht in der Vitrine');
    await s.schliesseAlles();
  });
});

test('Lehrjahr-Tutorial: beim Gründen wählen, Ziel auf der Bühne, Fortschritt und Abschalten im Menü', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}&gruenden=1#/hof`);
  pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Gründungsfenster offen');

  await page.locator('[data-feld="tutorial"] input').check();
  await page.locator('[data-gruenden-weiter] button').click();
  pruefe(await s.warteAuf(`document.querySelector('[data-gruenden]')?.dataset.gruenden === 'start'`), 'Schritt Startweg');
  await page.locator('[data-siegeln] button').click();
  // Das neue Gestüt lädt die Seite neu (ADR 0050): erst danach in der Seite nachsehen
  await page.getByText('Willkommen im Gestüt').first().waitFor();
  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'Einstieg erscheint');
  await s.schliesseAlles();
  pruefe(await s.raumBereit(), 'Hof bereit');

  pruefe(await s.warteAuf(`document.querySelector('[data-tutorial]')?.dataset.tutorial === 'stall'`), 'Tutorial zeigt Schritt 1 (Stall)');
  pruefe((await s.zaehle('[data-tutorial-ziel]')) >= 1, 'Ziel-Hotspot auf dem Hof hervorgehoben');
  await s.foto('tutorial-hof');

  await page.locator('[data-tutorial-dorthin]').click();
  await s.warteAuf(`location.hash.startsWith('#/stall')`);
  pruefe(await s.raumBereit(), 'Stall über Dorthin betreten');
  await s.hotspot('Box von');
  await s.warteAuf(`location.hash.startsWith('#/box/')`);
  pruefe(await s.warteAuf(`document.querySelector('[data-tutorial]')?.dataset.tutorial === 'plan'`), 'Tutorial rückt auf Schritt 2 (Plan)');

  await page.locator('[data-tutorial-weiter]').click();
  pruefe(await s.warteAuf(`document.querySelector('[data-tutorial]')?.dataset.tutorial === 'weiter'`), 'Überspringen rückt auf Schritt 3');

  await s.taste('j');
  await page.locator('[data-tutorial-lesezeichen]').click();
  pruefe((await s.zaehle('[data-tutorial-weiter]')) === 1, 'Über einem Fenster klappt das Lesezeichen die Karte aus');
  await s.schliesseAlles();

  await s.taste('m');
  pruefe((await s.warteAufFenster((t) => t === 'Menü')) === 'Menü', 'Menü offen');
  await page.getByRole('tab', { name: 'Einstellungen' }).click();
  await page.locator('[data-einstellung="tutorial"] input').uncheck();
  await s.taste('Escape');
  pruefe((await s.zaehle('[data-fensterschicht]')) === 0, 'Escape schließt das Menü auch mit dem Fokus auf einem Kästchen');
  pruefe((await s.zaehle('[data-tutorial]')) === 0, 'Tutorial im Menü abgeschaltet');
});

test('Spielstand-Export und -Import als Vollpaket mit Vorschau und Sicherheitsabfrage', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  pruefe((await s.warteAufFenster((t) => !!t?.startsWith('Willkommen')))?.startsWith('Willkommen'), 'Einstieg erscheint');
  pruefe((await s.zaehle('[data-einstieg-laden]')) === 1, 'Einstieg bietet „Spielstand laden …“');
  await s.foto('spielstand-einstieg');
  await s.schliesseAlles();

  // Ein Atelier-Porträt (im localStorage wie vor ADR 0070) und eine Raum-Dekoration (IndexedDB) anlegen
  const bildDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await page.evaluate(async (url) => {
    localStorage.setItem('drachen:atelier-portraets-v1', JSON.stringify({ D1: url }));
    const req = indexedDB.open('drachen-atelier-v1', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('deko')) req.result.createObjectStore('deko', { keyPath: 'bildId' });
    };
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const bytes = Uint8Array.from(atob(url.split(',')[1]!), (c) => c.charCodeAt(0));
    const tx = db.transaction('deko', 'readwrite');
    tx.objectStore('deko').put({
      bildId: 'kontor/kontor-1',
      aktivId: 'deko-test-1',
      fassungen: [{ id: 'deko-test-1', bildId: 'kontor/kontor-1', raum: 'kontor', beschreibung: 'Kupfer und Glas', seed: 11, erstelltAm: 1733000000000, blob: new Blob([bytes], { type: 'image/png' }) }],
    });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, bildDataUrl);
  await page.reload();
  await page.locator('.raumbuehne').waitFor();
  await s.schliesseAlles();
  pruefe((await gespeichertePortraets(page, 'erster')).length === 1, 'Das alte Porträt ist in die Datenbank umgezogen');
  pruefe(await page.evaluate(() => localStorage.getItem('drachen:atelier-portraets-v1') === null), 'und liegt nicht mehr im Browserspeicher');

  // Menü → Spielstand: als Vollpaket exportieren
  await s.taste('m');
  pruefe((await s.warteAufFenster((t) => t === 'Menü')) === 'Menü', 'Menü offen');
  await page.getByRole('tab', { name: 'Spielstand' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-export-datei]').click(),
  ]);
  const pfad = await download.path();
  pruefe(!!pfad, 'Export-Datei heruntergeladen');
  const exportInhalt = readFileSync(pfad!, 'utf8');
  const exportObj = JSON.parse(exportInhalt) as { format: string; atelier: { portraets: Record<string, string>; dekos: unknown[] } };
  pruefe(exportObj.format === 'drachengestuet-paket', 'Export nutzt das Vollpaket-Format');
  pruefe(Object.keys(exportObj.atelier.portraets).length === 1, 'Atelier-Porträt im Vollpaket enthalten');
  pruefe(exportObj.atelier.dekos.length === 1, 'Atelier-Raumdeko im Vollpaket enthalten');

  // Lokale Atelier-Daten leeren und ein anderes Gestüt gründen
  await loeschePortraets(page, 'erster');
  await page.evaluate(async () => {
    const req = indexedDB.open('drachen-atelier-v1', 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('deko', 'readwrite');
    tx.objectStore('deko').clear();
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
    db.close();
  });

  await s.gehe(`/?seed=${SEED + 1}&gruenden=1#/hof`);
  pruefe((await s.warteAufFenster((t) => t === 'Gestüt gründen')) === 'Gestüt gründen', 'Gründungsfenster offen');
  pruefe((await s.zaehle('[data-gruenden-laden]')) === 1, 'Gründungsfenster bietet „Spielstand laden …“');
  await page.locator('[data-feld="name"]').fill('Anderes Gestüt');
  await page.locator('[data-gruenden-weiter] button').click();
  pruefe(await s.warteAuf(`document.querySelector('[data-gruenden]')?.dataset.gruenden === 'start'`), 'Startweg offen');
  await page.locator('[data-siegeln] button').click();
  await page.getByText('Willkommen im Gestüt Anderes Gestüt').first().waitFor();
  pruefe((await s.warteAufFenster((t) => !!t?.includes('Anderes Gestüt')))?.includes('Anderes Gestüt'), 'Anderes Gestüt gegründet');
  await s.schliesseAlles();

  // Menü → Spielstand: Vollpaket wählen → Vorschau & Sicherheitsabfrage prüfen, erst abbrechen, dann übernehmen
  await s.taste('m');
  await page.getByRole('tab', { name: 'Spielstand' }).click();
  await page.locator('[data-fensterschicht] input[type="file"]').setInputFiles(pfad!);
  pruefe(await s.warteAuf(`!!document.querySelector('[data-import-vorschau]')`), 'Vorschau & Sicherheitsabfrage erscheint vor dem Überschreiben');
  pruefe((await s.auswerten<string>(`document.querySelector('[data-import-atelier]')?.textContent ?? ''`)).includes('Drachen-Porträt'), 'Vorschau nennt enthaltene Atelier-Bilder');
  pruefe((await s.zaehle('[data-import-sichern]')) === 1, 'Sicherheitsabfrage bietet „Erst sichern“');
  await s.foto('spielstand-import-vorschau');

  // Abbrechen lässt „Anderes Gestüt“ unangetastet
  await page.locator('[data-import-abbrechen]').click();
  pruefe((await s.zaehle('[data-import-vorschau]')) === 0, 'Vorschau geschlossen nach Abbrechen');
  pruefe((await s.fensterText()).includes('Anderes Gestüt'), 'Nach Abbrechen bleibt der laufende Stand erhalten');

  // Erneut wählen und bestätigen → alter Stand + Atelier-Bilder wieder da
  await page.locator('[data-fensterschicht] input[type="file"]').setInputFiles(pfad!);
  pruefe(await s.warteAuf(`!!document.querySelector('[data-import-bestaetigen]')`), 'Bestätigen-Knopf sichtbar');
  await page.locator('[data-import-bestaetigen]').click();
  pruefe((await s.warteAufMeldung('geladen')).includes('Atelier-Bildern geladen'), 'Import-Meldung bestätigt Atelier-Bilder');

  // „Anderes Gestüt“ ist ein eigener Platz (ADR 0050): Seine Bilder liegen neben denen des ersten
  const anderes = (await offenesGestuet(page))!;
  const portraets = (await gespeichertePortraets(page, anderes)).length;
  const dekos = await page.evaluate(async (aktiv) => {
    const req = indexedDB.open(`drachen-atelier-v1@${aktiv}`, 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('deko', 'readonly');
    const alle = await new Promise<unknown[]>((resolve, reject) => {
      const r = tx.objectStore('deko').getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    db.close();
    return alle.length;
  }, anderes);
  pruefe(portraets === 1 && dekos === 1, `Atelier-Bilder wiederhergestellt (${portraets} Porträts, ${dekos} Räume)`);
});

test('Atelier: Die Malerin malt weiter, wenn man geht, und schreibt, sobald die Entwürfe fertig sind', async ({ page }) => {
  const s = await neuerSpieler(page);
  const j = new Jahr(s);

  // Nachgestellter Bildserver: nimmt alles an, malt aber erst fertig, wenn `trocken` gilt
  let trocken = false;
  let auftraege = 0;
  let gemalt = '';
  /** Lädt die Seite wirklich neu (nicht nur den Teil hinter `#`); der Stand kommt aus dem Browserspeicher. */
  const ladeNeu = async (adresse: string): Promise<void> => {
    await page.goto('about:blank');
    await s.gehe(adresse);
  };
  const kopf = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await page.route('http://localhost:8188/**', async (route) => {
    const pfad = new URL(route.request().url()).pathname;
    const json = (inhalt: unknown) => route.fulfill({ headers: kopf, json: inhalt });
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: kopf });
    if (pfad.startsWith('/object_info')) return json({ TextEncodeQwenImage21: {} });
    if (pfad === '/upload/image') return json({ name: 'vorlage.webp' });
    if (pfad === '/prompt') return json({ prompt_id: `p${++auftraege}` });
    if (pfad.startsWith('/history/')) {
      const id = pfad.split('/').at(-1)!;
      return json(trocken ? { [id]: { outputs: { speichern: { images: [{ filename: `${id}.png` }] } } } } : {});
    }
    return route.fulfill({ headers: kopf, contentType: 'image/png', body: Buffer.from(gemalt, 'base64') });
  });

  await j.neuesSpiel();
  await ladeNeu('/#/stadt?fenster=atelier');
  pruefe(await s.klickeSelektor('[data-atelier-speichern]'), 'Bildserver eingetragen');
  pruefe(await s.klickeSelektor('[data-atelier-reiter="umdekorieren"]'), 'Reiter Umdekorieren');
  await s.bilderFertig();
  // Der „gemalte“ Entwurf: die Ansicht umgefärbt, so besteht er die Strukturprüfung
  gemalt = await page.locator('.atelier-deko-bild').evaluate((bild) => {
    const i = bild as HTMLImageElement;
    const c = document.createElement('canvas');
    c.width = i.naturalWidth / 2;
    c.height = i.naturalHeight / 2;
    const g = c.getContext('2d')!;
    g.filter = 'hue-rotate(120deg) saturate(2.5)';
    g.drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL('image/png').split(',')[1]!;
  });

  const gross = page.locator('[data-grossansicht]');
  await page.locator('[data-atelier-umdekorieren] [data-lupe]').first().click();
  await expect(gross.locator('img')).toBeVisible();
  await s.foto('atelier-lupe-ansicht');
  await page.keyboard.press('Escape');
  await expect(gross).toHaveCount(0);
  await expect(page.locator('[data-atelier-umdekorieren]')).toBeVisible();

  await page.getByRole('button', { name: 'Kupfer & Buntglas' }).click();
  await page.getByRole('button', { name: /^Entwürfe malen/ }).click();
  await expect(page.locator('[data-atelier-auftrag="kontor"]')).toBeVisible();
  await s.foto('atelier-malt');

  // Weggehen ohne Rückfrage, dann die Seite neu laden: Der bezahlte Auftrag läuft weiter
  await page.keyboard.press('Escape');
  pruefe((await s.warteAufFenster((t) => t === null)) === null, 'Atelier schließt ohne Rückfrage');
  await expect.poll(() => auftraege).toBeGreaterThan(0);
  const vorher = auftraege;
  await ladeNeu('/#/hof');
  await expect.poll(() => auftraege).toBeGreaterThan(vorher);
  trocken = true;
  pruefe((await s.warteAufMeldung('Die Entwürfe für dein Kontor sind fertig')).includes('sind fertig'), 'Meldung: Entwürfe fertig');

  // Brief → Ins Atelier
  await ladeNeu('/#/kontor?fenster=post');
  await page.getByRole('button', { name: /Deine Entwürfe sind fertig/ }).click();
  await s.bilderFertig();
  await s.ruhe();
  await s.foto('atelier-brief');
  await page.locator('[data-ins-atelier]').click();
  const karten = page.locator('[data-atelier-entwuerfe] .atelier-entwurf-karte');
  await expect(karten).toHaveCount(3);
  await s.bilderFertig();
  await s.foto('atelier-entwuerfe');
  await karten.nth(1).locator('[data-lupe]').click();
  await expect(gross.getByRole('img', { name: /^Entwurf 2/ })).toBeVisible();
  await s.foto('atelier-lupe-entwurf');
  await page.keyboard.press('Escape');

  // Die Entwürfe warten auch nach einem Neuladen, bis einer gewählt ist
  await ladeNeu('/#/stadt?fenster=atelier');
  await expect(karten).toHaveCount(3);
  await karten.first().getByRole('button', { name: /übernehmen/ }).click();
  await expect(karten).toHaveCount(0);
  await expect(page.locator('[data-atelier-musterbuch]')).toContainText('Kupfer');
});

test('Mehrere Gestüte: alten Einzelstand übernehmen, zweites gründen, wechseln, umbenennen, löschen', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  await s.warteAufFenster((t) => !!t?.startsWith('Willkommen'));
  await s.schliesseAlles();
  await warteAufGestuet(page, (id) => id === 'erster');
  const alt = await stelleAltenEinzelstandHer(page);
  await s.gehe('/#/hof');
  await page.reload();
  const liste = async (): Promise<void> => {
    await s.taste('m');
    await page.getByRole('tab', { name: 'Spielstand' }).click();
    await page.locator('[data-gestuete-oeffnen]').click();
    await page.locator('[data-gestuete]').waitFor();
  };
  await page.locator('.raumbuehne').waitFor();
  await liste();
  pruefe((await s.zaehle('[data-gestuet]')) === 1 && (await s.zaehle('[data-gestuet="erster"][data-offen="true"]')) === 1, 'Einzelstand ist das erste Gestüt');

  await page.locator('[data-gestuet-neu] button').click();
  await page.locator('[data-feld="name"]').fill('Zweitgestüt');
  await page.locator('[data-gruenden-weiter] button').click();
  await page.locator('[data-siegeln] button').click();
  await page.getByText('Willkommen im Gestüt Zweitgestüt').first().waitFor();
  pruefe((await s.warteAufFenster((t) => !!t?.includes('Zweitgestüt')))?.includes('Zweitgestüt'), 'Zweites Gestüt mit Einstieg offen');
  await s.schliesseAlles();
  await warteAufGestuet(page, (id) => id !== 'erster');
  pruefe(await s.warteAuf(`localStorage.getItem('${standSchluessel('erster')}') === null`), 'Das erste Gestüt liegt nicht mehr im Browserspeicher');
  await page.reload();
  await page.locator('.raumbuehne').waitFor();
  await liste();
  pruefe((await s.zaehle('[data-gestuet]')) === 2, 'Zwei Gestüte nach dem Neuladen');
  await s.foto('gestuete-liste');

  const erstes = page.locator('[data-gestuet="erster"]');
  await erstes.locator('[data-gestuet-umbenennen]').click();
  await page.locator('[data-gestuet-name]').fill('Mein Erstes');
  await page.keyboard.press('Enter');
  await erstes.getByText('Mein Erstes', { exact: true }).waitFor();
  await wechsleGestuet(page, () => erstes.locator('[data-gestuet-oeffnen]').click(), (id) => id === 'erster');
  await page.locator('.raumbuehne').waitFor();
  pruefe((await gespeicherterStand(page, 'erster')) === alt, 'Das erste Gestüt ist unverändert zurück');
  await liste();
  pruefe((await s.zaehle('[data-gestuet="erster"][data-offen="true"]')) === 1, 'Das erste Gestüt ist offen');

  const zweites = page.locator('[data-gestuet][data-offen="false"]');
  await zweites.locator('[data-gestuet-loeschen]').click();
  await page.locator('[data-gestuet-frage]').waitFor();
  await s.foto('gestuete-loeschen');
  await page.locator('[data-gestuet-loeschen-ja]').click();
  await zweites.waitFor({ state: 'detached' });
  await s.schliesseAlles();
  await s.taste('m');
  await page.getByRole('tab', { name: 'Spielstand' }).click();
  await page.locator('[data-sicherungen]').getByText('Zweitgestüt').waitFor();
});

test('Szenario neben einem laufenden Gestüt gründen: eigener Platz, bleibt nach dem Neuladen', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  await s.warteAufFenster((t) => !!t?.startsWith('Willkommen'));
  await s.schliesseAlles();
  await s.taste('m');
  await page.getByRole('tab', { name: 'Spielstand' }).click();
  await page.locator('[data-gestuete-oeffnen]').click();
  await page.locator('[data-gestuet-neu] button').click();
  await page.locator('[data-feld="name"]').fill('Schneegestüt');
  await page.locator('[data-gruenden-weiter] button').click();
  await page.locator('[data-weg="szenario"]').check();
  await page.locator('[data-gruenden-weiter] button').click();
  await page.locator('[data-szenario-wahl="schneekleid"]').check();
  await page.locator('[data-siegeln] button').click();
  await page.getByText('Willkommen im Gestüt Schneegestüt').first().waitFor();
  await page.locator('[data-einstieg-szenario]').waitFor();
  await s.schliesseAlles();
  await page.reload();
  await page.locator('.raumbuehne').waitFor();
  await s.taste('m');
  await page.getByRole('tab', { name: 'Spielstand' }).click();
  await page.locator('[data-gestuete-oeffnen]').click();
  await page.locator('[data-gestuete="2"]').waitFor();
  await s.schliesseAlles();
  await s.taste('m');
  await page.getByRole('button', { name: /^Szenario/ }).click();
  await page.locator('[data-szenario="offen"]').waitFor();
  await page.getByRole('dialog').getByText('Das Schneekleid').first().waitFor();
  await s.foto('szenario-zweites-gestuet');
});

test('Mehrere Gestüte: Import als weiteres, zwei Tabs, geleerter Browserspeicher, unlesbarer Stand, Notfallanzeige', async ({ page, konsole }) => {
  const s = await neuerSpieler(page);
  const buehne = page.locator('.raumbuehne');
  const spielstandReiter = async (): Promise<void> => {
    await buehne.waitFor();
    await s.schliesseAlles();
    await s.taste('m');
    await page.getByRole('tab', { name: 'Spielstand' }).click();
  };
  await s.gehe(`/?seed=${SEED}#/hof`);
  await buehne.waitFor();
  const bild = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await spielstandReiter();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export-datei]').click()]);
  const paket = JSON.parse(readFileSync(await download.path(), 'utf8')) as { atelier: { portraets: Record<string, string>; dekos: unknown[] } };
  paket.atelier.portraets = { D1: bild };
  paket.atelier.dekos = [{ bildId: 'kontor/kontor-1', aktivId: 'f1', fassungen: [{ id: 'f1', bildId: 'kontor/kontor-1', raum: 'kontor', beschreibung: 'Test', seed: 1, erstelltAm: 1, dataUrl: bild }] }];
  await page.locator('[data-fensterschicht] input[type="file"]').setInputFiles({ name: 'paket.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(paket)) });
  await wechsleGestuet(page, () => page.locator('[data-import-weiteres] button').click(), (id) => id !== 'erster');
  await spielstandReiter();
  pruefe((await s.fensterText()).includes('1 Atelier-Porträt, 1 umdekorierter Raum'), 'Atelier-Bilder kamen mit dem weiteren Gestüt');
  await page.locator('[data-gestuete-oeffnen]').click();
  await wechsleGestuet(page, () => page.locator('[data-gestuet="erster"] [data-gestuet-oeffnen]').click(), (id) => id === 'erster');
  await spielstandReiter();
  pruefe(!(await s.fensterText()).includes('Atelier-Porträt'), 'Das erste Gestüt hat keine Atelier-Bilder');

  // Zweiter Tab übernimmt, der erste ist gesperrt; nach dem Schließen geht es hier weiter
  const tab = await page.context().newPage();
  await tab.goto('/#/hof');
  await tab.locator('.raumbuehne').waitFor();
  await page.locator('[data-tab-gesperrt]').waitFor();
  await tab.close();

  // Browserspeicher leer, die Ablage nicht: ein ruhendes Gestüt geht auf, statt dass ein neues beginnt
  await page.addInitScript(() => {
    if (sessionStorage.getItem('leeren') === '1') {
      sessionStorage.removeItem('leeren');
      localStorage.clear();
    }
  });
  await page.evaluate(() => sessionStorage.setItem('leeren', '1'));
  await page.reload();
  await page.waitForFunction(() => localStorage.getItem('drachengestuet.plaetze.v1') !== null);
  await spielstandReiter();
  await page.locator('[data-gestuete-oeffnen]').click();
  await page.locator('[data-gestuete="2"]').waitFor();

  // Unlesbarer Stand: bleibt liegen und steht als solcher in der Liste
  const kaputt = standSchluessel((await offenesGestuet(page))!);
  await page.evaluate((k) => sessionStorage.setItem('kaputt', k), kaputt);
  await page.addInitScript(() => {
    const k = sessionStorage.getItem('kaputt');
    if (k) localStorage.setItem(k, 'kaputt');
    sessionStorage.removeItem('kaputt');
  });
  await page.reload();
  await spielstandReiter();
  await page.locator('[data-gestuete-oeffnen]').click();
  await page.locator('[data-gestuete="3"]').waitFor();
  pruefe((await page.evaluate((k) => localStorage.getItem(k), kaputt)) === 'kaputt', 'Der unlesbare Stand liegt unverändert da');

  // Startet die App nicht, führt die Notfallanzeige in ein anderes Gestüt
  pruefe(!konsole.some((z) => z.includes('Start der App gescheitert')), 'Bis hierher ist die App immer gestartet');
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const antwort = await route.fetch();
    return route.fulfill({ response: antwort, body: (await antwort.text()).replace('id="app"', 'id="weg"') });
  });
  await page.reload();
  const vorher = await page.evaluate(() => localStorage.getItem('drachengestuet.plaetze.v1'));
  const oeffnen = page.getByRole('alert').getByRole('button', { name: /öffnen$/ }).first();
  await oeffnen.waitFor();
  await page.getByRole('alert').getByText('Element #app fehlt').first().waitFor();
  await s.foto('gestuete-notfall');
  // Dieser eine Fehler ist hier gewollt. Firefox nennt in der Konsole nur „Error“, deshalb steht der Grund oben geprüft
  const gewollt = konsole.filter((z) => z.includes('Start der App gescheitert') || z.includes('Element #app fehlt'));
  pruefe(gewollt.length <= 1, `Nur dieser eine Start ist gescheitert: ${gewollt.join(' | ')}`);
  konsole.splice(0, konsole.length, ...konsole.filter((z) => !gewollt.includes(z)));
  await page.unroute('**/*');
  await oeffnen.click();
  await page.waitForFunction((v) => localStorage.getItem('drachengestuet.plaetze.v1') !== v, vorher);
  await buehne.waitFor();
});

test('Sofort nach einer Änderung neu laden: Nichts geht verloren, und der Stand liegt danach in der Datenbank', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  await s.warteAufFenster((t) => !!t?.startsWith('Willkommen'));
  await s.schliesseAlles();
  await warteAufGestuet(page, (id) => id === 'erster');
  const woche = async (): Promise<number> => (JSON.parse((await gespeicherterStand(page, 'erster'))!) as { stand: { woche: number } }).stand.woche;
  pruefe((await woche()) === 0, 'Woche 0 ist gespeichert');
  // Schneller als der Takt des automatischen Speicherns: Weiterspielen und Neuladen im selben Atemzug
  const neuGeladen = page.waitForEvent('load');
  await page.evaluate(() => {
    const buehne = document.querySelector<HTMLElement>('[data-raum][data-woche]')!;
    new MutationObserver(() => location.reload()).observe(buehne, { attributeFilter: ['data-woche'] });
  });
  await page.locator('[data-weiter="eine-woche"]').click();
  await page.getByRole('button', { name: 'Trotzdem weiter' }).click();
  await neuGeladen;
  await page.locator('.raumbuehne').waitFor();
  await s.schliesseAlles();
  pruefe((await woche()) === 1, 'Die neue Woche ist da');
  pruefe(await s.warteAuf(`localStorage.getItem('${standSchluessel('erster')}') === null`), 'Der Nachtrag ist weggeräumt');
  pruefe((await woche()) === 1, 'und der Stand steht in der Datenbank');
});

test('Fotomodus: Pose am Drachen ziehen, ins Album kleben, herunterladen, herausnehmen', async ({ page }) => {
  const s = await neuerSpieler(page);
  await s.gehe(`/?seed=${SEED}#/hof`);
  await s.warteAufFenster((t) => !!t?.startsWith('Willkommen'));
  await s.schliesseAlles();
  await warteAufGestuet(page, (x) => x === 'erster');
  const id = Object.keys((JSON.parse((await gespeicherterStand(page, 'erster'))!) as { stand: { drachen: object } }).stand.drachen)[0]!;
  await s.gehe(`/#/box/${id}?fenster=steckbrief:${id}`);
  await page.locator('[data-fotografieren]').click();
  const gemalt = async (nach: number): Promise<number> => {
    await page.waitForFunction((n) => Number(document.querySelector('[data-foto]')?.getAttribute('data-foto-gemalt')) > n, nach, { timeout: 60_000 });
    return Number(await page.locator('[data-foto]').getAttribute('data-foto-gemalt'));
  };
  let bild = await gemalt(0);
  pruefe((await page.locator('[data-foto-ort]').count()) === 1, 'Am Anfang ist nur der Stall offen');

  await page.locator('[data-foto-pose="wachsam"]').click();
  bild = await gemalt(bild);
  await page.locator('[data-foto-schritt="fein"]').click();
  const hals = page.locator('[data-foto-regler="hals"]');
  pruefe((await hals.inputValue()) === '0', 'Der Halsregler steht in der Mitte');
  const griff = (await page.locator('[data-foto-griff="kopf"]').boundingBox())!;
  const [x, y] = [griff.x + griff.width / 2, griff.y + griff.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 40, { steps: 4 });
  await page.mouse.up();
  await gemalt(bild);
  pruefe(Number(await hals.inputValue()) < -0.1, 'Ziehen am Kopf senkt den Hals');

  await page.locator('[data-foto-einkleben] button').click();
  await page.locator('[data-album="1"] [data-album-gross] [data-bild="fertig"]').waitFor({ timeout: 60_000 });
  await s.foto('fotoalbum');
  const [datei] = await Promise.all([page.waitForEvent('download'), page.locator('[data-album-herunterladen]').click()]);
  pruefe(/^foto-.+\.png$/.test(datei.suggestedFilename()), 'Das Foto kommt als Bilddatei');

  // Das Album liegt im Spielstand
  await s.schliesseAlles();
  await page.reload();
  await page.locator('.raumbuehne').waitFor();
  await s.taste('m');
  await page.getByRole('button', { name: /^Fotoalbum/ }).click();
  await page.locator('[data-album="1"]').waitFor();
  await page.locator('[data-album-entfernen]').click();
  await page.locator('[data-album-entfernen-ja]').click();
  await page.locator('[data-album-leer]').waitFor();
});
