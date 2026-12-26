/**
 * Nachgebaute Browser-Historie für Tests ohne Browser: `history`, `location` und `window` mit den Regeln, auf die sich
 * die Navigation verlässt. `history.go` wirkt erst später (`setzeUm`), `pushState` und `replaceState` lösen kein Ereignis
 * aus, ein Link auf einen anderen Hash legt einen Eintrag ohne Vermerk an und löst `popstate` aus.
 */
interface Eintrag { hash: string; state: unknown }

export class Browserverlauf {
  eintraege: Eintrag[];
  stelle = 0;
  /** Zurück über den ersten Eintrag hinaus: Der Spieler hat die Seite verlassen. */
  verlassen = false;
  private hoerer: (() => void)[] = [];
  private ausstehend: number[] = [];

  constructor(hash: string) {
    this.eintraege = [{ hash, state: null }];
  }

  get adresse(): string {
    return this.eintraege[this.stelle]!.hash;
  }

  /** Vergisst alles außer den Einträgen (wie beim Neuladen der Seite). */
  neuGeladen(): void {
    this.hoerer = [];
    this.ausstehend = [];
  }

  /** Führt aus, was mit `history.go` angestoßen wurde, samt dem, was daraus folgt. */
  setzeUm(): void {
    for (let runden = 0; this.ausstehend.length > 0; runden++) {
      if (runden > 50) throw new Error('Die Historie kommt nicht zur Ruhe.');
      this.springe(this.ausstehend.shift()!);
    }
  }

  /** Knopf Zurück bzw. Vor des Browsers; `ruhe: false` drückt weiter, bevor `history.go` gewirkt hat. */
  druecke(schritt: number, ruhe = true): void {
    this.springe(schritt);
    if (ruhe) this.setzeUm();
  }

  /** Link, Lesezeichen oder Eingabe in der Adresszeile. */
  rufeAuf(hash: string): void {
    if (hash === this.adresse) return;
    this.lege({ hash, state: null });
    this.melde();
    this.setzeUm();
  }

  readonly globale = {
    location: (() => {
      const adresse = (): string => this.adresse;
      return { get hash() { return adresse(); }, search: '', pathname: '/' };
    })(),
    history: (() => {
      const zustand = (): unknown => this.eintraege[this.stelle]!.state;
      return {
        get state() { return zustand(); },
        pushState: (state: unknown, _: string, hash?: string) => this.lege({ hash: hash ?? this.adresse, state }),
        replaceState: (state: unknown, _: string, hash?: string) => { this.eintraege[this.stelle] = { hash: hash ?? this.adresse, state }; },
        go: (schritt: number) => { this.ausstehend.push(schritt); },
      };
    })(),
    window: {
      addEventListener: (art: string, f: () => void) => { if (art === 'popstate') this.hoerer.push(f); },
      removeEventListener: () => {},
    },
  };

  private lege(e: Eintrag): void {
    this.eintraege = [...this.eintraege.slice(0, this.stelle + 1), e];
    this.stelle++;
  }

  private springe(schritt: number): void {
    const ziel = this.stelle + schritt;
    if (ziel < 0) this.verlassen = true;
    if (schritt === 0 || !this.eintraege[ziel]) return;
    this.stelle = ziel;
    this.melde();
  }

  private melde(): void {
    for (const f of this.hoerer) f();
  }
}
