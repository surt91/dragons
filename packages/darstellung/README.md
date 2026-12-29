# @drachen/darstellung

Zeichnet Drachen und Eier als Papiertheater (ADR 0015): gemalte Teile, prozedurale Geometrie, ein WebGL-Renderer
für die Teile (keine ganzen Drachen) und die Gliederfigur, die sich in 2D bewegt; feste Bilder sind Schnappschüsse der
Figur (`src/figur/schnappschuss.ts`). Überblick über alle Exporte: Kopfkommentar in `src/index.ts`; Regeln: `AGENTS.md`.
Vorschauseiten: `npx vite packages/darstellung` (Demo unter `/demo/`), Aufnahmen mit
`node packages/app/werkzeuge/demo-aufnehmen.mjs`, App-Symbol mit `symbol-aufnehmen.mjs` daneben.

## Bewegungen

Jede Bewegung ist eine reine Funktion `(Figur, Zeit) → Stellung` (`stellung`, `figur/bewegung.ts`); `loese` macht
daraus die Lage jedes Teils, `zeichneFigur` setzt die Teilbilder zusammen. Übergänge entstehen mit `mische`.
Leib und Beine sind keine starren Teile, sondern eine verformte Haut (`figur/haut.ts`, `figur/beinhaut.ts`; ADR 0015,
Punkt 7): einmal in Ruhelage gezeichnet, in Scheiben ausgegeben, die den gemischten Lagen benachbarter Glieder folgen.
Starr bleiben Kopf, Füße, Flügel und die Knochen der Skelett-Drachen.

## Fotomodus

`figur/fotopose.ts` (ADR 0063): `FOTO_AUSGAENGE` ordnet jeder Pose des Kerns den Augenblick einer Bewegung zu, `fotoStellung` legt die
Regler darauf und hält an, bevor etwas in den Boden sinkt oder ein Flügel das Gesicht verdeckt. `fotoGriffe` nennt die Punkte zum Ziehen.

## Bänderkampf

`figur/kampf.ts` (ADR 0028). Die Kennungen sind die des Kerns:

- Ansagen `KAMPF_ZEICHEN`: `ducken`, `zurueckweichen`, `schweifHeben`, `luftholen` – gehalten nach einem Anlauf
  (ihre `dauer` in `KAMPF_BEWEGUNG`).
- Feine Zeichen `KAMPF_FEINE_ZEICHEN`: `krallen`, `schuppen`, `schweifspitze`, `nuestern` – mit jeder Ansage
  kombinierbar (`fein` in den Optionen bzw. im Schritt, oder `feinesZeichen(figur, stellung, zeichen, t)`).
- Ausführungen `KAMPF_AUSFUEHRUNGEN`: die vier Kommandos (`vorstoss`, `abwehr`, `ausweichen`, `odem`), dazu
  `schweifhieb` (Konter nach gelungenem Ausweichen), `getroffen`, `aufgeben`, `jubel`; Grundstellung `kampfstand`.
- `KAMPF_BEWEGUNG[b]`: Name, Art, Dauer, `hoehepunkt` (Treffer, Flamme voll), ob die Figur in der Schlussstellung
  `bleibt`, `konterAb` (gewonnenes Ausweichen → Schweifhieb). Alle Bewegungen gehören auch zu `Bewegung` (`stellung`, `bewegungsGrenzen` gehen also wie bisher).
- Die Stellung trägt `fein` (Stärke je feinem Zeichen), `band` (0 = fest, sonst Sekunden seit dem Abriss) und `wende`
  (die Papierfigur dreht sich um die Hochachse). Bänder zeichnet `zeichneFigur` mit `baender: 'eigen' | 'gegner'`.
- `kampfPaar(links, rechts)` stellt zwei Figuren im selben Maßstab auf: `abstand` der Weltursprünge (rechts
  gespiegelt), `luecke`, `weite` des Vorstoßes je Seite. `kampfMasse(figur)`: Vorder- und Hinterkante, Standfläche,
  Maul, Reichweite von Vorstoß, Odem, Schweifhieb und Ausweichen.

### So zeichnet das Kampf-Minispiel einen Gang

```ts
const paar = kampfPaar(links.glieder, rechts.glieder);
const start = 2; // Ansage zwei Sekunden halten, dann führen beide aus
// Links kündigt den Vorstoß ehrlich an; rechts holt Luft, aber die Krallen graben (Finte: es stößt auch vor).
// Wer gewinnt, sagt der Kern (`AUFLOESUNG`); hier links.
const gangLinks = kampfGang({ zeichen: 'ducken', fein: 'krallen', kommando: 'vorstoss', gegner: 'vorstoss', ausgang: 'sieg', start });
const gangRechts = kampfGang({ zeichen: 'luftholen', fein: 'krallen', kommando: 'vorstoss', gegner: 'vorstoss', ausgang: 'niederlage', start });
// gangRechts.treffer: Höhepunkt des linken Stoßes; dort zuckt rechts zurück (getroffen) und verliert das Halsband

function bild(ctx: CanvasRenderingContext2D, t: number): void {
  const pl = kampfFolge(links.glieder, gangLinks.schritte, t, { weite: paar.weite[0] });
  const pr = kampfFolge(rechts.glieder, gangRechts.schritte, t, { weite: paar.weite[1], abriss: { hals: gangRechts.treffer!, flanke: -100 } });
  // flanke: -100 – ein Band, das schon in einem früheren Gang verloren ging
  zeichneFigur(ctx, links, loese(links.glieder, pl), { abbildung: weltAbbildung(m, [x0, boden]), baender: 'eigen' });
  zeichneFigur(ctx, rechts, loese(rechts.glieder, pr), {
    abbildung: weltAbbildung(m, [x0 + paar.abstand * m, boden], 0, true), baender: 'gegner',
  });
}
```

`kampfFolge` ist rein: Anhalten heißt `t` festhalten, Nachspielen heißt dieselben Schritte wieder abspielen. Zwischen
zwei Schritten blendet sie `KAMPF_BLENDE` Sekunden über. `kampfGang` setzt die Schritte einer Seite zusammen: Ansage,
Ausführung, beim Sieg der Konter (`konterAb`), bei der Niederlage `getroffen` zum Treffer. Zurück in die Grundstellung
kehren die Ausführungen von selbst; nach dem letzten Gang folgen `aufgeben` bzw. `jubel` als weitere Schritte. Beide Figuren brauchen denselben Maßstab `m` (Pixel je Welt-Einheit); die Figuren baut die
App wie bisher (`papierfigur`), den Rahmen aus `bewegungsGrenzen` über die Kampfbewegungen.
