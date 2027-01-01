# 0057 – Zweige und Releases ab 1.0

- Status: angenommen (Auftraggeber am 2026-12-26: `develop` für den Alltag, Release durch Merge auf `main` mit semantischer Versionsnummer, als GitHub Action); gilt ab 1.0, bis dahin bleibt der Ablauf in der Wurzel-`AGENTS.md`
- Datum: 2026-12-26
- Betrifft: `.github/workflows/`, `werkzeuge/release/`, [Roadmap](../roadmap.md)

## Kontext

Bis 1.0 geht alles direkt auf `main`. Sobald Spieler das Spiel über GitHub Pages öffnen, muss `main` das sein, was sie gerade spielen, und ein Fehler darin muss sich beheben lassen, während die nächste Fassung noch halb fertig ist. Die bisherige Action hätte in einem öffentlichen Repo jeden Push auf `main` veröffentlicht.

## Entscheidung

1. **`develop`** ist der Zweig für den Alltag: kleine Commits wie bisher auf `main`. Die Action prüft und veröffentlicht nichts.
2. **`main`** bekommt nur Releases, per Pull-Request von `develop` und mit einem Merge-Commit (kein Squash: Die Änderungsliste liest die einzelnen Commits).
3. **Dringende Korrekturen** gehen als `hotfix/…` von `main` ab, per Pull-Request zurück nach `main`, und danach wird `main` nach `develop` geführt.
4. **Die Nummer steht nur in `packages/app/package.json`** und wird von Hand gesetzt, im Release-Pull-Request. Das Menü zeigt sie.
   - Patch: nur Korrekturen.
   - Minor: neue Funktionen, alte Spielstände laden weiter.
   - Major: ein Umbruch, etwa wenn alte Spielstände nicht mehr laden.
5. **Die Release-Action** (`release.yml`) prüft bei jedem Merge auf `main` Nummer, Typen, Tests, Build und Rauchtest, veröffentlicht auf GitHub Pages und legt danach Tag und GitHub-Release mit den Änderungen an. Ist die Nummer nicht höher als das letzte Release, bricht sie ab; der Pull-Request zeigt das schon vorher.
6. **Veröffentlicht wird eine eigene Fassung ohne Entwicklerhilfen** (`build:release`; Auftraggeber 2026-12-28): keine Vorführstände, keine vorbereiteten Spielstände, keine Entwicklerseite. Am Ende jedes solchen Builds läuft die Release-Prüfung (`werkzeuge/release/build-pruefen.mjs`; Wunsch des Auftraggebers 2026-12-28): Sie bricht ab, wenn fremde oder ungenutzte Dateien und Herkunftsangaben drinstecken oder Start und Worker zu schwer werden. Wie viel das Vorladen höchstens holt, begrenzt `packages/app/test/vorladen.test.ts`. Beides läuft in der CI, also vor jedem Release. Der gewöhnliche Build behält sie, weil Rauchtest und Abschlussprüfung sie brauchen.
7. **Die Abschlussprüfung** mit Grafikkarte, auch in Firefox, läuft vor dem Release-Pull-Request lokal auf `develop`.

## Ein Release machen

1. Auf `develop`: `npm version <nummer> -w packages/app --no-git-tag-version`, als `chore: Version <nummer>` committen.
2. `werkzeuge/abschluss.sh` und `werkzeuge/abschluss.sh --firefox`, dann pushen.
3. Pull-Request `develop` → `main`; sind die Prüfungen grün, mit Merge-Commit zusammenführen. Das entscheidet der Auftraggeber.

## Umstellung mit 1.0

- [x] Offenes vor 1.0 aus der [Roadmap](../roadmap.md) ist erledigt, das Spielstandformat eingefroren ([Technik und Pflege](../beobachtungen/technik-und-pflege.md))
- [x] `develop` von `main` anlegen und pushen, in GitHub als Standardzweig setzen
- [x] In GitHub `main` schützen: nur per Pull-Request, Prüfungen müssen grün sein
- [x] Mit 1.0 wird das Spiel über GitHub Pages veröffentlicht (Auftraggeber 2027-01-01)
- [x] Repo öffentlich schalten (Auftraggeber einverstanden, 2027-01-01). Sichtbar werden die ganze Historie, Entwürfe und die E-Mail-Adresse in allen Commits; eine Suche nach Schlüsseln und Zugangsdaten in Stand und Historie fand nichts (2027-01-01). Die Alternative, privat zu bleiben, braucht für Pages einen bezahlten Tarif, und die Bedingung `!github.event.repository.private` in `release.yml` muss weg
- [x] Lizenz festgelegt: Code unter AGPL-3.0, Medien ohne Freigabe (Auftraggeber 2027-01-01; [Überblick](../../LIZENZEN.md))
- [x] README auffrischen
- [x] Musikstücke ohne Abgleich mit bekannten Werken und Bilder aus Qwen-Image 2.1 trotz unklarer Lizenz ausliefern: Risiko trägt der Auftraggeber bewusst (2027-01-01) ([Klang und Musik](../oberflaeche/klang-und-musik.md#musik))
- [x] Settings → Pages → Source: „GitHub Actions“
- [x] Wurzel-`AGENTS.md`, Skill `abschnitt-abschliessen` und Paket-`AGENTS.md`: `main` als Arbeitszweig durch `develop` ersetzen
- [x] Release 1.0.0 nach der Anleitung oben (2027-01-01)

## Verworfen

- *Nummer aus den Commits ableiten (etwa semantic-release):* Ob ein Spielstand noch lädt, sieht man einer Commit-Zeile nicht sicher an.
- *Release über einen von Hand gesetzten Tag:* Tag und Nummer im Spiel könnten auseinanderlaufen.
- *Abschlussprüfung in der Action:* Sie braucht eine Grafikkarte.

## Konsequenzen

- Unter 1.0.0 legt die Action kein Release an und veröffentlicht nichts, auch wenn das Repo öffentlich wird.
- Solange das Repo privat ist, entsteht ab 1.0.0 nur Tag und GitHub-Release.
- Spielstände hängen an der Webadresse. Ein Umzug nimmt sie nicht mit, außer als Datei.
