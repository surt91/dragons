# Gemalte Teile (Vorlage, nicht im Spiel)

Die Graustufen-Malerei der Teilebibliothek aus der Zeit vor dem Papiertheater, erzeugt von
`werkzeuge/teile/teile_aufbereiten.py`. Das Spiel lädt diese Bilder nicht: Der Renderer zeichnet nur noch die
Federzeichnungen aus `../teile/` (ADR 0015), und kein Modul unter `src/` verweist hierher.

Der Ordner bleibt als **Vorlage**: `prototypen/spikes/papierdrache/teile_umzeichnen.py` zeichnet aus diesen Bildern die
Papierteile in `../teile/` um (deckungsgleich, gleiche Maße und gleiches Alpha); die Herkunft steht je Teil in
`../teile/<rolle>.json` (`vorlage`). Wer ein Teil neu umzeichnet oder eine neue Rolle anlegt, braucht hier die gemalte
Fassung.
