# 0063 – Fotomodus und Album: ein Foto ist ein Rezept

- Status: angenommen (Auftraggeber 2026-12-27: Pose, Album und Orte; Bau vor 1.0; Umsetzung abgenommen am 2026-12-28)
- Datum: 2026-12-27
- Betrifft: [Vorschlag und Spike](../vorschlaege/fotomodus.md), [Ideen-Pool](../ideen-pool.md#vom-auftraggeber-2026-11-11)

## Kontext

Der Spieler soll einen Drachen selbst in Pose stellen und ein Bild davon machen. Der Spike hat gezeigt: Eine vorhandene Pose mit wenigen Reglern genügt, und die Figur hält dabei zusammen.

## Entscheidung

1. **Pose wählen und anpassen** *(Auftraggeber)*: Ausgangspose, dann Regler. Kopf, Schweif und Flügel lassen sich auch direkt im Bild ziehen. Die Beine haben keinen Regler. Flugposen gibt es nur für Drachen, die fliegen können.
2. **Album im Spiel, jedes Bild als Datei** *(Auftraggeber)*: Es hat eine feste Zahl von Plätzen (`ALBUM`). Ist es voll, nimmt der Spieler selbst eines heraus; das Spiel wirft nie ein Foto weg.
3. **Orte nur, wo man war** *(Auftraggeber)*: Besucht genügt, wo eine Szene nichts abzuschließen hat. Hat sie einen Abschluss, zählt erst der, bei der Gruft also der Sieg über den Skelettdrachen. Das folgt aus den Daten der Szene, nicht aus einer zweiten Liste. Wie viele Orte fehlen, zeigt das Fenster ohne ihre Namen. Der Stall ist immer offen.
4. **Ein Foto ist ein Rezept** (Drache, Woche, Ort, Pose, Ausschnitt), kein Bild. Es braucht im Spielstand wenig Platz und wird jederzeit neu gemalt. Das Aussehen folgt aus Drache und Woche. Wer auf einem Foto ist, bleibt deshalb im Stand, auch nach dem Abschied (`archiv.ts`).
5. **Ohne Spielregeln:** Fotos kosten nichts, bringen nichts und verbrauchen keinen Zufall. Der Drache muss nur zu Hause sein. *(Vorschlag, mit G11 abgenommen)*

## Folgen

- Ändert sich später die Grafik oder eine Pose, ändern sich alte Fotos mit. Wer ein Bild genau so behalten will, lädt es herunter.
- Kennungen von Orten, Posen, Reglern und Formaten bleiben stabil; ein Foto mit unbekannter Kennung fällt beim Laden still weg.
- Im Jubel hebt jetzt kein Drache mehr den Flügel vors Gesicht, auch nicht im Bänderkampf.
- Nicht gebaut: Fotos im Lebensbuch, mehrere Drachen auf einem Bild, die Gesten der Schau mit demselben Baukasten.
