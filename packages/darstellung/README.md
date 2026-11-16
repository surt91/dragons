# @drachen/darstellung

Zeichnet Drachen und Eier als Papiertheater (ADR 0015): gemalte Teile, prozedurale Geometrie, WebGL-Renderer und die
Gliederfigur, die sich in 2D bewegt. Überblick über alle Exporte: Kopfkommentar in `src/index.ts`; Regeln: `CLAUDE.md`.
Vorschauseiten: `npx vite packages/darstellung` (Demo unter `/demo/`), Aufnahmen mit
`node packages/app/werkzeuge/demo-aufnehmen.mjs`.

## Bewegungen

Jede Bewegung ist eine reine Funktion `(Figur, Zeit) → Stellung` (`stellung`, `figur/bewegung.ts`); `loese` macht
daraus die Lage jedes Teils, `zeichneFigur` setzt die Teilbilder zusammen. Übergänge entstehen mit `mische`.

## Bänderkampf

`figur/kampf.ts` (ADR 0028). Die Kennungen sind die des Kerns:

- Ansagen `KAMPF_ZEICHEN`: `ducken`, `zurueckweichen`, `schweifHeben`, `luftholen` – gehalten nach einem Anlauf
  (`KAMPF_ANLAUF`).
- Feine Zeichen `KAMPF_FEINE_ZEICHEN`: `krallen`, `schuppen`, `schweifspitze`, `nuestern` – mit jeder Ansage
  kombinierbar (`fein` in den Optionen bzw. im Schritt, oder `feinesZeichen(figur, stellung, zeichen, t)`).
- Ausführungen `KAMPF_AUSFUEHRUNGEN`: die vier Kommandos (`vorstoss`, `abwehr`, `ausweichen`, `odem`), dazu
  `schweifhieb` (Konter nach gelungenem Ausweichen), `getroffen`, `aufgeben`, `jubel`; Grundstellung `kampfstand`.
- `KAMPF_BEWEGUNG[b]`: Name, Art, Dauer, `hoehepunkt` (Treffer, Flamme voll), ob die Figur in der Schlussstellung
  `bleibt`. Alle Bewegungen gehören auch zu `Bewegung` (`stellung`, `bewegungsGrenzen` gehen also wie bisher).
- Die Stellung trägt `fein` (Stärke je feinem Zeichen), `band` (0 = fest, sonst Sekunden seit dem Abriss) und `wende`
  (die Papierfigur dreht sich um die Hochachse). Bänder zeichnet `zeichneFigur` mit `baender: 'eigen' | 'gegner'`.
- `kampfPaar(links, rechts)` stellt zwei Figuren im selben Maßstab auf: `abstand` der Weltursprünge (rechts
  gespiegelt), `luecke`, `weite` des Vorstoßes je Seite. `kampfMasse(figur)`: Vorder- und Hinterkante, Standfläche,
  Maul, Reichweite von Vorstoß, Odem, Schweifhieb und Ausweichen.

### So zeichnet das Kampf-Minispiel einen Gang

```ts
const paar = kampfPaar(links.glieder, rechts.glieder);
const T = 2; // Ansage zwei Sekunden halten, dann führen beide aus
// links: kündigt Vorstoß an (ehrlich), stößt vor und gewinnt; rechts: holt Luft mit verräterischen Krallen (Finte),
// stößt ebenfalls vor, wird beim Höhepunkt des linken Stoßes getroffen und verliert das Halsband
const treffer = T + KAMPF_BEWEGUNG.vorstoss.hoehepunkt;
const gangLinks: KampfSchritt[] = [
  { bewegung: 'ducken', ab: 0, fein: 'krallen' },
  { bewegung: 'vorstoss', ab: T },
  { bewegung: 'kampfstand', ab: T + KAMPF_BEWEGUNG.vorstoss.dauer },
];
const gangRechts: KampfSchritt[] = [
  { bewegung: 'luftholen', ab: 0, fein: 'krallen' },
  { bewegung: 'vorstoss', ab: T },
  { bewegung: 'getroffen', ab: treffer },
  { bewegung: 'kampfstand', ab: treffer + KAMPF_BEWEGUNG.getroffen.dauer },
];

function bild(ctx: CanvasRenderingContext2D, t: number): void {
  const pl = kampfFolge(links.glieder, gangLinks, t, { weite: paar.weite[0] });
  const pr = kampfFolge(rechts.glieder, gangRechts, t, { weite: paar.weite[1], abriss: { hals: treffer } });
  // schon früher verlorene Bänder: abriss mit weit zurückliegender Zeit, z. B. { flanke: -100 }
  zeichneFigur(ctx, links, loese(links.glieder, pl), { abbildung: weltAbbildung(m, [x0, boden]), baender: 'eigen' });
  zeichneFigur(ctx, rechts, loese(rechts.glieder, pr), {
    abbildung: weltAbbildung(m, [x0 + paar.abstand * m, boden], 0, true), baender: 'gegner',
  });
}
```

`kampfFolge` ist rein: Anhalten heißt `t` festhalten, Nachspielen heißt dieselben Schritte wieder abspielen. Zwischen
zwei Schritten blendet sie `KAMPF_BLENDE` Sekunden über. Gewinnt ein Ausweichen, folgt ihm ein `schweifhieb`; dessen
Höhepunkt ist der Treffer. Beide Figuren brauchen denselben Maßstab `m` (Pixel je Welt-Einheit); die Figuren baut die
App wie bisher (`papierfigur`), den Rahmen aus `bewegungsGrenzen` über die Kampfbewegungen.
