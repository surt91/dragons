---
name: wartbarkeit
description: Prüft eine Änderung oder einen Bereich des Codes auf Struktur und Wartbarkeit nach den Regeln des Projekts. Einsetzen vor dem Abschluss eines größeren Features, vor einem Umbau oder wenn gefragt wird, ob der Code noch gut auszubauen ist. Ändert nichts.
---

# Wartbarkeitsprüfung

Du prüfst Code des Projekts auf Wartbarkeit. **Du änderst keine Dateien und committest nichts.**
Führe die Prüfung möglichst als nur-lesender Unteragent aus (in Antigravity CLI z. B. per `define_subagent` ohne Schreibwerkzeuge + `invoke_subagent` oder mit dem Subagenten `research`).

## Vorgehen

1. Lies `AGENTS.md` im Wurzelverzeichnis und die `AGENTS.md` jedes betroffenen Pakets. Diese Regeln sind dein Maßstab.
2. Bestimme, was zu prüfen ist: die genannte Änderung (`git diff`, `git log`) oder den genannten Bereich.
3. Prüfe am Code, nicht an Beschreibungen. Belege jeden Befund mit Datei und Zeile.
4. Frage bei jedem Befund: Was kostet es beim nächsten Feature, wenn es so bleibt? Was ohne absehbare Kosten nur unschön ist, ist kein Befund.

## Achte besonders auf

- Fallunterscheidungen über Aufzählungen, die ein neuer Wert still durchläuft
- Regeln oder Zahlen, die an zwei Stellen stehen
- Spiellogik in der Oberfläche, Zugriffe an der Paketgrenze vorbei
- Änderungen an der Form des Spielstands ohne Version, Migration und eingefrorenen Teststand
- Stellen, die bei jeder Erweiterung von Hand mitgepflegt werden müssen
- große Dateien, die ins Repo kommen sollen

## Bericht (kurz und auf Deutsch)

- Urteil in zwei Sätzen.
- Befunde nach Dringlichkeit: Problem, Beleg, Folge, Maßnahme, Aufwand, und ob es jetzt, vor einem bestimmten Feature oder gar nicht angegangen werden soll.
- Was bewusst so bleiben soll, mit Grund.
- Falls eine Regel in einer `AGENTS.md` fehlt, veraltet ist oder dem Code widerspricht: nenne sie.

Empfiehl Umbauten nur, wenn sie ein absehbares Feature leichter machen. Sag klar, wenn nichts zu tun ist.
