/**
 * Navigation: reaktiver Routen-Zustand (Svelte 5) auf Basis der Hash-Routen aus routen.ts, und was „Zurück“ im Browser tut.
 *
 * **Zurück schließt zuerst das oberste Fenster**, wie Esc (`Oberflaeche.zurueck`); der Raum dahinter bleibt. Dazu liegt
 * je offenem Fenster ein weiterer Eintrag in der Browser-Historie, mit derselben Adresse wie der Raum. Jeder Eintrag
 * trägt in `history.state` seinen Platz (daran ist die Richtung zu erkennen) und seine Tiefe (über wie vielen
 * Fenster-Einträgen er liegt; 0 = Eintrag des Raums). Er sagt nicht, welches Fenster offen war: Vor und Neuladen öffnen
 * nichts wieder.
 *
 * Schließt ein Fenster anders (×, Esc, Knopf), bleibt sein Eintrag liegen, statt mit dem asynchronen `history.back()` zu
 * verschwinden. Er schadet nicht: Das nächste Fenster nutzt ihn, der nächste Raum tritt an seine Stelle, und Zurück und Vor
 * laufen über ihn hinweg, weil sich der Raum nicht ändert.
 *
 * **Blättern verlängert den Verlauf nicht** (`blaettere`, nächster Drache in Box und Steckbrief): Die neue Adresse tritt an
 * die Stelle der alten. Umschreiben lässt sich nur der Eintrag, auf dem der Browser steht. Liegen zum selben Raum noch
 * Einträge von Fenstern darüber oder darunter, merkt sich `umgeblaettert` die neue Adresse, und sie wird beim Ankommen
 * berichtigt. So führt ein Zurück aus der Box in den Raum davor und nicht durch alle durchgeblätterten Boxen. (Nach dem
 * Neuladen ist das vergessen: Dann zeigt höchstens ein Zurück noch die Box, von der aus geblättert wurde.)
 *
 * Bleibt nach Zurück ein Fenster offen (Rückfrage, laufendes Minispiel, ein neues Fenster), geht es mit `history.go`
 * wieder vor. Neu gelegt wird der Eintrag nicht: Chromium überspringt beim nächsten Zurück, was ohne eine Eingabe des
 * Spielers entstand.
 */
import { type Route, type Ziel, istZiel, link, raumDerRoute, zerlegeHash } from './routen.ts';

export { raumDerRoute } from './routen.ts';

/** Vermerk an jedem Eintrag der Browser-Historie, den die App kennt (`history.state`). */
interface Eintrag {
  readonly platz: number;
  readonly tiefe: number;
}

/** Was die Navigation von den Fenstern wissen muss (`Oberflaeche` schließt sich an). */
interface FensterAnschluss {
  /** Zahl der offenen Fenster. */
  readonly offen: () => number;
  /** Zurück im Browser bei offenem Fenster. */
  readonly zurueck: () => void;
}

function gelesen(): Eintrag | null {
  const s = history.state as Partial<Eintrag> | null;
  return typeof s?.platz === 'number' && typeof s.tiefe === 'number' ? { platz: s.platz, tiefe: s.tiefe } : null;
}

/** Platz des Raum-Eintrags, zu dem ein Eintrag gehört. */
const raumPlatz = (e: Eintrag): number => e.platz - e.tiefe;

/** Zeigen beide Routen denselben Raum (Box desselben Drachen)? Die Entwicklerseite unterscheidet sich nur in der Abfrage. */
function gleicherRaum(a: Route, b: Route): boolean {
  const raum = raumDerRoute(a);
  return raum !== null && raum === raumDerRoute(b) && a.parameter === b.parameter;
}

/**
 * Leitet Pfad-Aufrufe wie `/minispiele` auf die Hash-Route um (Bequemlichkeit für Entwickler;
 * Vite liefert für unbekannte Pfade die index.html aus).
 */
export function pfadZuHashUmleiten(): void {
  if (location.hash) return;
  const segmente = location.pathname.split('/').filter(Boolean);
  const letzter = segmente.at(-1);
  if (!letzter || !istZiel(letzter)) return;
  const basis = location.pathname.slice(0, location.pathname.lastIndexOf(letzter));
  const abfrage = location.search ? `?${location.search.slice(1)}` : '';
  history.replaceState(history.state, '', `${basis}#/${letzter}${abfrage}`);
  navigation.route = zerlegeHash(location.hash);
}

class Navigation {
  route = $state<Route>(zerlegeHash(location.hash));
  /** Der Eintrag, auf dem die App steht (während `unterwegs`: zu dem sie zurückkehrt). */
  private eintrag: Eintrag;
  /** Zurück wird gerade behandelt, oder die Historie kehrt danach zu `eintrag` zurück. */
  private unterwegs = false;
  /** Durch Blättern ersetzte Adressen je Raum-Eintrag (`raumPlatz`), für Einträge, die sich noch nicht umschreiben ließen. */
  private readonly umgeblaettert = new Map<number, string>();
  private fenster: FensterAnschluss = { offen: () => 0, zurueck: () => {} };

  constructor() {
    this.eintrag = gelesen() ?? this.vermerke({ platz: 0, tiefe: 0 });
    // kommt bei Zurück und Vor, bei Links und bei Eingaben in der Adresszeile; eigene Einträge lösen es nicht aus
    window.addEventListener('popstate', () => this.angekommen());
  }

  verbindeFenster(anschluss: FensterAnschluss): void {
    this.fenster = anschluss;
  }

  /** Raum betreten (ohne Abfrageparameter). */
  betrete(ziel: Ziel, parameter?: string): void {
    const adresse = link(ziel, parameter);
    const route = zerlegeHash(adresse);
    const bleibt = gleicherRaum(this.route, route);
    if (bleibt && location.hash === adresse) return;
    // nicht `this.eintrag`: Mitten in einem Zurück steht der Browser schon woanders
    const hier = gelesen() ?? this.eintrag;
    if (bleibt) this.eintrag = this.vermerke(hier, adresse);
    else if (hier.tiefe > 0) this.eintrag = this.vermerke(this.neuerRaum(hier.platz), adresse);
    else this.lege(this.neuerRaum(hier.platz + 1), adresse);
    this.unterwegs = false;
    this.route = route;
  }

  /** Derselbe Raum mit anderem Parameter, an derselben Stelle des Verlaufs (nächster Drache in der Box). */
  blaettere(ziel: Ziel, parameter: string): void {
    const adresse = link(ziel, parameter);
    this.umgeblaettert.set(raumPlatz(this.eintrag), adresse);
    // mitten in einem Zurück steht der Browser woanders: dann berichtigt `angekommen` den Eintrag
    if (gelesen()?.platz === this.eintrag.platz) this.vermerke(this.eintrag, adresse);
    this.route = zerlegeHash(adresse);
  }

  /** Nach jeder Änderung des Fensterstapels: Für jedes offene Fenster liegt ein Eintrag bereit. */
  fensterGeaendert(): void {
    if (this.unterwegs) return;
    while (this.eintrag.tiefe < this.fenster.offen()) this.lege({ platz: this.eintrag.platz + 1, tiefe: this.eintrag.tiefe + 1 });
  }

  /** Der Browser steht auf einem anderen Eintrag. */
  private angekommen(): void {
    const vorher = this.eintrag;
    const neu = gelesen();
    const geblaettert = neu ? this.umgeblaettert.get(raumPlatz(neu)) : undefined;
    if (neu && geblaettert !== undefined && location.hash !== geblaettert) this.vermerke(neu, geblaettert);
    const route = zerlegeHash(location.hash);
    if (!neu) {
      // neue Adresse (Link, Adresszeile): Der Raum wechselt, auch hinter einem offenen Fenster
      this.unterwegs = false;
      this.eintrag = this.vermerke(this.neuerRaum(vorher.platz + 1));
      this.route = route;
      this.fensterGeaendert();
      return;
    }
    const schritt = neu.platz - vorher.platz;
    if (schritt === 0) {
      this.unterwegs = false;
      this.fensterGeaendert();
      return;
    }
    if (this.unterwegs) {
      // noch einmal Zurück, bevor die Historie wieder vorn war: gehört zum selben Zurück
      history.go(-schritt);
      return;
    }
    const bleibt = gleicherRaum(this.route, route);
    if (this.fenster.offen() === 0) {
      this.eintrag = neu;
      this.route = route;
      // Eintrag eines geschlossenen Fensters: weiter in derselben Richtung (am Ende der Historie ohne Wirkung)
      if (bleibt) history.go(Math.sign(schritt));
      return;
    }
    this.unterwegs = true;
    if (schritt < 0) {
      this.eintrag = neu;
      this.fenster.zurueck();
      if (this.eintrag !== neu) return; // das Schließen führte in einen anderen Raum (`betrete`)
      if (bleibt && this.fenster.offen() <= neu.tiefe) {
        this.unterwegs = false;
        return;
      }
      this.eintrag = vorher;
    }
    history.go(-schritt);
  }

  /** Eintrag eines Raums, der neu an diesen Platz tritt; was dort und dahinter umgeblättert war, gilt nicht mehr. */
  private neuerRaum(platz: number): Eintrag {
    for (const p of this.umgeblaettert.keys()) if (p >= platz) this.umgeblaettert.delete(p);
    return { platz, tiefe: 0 };
  }

  private vermerke(eintrag: Eintrag, adresse?: string): Eintrag {
    history.replaceState(eintrag, '', adresse);
    return eintrag;
  }

  private lege(eintrag: Eintrag, adresse?: string): void {
    history.pushState(eintrag, '', adresse);
    this.eintrag = eintrag;
  }
}

export const navigation = new Navigation();
