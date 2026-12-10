/**
 * Schnittkante eines scrollenden Fensterkörpers: Läuft der Inhalt unten weiter, endet das Sichtbare über der ersten
 * Zeile (oder dem ersten Bild, Feld), die die gewünschte Unterkante `grenze` kreuzen würde. Ergebnis als
 * Bildschirm-y.
 *
 * Drei Verfahren (`schnittBeobachten`):
 * - Eine Spalte (Blatt, Pergament, Buchseite): Der Körper endet über dieser Kante (Außenabstand unten). Beim Scrollen
 *   bleibt die Höhe stehen, damit der Fuß nicht springt; stattdessen rastet ein Bildlauf des Spielers an dessen Ende so
 *   ein, dass unten wieder eine ganze Zeile steht.
 * - Buch (zwei Seiten, ein Scrollbereich): Jede Seite schneidet für sich, eine Abdeckung aus Papier verdeckt den Rest
 *   unter ihrer Kante, auch beim Scrollen. Eine gemeinsame Kante beider Seiten lag bei dichtem, versetztem Satz (große
 *   Schrift) oft weit oben: Das Zuchtbuch zeigte dann fast leere Seiten.
 * - Spalten (mehrere Spalten nebeneinander, ein Scrollbereich, etwa die Plakate am Anschlagbrett): wie das Buch, nur
 *   stehen die Spalten dort, wo der Inhalt sie mit `data-schnittspalte` markiert. Vier Spalten mit dichtem Satz hatten
 *   bei großer Schrift keine gemeinsame freie Kante mehr.
 */

/** Einheiten, die nur ganz oder gar nicht zu sehen sein sollen, außer Text (der zählt zeilenweise) */
const GANZE = 'img, canvas, svg, select, input, textarea, button, .drachenbild, .abzeichen, .knopf';

/**
 * Sucht die tiefste Kante bei oder über `start`, die keine Einheit (Textzeile, Bild, Feld) schneidet – über die ganze
 * Breite, im Buch also über beide Seiten zugleich. Gesucht wird unter den Oberkanten der Einheiten, nicht schrittweise,
 * damit versetzte Zeilen zweier Spalten die Kante nicht Zeile um Zeile nach oben treiben.
 */
function schnittkante(koerper: HTMLElement, start: number, links = -Infinity, rechts = Infinity): number {
  // sehr hohe Einheiten (größer als die halbe Sicht) dürfen angeschnitten bleiben, sonst bliebe kaum etwas stehen
  const zuHoch = koerper.clientHeight / 2;
  // was über der Sicht liegt, zählt nicht (spart beim Messen während des Scrollens den ganzen oberen Teil)
  const oben = koerper.getBoundingClientRect().top + koerper.clientTop;
  // `innen`: Textzeile und kleine Einheit in einer ganzen Einheit (Karte als Knopf) – zählt nur, wenn die ganze Einheit
  // angeschnitten werden darf (zweiter Durchgang unten)
  const einheiten: Einheit[] = [];
  // Kästen mit Rahmen oder Grund (Karten), die eine Kante als leeren Streifen über sich stehen lassen könnten
  const kaesten: Kasten[] = [];
  const nimm = (r: DOMRect, text = false, innen = false): void => {
    if (r.width < 1 || r.height < 1 || r.height > zuHoch || r.top >= start || r.bottom <= oben) return;
    const mitte = (r.left + r.right) / 2;
    if (mitte < links || mitte >= rechts) return;
    // Schriftrechtecke tragen oben und unten Luft (Zeilenabstand der Schrift): ein Achtel darf die Kante streifen
    const luft = text ? Math.max(0, r.height / 8 - 2) : 0;
    einheiten.push({ oben: r.top + luft, unten: r.bottom - luft, mitte, innen });
  };
  const besuche = (el: Element, innen = false): void => {
    const r = el.getBoundingClientRect();
    const leer = r.width === 0 && r.height === 0;
    // Teilbäume ganz unterhalb der Grenze überspringen (display: contents hat kein eigenes Rechteck)
    if (!leer && (r.top >= start || r.bottom <= oben || r.right <= links || r.left >= rechts)) return;
    // die eigene Abdeckung (Buch) ist kein Inhalt
    if (el.hasAttribute('data-schnittabdeckung')) return;
    // nur Kästen ganz auf dieser Seite: ein in Spalten umbrechender Kasten hat ein Rechteck über beide Seiten
    if (!leer && r.left >= links - 1 && r.right <= rechts + 1) kaesten.push({ r, el });
    if (el.matches(GANZE)) {
      nimm(r, false, innen);
      if (innen) return;
      innen = true;
    }
    for (const kind of el.childNodes) {
      if (kind.nodeType === Node.TEXT_NODE) {
        if (!kind.textContent?.trim()) continue;
        const bereich = document.createRange();
        bereich.selectNodeContents(kind);
        for (const z of bereich.getClientRects()) nimm(z, true, innen);
      } else if (kind instanceof Element) besuche(kind, innen);
    }
  };
  // der Körper selbst endet an der Grenze; geprüft wird sein Inhalt
  for (const kind of koerper.children) besuche(kind);

  const klein = 3 * parseFloat(getComputedStyle(koerper).fontSize || '16');
  const kante = suche(koerper, einheiten.filter((e) => !e.innen), start, links, rechts, { kaesten, einheiten, klein });
  // Hohe Einheiten zweier Seiten (Karten, Bilder) können sich so überlappen, dass erst weit oben eine gemeinsame freie
  // Kante liegt; dann bliebe ein großer Teil der Sicht leer. Ab einem Viertel der Sicht dürfen sie angeschnitten
  // bleiben – nur Textzeilen und kleine Einheiten (Knöpfe, Abzeichen), auch die in Karten, werden dann noch umgangen.
  if (start - kante <= koerper.clientHeight / 4) return kante;
  return suche(koerper, einheiten.filter((e) => e.unten - e.oben <= klein), start, links, rechts, { kaesten, einheiten, klein });
}

interface Einheit {
  readonly oben: number;
  readonly unten: number;
  /** waagrechte Mitte */
  readonly mitte: number;
  readonly innen: boolean;
}

interface Kasten {
  readonly r: DOMRect;
  readonly el: Element;
}

/** Für die Regel gegen leere Kartenränder: alle Kästen, alle Einheiten (auch die in Karten) und die Höhe „klein“ */
interface Raender {
  readonly kaesten: readonly Kasten[];
  readonly einheiten: readonly Einheit[];
  readonly klein: number;
}

/** Ob ein Kasten sichtbar gerahmt oder unterlegt ist (dann wäre ein leerer Streifen von ihm über der Kante zu sehen) */
function gerahmt(el: Element): boolean {
  const s = getComputedStyle(el);
  const sichtbar = (farbe: string): boolean => !/^transparent$|, 0\)$/.test(farbe);
  return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && sichtbar(s.borderTopColor))
    || sichtbar(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none';
}

/**
 * Tiefste freie Kante bei oder über `start` unter diesen Einheiten. Eine Überschrift bleibt nicht allein darüber, und
 * von einem gerahmten Kasten (Karte) bleibt kein leerer Streifen darüber stehen, in dem noch nichts von ihm zu lesen ist.
 */
function suche(koerper: HTMLElement, einheiten: readonly Einheit[], start: number, links: number, rechts: number, { kaesten, einheiten: alle, klein }: Raender): number {
  const frei = (y: number): boolean => !einheiten.some((e) => e.oben < y - 1 && e.unten > y + 1);
  const kandidaten = [start, ...einheiten.map((e) => e.oben)].filter((y) => y <= start).sort((a, b) => b - a);
  // `bis` selbst zuerst: über einer Überschrift oder Karte ist oft Luft, an deren Unterkante keine Einheit beginnt
  const tiefsteFreie = (bis: number): number => (frei(bis) ? bis : kandidaten.find((y) => y <= bis && frei(y)) ?? bis);
  let kante = tiefsteFreie(start);
  // eine Überschrift bleibt nicht allein über der Kante stehen: beginnt das Folgende erst darunter, geht sie mit;
  // ebenso wenig der leere obere Rand einer Karte
  for (let runde = 0; runde < 4; runde++) {
    let neu = kante;
    for (const h of koerper.querySelectorAll('h2, h3, h4')) {
      const r = h.getBoundingClientRect();
      const mitte = (r.left + r.right) / 2;
      if (r.height < 1 || mitte < links || mitte >= rechts || r.bottom > kante || r.top >= kante) continue;
      const folgt = h.nextElementSibling?.getBoundingClientRect();
      if (!folgt || folgt.top >= kante - 1) neu = Math.min(neu, r.top);
    }
    for (const { r, el } of kaesten) {
      if (r.top >= kante - 1 || r.bottom <= kante + 1 || kante - r.top > klein || r.top >= neu) continue;
      const inhalt = alle.some((e) => e.oben >= r.top - 1 && e.oben < kante && e.mitte >= r.left && e.mitte <= r.right);
      if (!inhalt && gerahmt(el)) neu = r.top;
    }
    if (neu >= kante) break;
    kante = tiefsteFreie(neu);
  }
  return kante;
}

/** Abdeckung einer Spalte (Buch, Spalten): Lage und Höhe in Pixeln, waagrecht ab der linken Kante der Abdeckung */
interface Deckel {
  readonly links: number;
  readonly breite: number;
  readonly hoehe: number;
}

/** Zustand eines beobachteten Scrollbereichs (Fensterkörper oder einzeln scrollende Buchseite) */
export interface Schnittzustand {
  /** der Inhalt ist höher als der Bereich: Hinweis „weiter unten“ steht darunter */
  readonly ueberlauf: boolean;
  /** eine Spalte: so viele Pixel endet der Bereich früher, damit keine Zeile halb zu sehen ist (als margin-bottom setzen) */
  readonly rest: number;
  /** Buch und Spalten: je Spalte verdeckt eine Abdeckung unten den Rest unter ihrer Kante (leer, solange nichts folgt) */
  readonly abdeckung: readonly Deckel[];
  readonly mehrOben: boolean;
  readonly mehrUnten: boolean;
}

/** Wie ein Scrollbereich schneidet: eine Spalte über die ganze Breite, ein Buch mit zwei Seiten oder markierte Spalten (s. oben) */
export type Schnittart = 'spalte' | 'buch' | 'spalten';

/** Ob das Verfahren den Bereich über der Kante enden lässt (eine Spalte) oder je Spalte abdeckt */
export const ABDECKEN = { spalte: false, buch: true, spalten: true } as const satisfies Record<Schnittart, boolean>;

/** Anfangszustand, bevor gemessen ist */
export const SCHNITT_LEER: Schnittzustand = { ueberlauf: false, rest: 0, abdeckung: [], mehrOben: false, mehrUnten: false };

/** Höhe des Hinweises „weiter unten ▾“ (in spiel.css: .mehr-hinweis, 1.5rem) */
function hinweisHoehe(): number {
  return 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

/** Unterkante der Sicht eines Scrollbereichs (Bildschirm-y) */
function sichtUnten(k: HTMLElement): number {
  return k.getBoundingClientRect().top + k.clientTop + k.clientHeight;
}

/**
 * Höchstens so viel der Sicht darf der Schnitt wegnehmen. Liegt bei dichtem Satz in mehreren Spalten (Anschlagbrett mit
 * großer Schrift) keine freie Kante darüber, bleibt lieber unten eine Zeile angeschnitten, als dass die Sicht leer wirkt.
 */
const SCHNITT_HOECHSTENS = 0.5;

/**
 * Waagrechte Grenzen der Spalten (Bildschirm-x, von links nach rechts, erste und letzte an den Kanten der Abdeckung):
 * im Buch die Mitte, sonst die Mitte zwischen benachbarten markierten Spalten. Spalten, die sich waagrecht überdecken
 * (umgebrochenes Raster, schmales Fenster), werden eine – dort gibt es keine eigenen Kanten nebeneinander.
 */
function spaltenGrenzen(k: HTMLElement, art: Schnittart, links: number, rechts: number): number[] {
  switch (art) {
    case 'spalte': return [links, rechts];
    case 'buch': return [links, (links + rechts) / 2, rechts];
    case 'spalten': break;
    default: return art satisfies never;
  }
  const spalten: { l: number; r: number }[] = [];
  const rechtecke = [...k.querySelectorAll('[data-schnittspalte]')].map((el) => el.getBoundingClientRect()).filter((r) => r.width >= 1);
  for (const r of rechtecke.sort((a, b) => a.left - b.left)) {
    const letzte = spalten.at(-1);
    if (letzte && r.left < letzte.r) letzte.r = Math.max(letzte.r, r.right);
    else spalten.push({ l: r.left, r: r.right });
  }
  return [links, ...spalten.slice(1).map((sp, i) => (spalten[i]!.r + sp.l) / 2), rechts];
}

/** Abdeckung je Spalte: Abstand der Schnittkante der Spalte von der Unterkante der Sicht */
function abdeckungMessen(k: HTMLElement, art: Schnittart): Deckel[] {
  const deckel = k.querySelector(':scope > [data-schnittabdeckung]');
  if (!deckel) return [];
  const d = deckel.getBoundingClientRect();
  const grenze = sichtUnten(k);
  const grenzen = spaltenGrenzen(k, art, d.left, d.right);
  return grenzen.slice(1).map((r, i) => {
    const l = grenzen[i]!;
    const h = Math.max(0, Math.round(grenze - schnittkante(k, grenze, i === 0 ? -Infinity : l, i === grenzen.length - 2 ? Infinity : r)));
    return { links: Math.round(l - d.left), breite: Math.round(r - l), hoehe: h > SCHNITT_HOECHSTENS * k.clientHeight ? 0 : h };
  });
}

/**
 * Eine Spalte nach dem Scrollen: Endet die Sicht mitten in einer Zeile, rückt der Bildlauf ein Stück weiter, bis unten
 * eine freie Kante liegt – in Richtung des letzten Scrollens, wenn dort binnen einer Spanne eine liegt (erst kurz, dann
 * bis zu einem Viertel der Sicht), sonst in der Gegenrichtung. Ganzzahlige Schritte (`Math.floor` abwärts, `Math.ceil`
 * aufwärts), damit Firefox mit ganzzahligem `scrollTop` nicht wieder auf eine angeschnittene Zeile rundet.
 */
function einrasten(k: HTMLElement, abwaerts: boolean): void {
  const grenze = sichtUnten(k);
  const zurueck = grenze - schnittkante(k, grenze);
  if (zurueck < 1) return;
  const stil = getComputedStyle(k);
  const zeile = Math.max(2 * (parseFloat(stil.lineHeight) || 24), 3 * (parseFloat(stil.fontSize) || 16));
  const platz = k.scrollHeight - k.clientHeight - k.scrollTop;
  const auf = Math.ceil(zurueck);
  // Erst eine kurze Spanne (zwei Zeilen / drei Schriftgrößen). Steht an der Kante eine hohe Einheit neben Textzeilen
  // (Kartenkopf mit Porträt und Zeilen daneben), liegt die nächste freie Kante oft knapp weiter: dann bis zu einem
  // Viertel der Sicht – so weit darf auch der Schnitt selbst reichen (`schnittkante`), und was der Spieler in die Mitte
  // gerollt hat, bleibt zu sehen. Liegt auch so weit keine freie Kante, bleibt der Bildlauf stehen.
  for (const spanne of [zeile, Math.max(zeile, k.clientHeight / 4)]) {
    const ab = Math.floor(schnittkante(k, grenze + Math.min(spanne, platz)) - grenze);
    if (abwaerts && ab >= 1) return k.scrollBy({ top: ab, behavior: 'instant' });
    if (zurueck <= spanne) return k.scrollBy({ top: -auf, behavior: 'instant' });
    if (!abwaerts && ab >= 1) return k.scrollBy({ top: ab, behavior: 'instant' });
  }
}

/**
 * Beobachtet einen Scrollbereich: Läuft sein Inhalt unten weiter, soll die Sicht über der ersten Zeile enden, die sonst
 * halb angeschnitten wäre, und darunter der Hinweis stehen (Verfahren je `art` oben). Neu gemessen wird bei
 * Größenänderungen, neuen Inhalten, nachgeladenen Bildern und Schriften, im Buch auch beim Scrollen.
 */
export function schnittBeobachten(k: HTMLElement, melde: (z: Schnittzustand) => void, art: Schnittart = 'spalte'): () => void {
  let z = SCHNITT_LEER;
  let geplant = 0;
  let neuSchneiden = false;
  let zuletzt = k.scrollTop;
  const messen = (schneiden = true): void => {
    neuSchneiden ||= schneiden;
    if (geplant) return;
    geplant = requestAnimationFrame(() => {
      geplant = 0;
      let { ueberlauf, rest } = z;
      if (neuSchneiden) {
        neuSchneiden = false;
        // Höhe, die der Bereich ohne Schnitt und ohne Hinweis hätte
        const voll = k.clientHeight + rest + (ueberlauf ? hinweisHoehe() : 0);
        ueberlauf = k.scrollHeight > voll + 2;
        rest = 0;
        if (ueberlauf && !ABDECKEN[art]) {
          const grenze = k.getBoundingClientRect().top + k.clientTop + voll - hinweisHoehe();
          rest = Math.max(0, Math.round(grenze - schnittkante(k, grenze)));
          if (rest > SCHNITT_HOECHSTENS * (voll - hinweisHoehe())) rest = 0;
        }
      }
      const mehrUnten = k.scrollTop + k.clientHeight < k.scrollHeight - 2;
      const abdeckung = ABDECKEN[art] && mehrUnten ? abdeckungMessen(k, art) : [];
      z = { ueberlauf, rest, abdeckung, mehrOben: k.scrollTop > 2, mehrUnten };
      melde(z);
    });
  };
  messen();
  const beob = new ResizeObserver(() => messen());
  beob.observe(k);
  for (const kind of k.children) beob.observe(kind);
  const mut = new MutationObserver(() => messen());
  mut.observe(k, { childList: true, subtree: true });
  const geladen = (): void => messen();
  // Eingerastet wird nur nach einem Bildlauf des Spielers (Rad, Wischen, Tasten, Leiste ziehen). Ein Bildlauf aus dem
  // Programm (scrollIntoView, Fokus) bleibt, wo er ist: Er zeigt ein bestimmtes Element, und ein Klick dorthin
  // (Durchspieltest) ginge sonst daneben.
  // Firefox meldet `scrollend` nach dem Mausrad mitunter verzögert oder gar nicht; ein Rückfall-Timer nach dem letzten
  // `scroll`-Ereignis fängt das ab, ohne laufendes weiches Scrollen zu unterbrechen.
  const RAST_VERZUG_MS = 100;
  let vomSpieler = false;
  let rastTimer: ReturnType<typeof setTimeout> | undefined;
  const angehalten = (): void => {
    clearTimeout(rastTimer);
    rastTimer = undefined;
    if (!vomSpieler) {
      zuletzt = k.scrollTop;
      return;
    }
    const abwaerts = k.scrollTop >= zuletzt;
    vomSpieler = false;
    zuletzt = k.scrollTop;
    if (!ABDECKEN[art] && z.ueberlauf && k.scrollTop + k.clientHeight < k.scrollHeight - 2) {
      einrasten(k, abwaerts);
      zuletzt = k.scrollTop;
    }
  };
  const gescrollt = (): void => {
    messen(false);
    if (vomSpieler) {
      clearTimeout(rastTimer);
      rastTimer = setTimeout(angehalten, RAST_VERZUG_MS);
    }
  };
  const eingabe = (): void => {
    vomSpieler = true;
    clearTimeout(rastTimer);
  };
  const EINGABEN = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
  for (const e of EINGABEN) k.addEventListener(e, eingabe, { passive: true });
  k.addEventListener('load', geladen, true);
  k.addEventListener('scroll', gescrollt, { passive: true });
  k.addEventListener('scrollend', angehalten);
  void document.fonts?.ready.then(geladen);
  return () => {
    cancelAnimationFrame(geplant);
    clearTimeout(rastTimer);
    beob.disconnect();
    mut.disconnect();
    k.removeEventListener('load', geladen, true);
    k.removeEventListener('scroll', gescrollt);
    k.removeEventListener('scrollend', angehalten);
    for (const e of EINGABEN) k.removeEventListener(e, eingabe);
  };
}
