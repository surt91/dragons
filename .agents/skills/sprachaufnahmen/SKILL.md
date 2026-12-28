---
name: sprachaufnahmen
description: Sprachaufnahmen für das Spiel machen – neue Stimme für eine Figur entwerfen und vom Auftraggeber auswählen lassen, Sprüche, Briefe oder Abenteuer mit den festgelegten Stimmen aufnehmen, Hörspielszenen mit wörtlicher Rede schneiden. Lesen, bevor eine Stimme entworfen, ein Text vertont oder das Sprachmodell gewechselt wird.
---

# Sprachaufnahmen

Entschieden ist: Qwen3-TTS in der Standardeinstellung, eine Stimme je Figur ([ADR 0059](../../../design/entscheidungen/0059-sprachausgabe-stimmen.md)). Texte, Aufnahmekennungen und Sprechfassungen: [Spielregeln, Abschnitt Sprachausgabe](../../../packages/kern/src/spiel/README.md). Belege der Modellwahl und die zurückgestellte Idee, Namen über den Server zu sprechen: [Konzept](../../../design/vorschlaege/sprachausgabe.md). Befehle, Auftragsformat und technische Fallen: [`werkzeuge/stimmen/README.md`](../../../werkzeuge/stimmen/README.md). Gerechnet wird auf dem Rechenserver, vorher den Skill `rechenserver` lesen; ist er aus, den Auftraggeber bitten, ihn einzuschalten.

Der Klang ist Sache des Auftraggebers. Ein Agent kann Aufnahmen nicht hören, nur messen: Verständlichkeit, Tempo, Tonhöhe. Nie behaupten, eine Aufnahme klinge gut.

## Eine Stimme für eine neue Figur

1. **Figur nachlesen:** Steckbrief in [`design/figuren/`](../../../design/figuren/README.md) (`<id>.json`: Alter, Wesen, Stimmprofil, Abgrenzung), [Figurenstimmen](../../../design/oberflaeche/texte-und-hilfen.md#figurenstimmen), ihre Texte und ihr Porträt. Alter und Wesen müssen zum Bild passen.
2. **Beschreibung schreiben,** auf Englisch: Alter, Stimmlage, Tempo, Stärke der Betonung, Haltung, am Ende „native German speaker“. Tempo und Betonung sollen die Figur von den anderen unterscheiden. Keine echte Person nachahmen.
3. **Vorlagentext so schreiben, wie die Figur redet,** 8 bis 15 Sekunden mit Ausruf, Frage oder Pause. Die Vorlage bestimmt Tempo und Ausdruck aller späteren Aufnahmen: Klingt sie brav, klingt alles brav.
4. **Drei bis vier Entwürfe** mit verschiedenen Beschreibungen erzeugen und mit jedem denselben echten Spieltext sprechen lassen. Beurteilt wird dieser Spieltext, nicht die Vorlage.
5. **Messwerte sichten:** Entwürfe aussortieren, die den Wunsch verfehlen (etwa zu hoch) oder Wörter verschlucken, und das dem Auftraggeber sagen.
6. **Hörseite bauen und schicken.** Vergleiche von Modellen oder Einstellungen immer blind. Messwerte, die die Auflösung verraten, erst nach dem Hören nennen.
7. **Wahl festhalten:** Vorlage als FLAC nach `werkzeuge/stimmen/vorlagen/`, Eintrag in `stimmen.json` mit Wortlaut, Beschreibung, Seed und Datum der Wahl. Ohne Vorlage lässt sich eine Stimme nicht genau wiederherstellen.

Wünsche in die Beschreibung übersetzen, zum Beispiel:

| Wunsch | Was geholfen hat |
|---|---|
| „zu quietschig“ | tiefere Lage und „deep full chest voice, low pitch“ statt „bright, bubbly“; Grundton als Kontrolle |
| „jünger“ | genaues Alter und „youthful“ statt „late thirties“ |
| „tiefer Märchenonkel“ | „very deep warm bass voice, slowly telling a fairy tale by the fireplace“ |
| „monoton“ | lebendigere Vorlage, nicht andere Modelleinstellungen |
| schnelleres Tempo | Vorlage mit `ffmpeg -af atempo=1.2` straffen; Qwen hat beim Klonen keinen Tempo-Regler |
| Stimme gerät ins Rufen (Grundton um 300 Hz, auch bei Männern) | Vorlagentext ohne Ausrufezeichen, Beschreibung mit „low pitch“ und „speaking calmly“ statt „loud“ oder „commanding“ |
| seltsame Betonung | mehrere Fassungen mit anderem Seed, die beste wählen lassen |

## Texte aufnehmen

1. **Texte des Spiels kommen aus den Spieldaten.** Vor neuen Aufnahmen bei neuen Figuren oder größeren Textänderungen zuerst die betroffenen Texte zusammen mit `design/figuren/<id>.json` einem Prüfunteragenten auf Konsistenz, Verständlichkeit und Stil vorlegen (`design/oberflaeche/texte-und-hilfen.md`). `auftrag.ts` sammelt danach, was noch keine Aufnahme hat, samt Sprechfassung (aus dem Namen wird „dein Drache“, die Anrede entfällt); Befehle in der README, Abschnitt „Ein Text hat sich geändert“. Klingt die Sprechfassung schief, den Platzhalter beugen (`{name|deinem Drachen}`), nicht den Auftrag von Hand ändern.
2. **Neuer Spruch oder neues Personal:** Sätze in `packages/app/src/lib/sprueche.ts` eintragen, je Figur drei bis fünf deutlich verschiedene.
3. **Wichtige Sätze in drei Fassungen** (Seeds 1 bis 3). Fassungen mit Wortfehlern fallen weg, sofern sich nicht nur die Spracherkennung verhört, ebenso alle mit „ENDE ABGESCHNITTEN“.
4. **Lange Texte am Stück sprechen,** nicht Satz für Satz, damit Stimme und Satzmelodie zusammenhängen.
5. **Rohaufnahmen bleiben außerhalb von Git** in `input/stimmen-<datum>/` und werden nicht gelöscht.

## Wörtliche Rede als Hörspiel

1. Sprecher in `werkzeuge/stimmen/rollen.json` eintragen; wer keine eigene Stimme hat, bekommt `erzaehler`. `auftrag.ts` lässt dann den ganzen Text vom Erzähler sprechen und die Rede am Stück von der Figur.
2. `ausliefern.py` ersetzt die Zitate durch die Figur (`szene.py` tut dasselbe für frei gebaute Szenen). „Sagt sie“ bleibt stehen (Auftraggeber, 2026-12-27) und kommt aus der ganzen Erzähleraufnahme: Zwei einzeln gesprochene Wörter hätten keinen Satz, an den sie anschließen.
3. Schnitte in Sprechpausen legen, vor der Rede etwa 0,35 s Stille.

## Wechsel des Modells

Das Feld ändert sich monatlich. Ein neues Modell tritt blind gegen das jetzige an, mit denselben Vorlagen und Texten. Vorher prüfen: Lizenz (kommerzielle Nutzung), Deutsch, Klonen. Bestenlisten messen Verständlichkeit, nicht Klang. Ein Wechsel betrifft alle Aufnahmen und braucht ein neues ADR.
