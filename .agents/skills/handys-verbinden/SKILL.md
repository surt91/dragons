---
name: handys-verbinden
description: Das Spiel auf echten Handys prüfen und fernsteuern – Safari auf dem iPhone sowie Chrome und Firefox auf Android, per USB: App im Heimnetz ausliefern, Tab ansprechen, Bildschirmfotos und Messwerte holen. Lesen, bevor auf einem Handy oder Tablet auf Darstellungsfehler geprüft oder dort gemessen wird, und wenn ein angeschlossenes Gerät nicht erscheint.
---

# Handys verbinden

Beide Wege steuern einen offenen Tab über die Entwicklerwerkzeuge des Browsers: Adresse laden, JavaScript auswerten, Foto holen. Die Skripte liegen in `werkzeuge/geraete/` und fassen nur Tabs an, deren Adresse den Text aus `--tab` enthält (Standard `5183`, der Port der Auslieferung). Es sind private Geräte des Auftraggebers: nichts außerhalb des Spiel-Tabs öffnen, lesen oder verstellen; Fotos zeigen auf Android den ganzen Bildschirm samt Statusleiste, sie bleiben außerhalb des Repos.

## 1. App ausliefern

```bash
werkzeuge/leistung/bauen.sh <name>
```

```bash
node werkzeuge/geraete/ausliefern.mjs werkzeuge/leistung/ergebnis/apps/<name>
```

Das zweite Kommando läuft weiter (im Hintergrund starten, am Ende den eigenen Prozess beenden) und nennt die Adresse. Immer den Build nehmen, nicht den Devserver: Seine Zeiten sagen nichts, und über http führt Safari ab iOS 27 JavaScript ohne JIT aus ([Beobachtungen, Smartphone](../../../design/beobachtungen/oberflaeche-und-texte.md#smartphone)).

Das Zertifikat ist selbst ausgestellt. Jeder Browser warnt beim ersten Mal, und **die Warnung nimmt der Auftraggeber am Handy selbst an** („Details einblenden“ → „Website besuchen“). Solange sie steht, ist der Tab nicht ansprechbar. Es liegt unter `~/.local/share/drachen-geraete/` und wird wiederverwendet; neu gefragt wird, wenn der Rechner eine andere Adresse bekommt oder es nach 90 Tagen abläuft.

Für Android geht es einfacher über das Kabel: `ausliefern.mjs … --usb` stellt die App dem Handy als `http://localhost:5183` bereit. Das braucht weder WLAN (reißt es ab, zeigt der Tab „nicht erreichbar“) noch die Annahme eines Zertifikats.

## 2. iPhone (Safari)

Einmalig: am iPhone „Diesem Computer vertrauen“ und Einstellungen → Apps → Safari → Erweitert → „Web-Inspektor“ an; am Rechner `usbmuxd`, `libimobiledevice` und `pymobiledevice3` in einem eigenen Ordner (`~/.local/share/pymobiledevice3-venv`).

1. Verbindung prüfen: `idevice_id -l` nennt das Gerät, `idevicepair validate` die Kopplung.
2. Das iPhone bleibt entsperrt, das Spiel offen und Safari vorn. Einen ersten Tab öffnet der Auftraggeber, danach lädt das Skript darin Adressen.
3. Steuern:

```bash
~/.local/share/pymobiledevice3-venv/bin/python werkzeuge/geraete/iphone.py "url=<Adresse>/?demo=ausgebaut#/stall" warte=8 "js=JSON.stringify([innerWidth,innerHeight])" foto=/tmp/stall.png
```

Liefert `js` ein Versprechen, wartet das Skript auf das Ergebnis (auf Android ebenso, höchstens 60 s). Messungen über eine Minute im Tab starten, das Ergebnis dort ablegen (`sessionStorage`, übersteht ein Neuladen) und mit einem zweiten Aufruf holen; `iphone.py` bricht nach 100 s ab.

Stolpersteine:

- Meldet Safari „Load failed“ oder lädt nichts, hängt das iPhone oft im Gast-WLAN: Es muss im selben Netz sein wie der Rechner.
- Lädt `url=` nicht, hilft `"js=(()=>{setTimeout(()=>location.assign('<Adresse>'),50);return 'lädt'})()"`, jedes Mal mit neuer Nummer (`&l=…`).
- Das WLAN stockt manchmal mehrere Sekunden, die Seite bleibt so lange weiß. Vor dem Foto auf den Zustand warten (`[data-buehne][data-bereit=ja]`), nicht auf feste Zeiten.
- Ins Querformat dreht nur der Auftraggeber.

## 3. Android (Chrome und Firefox)

Einmalig: Entwickleroptionen → „USB-Debugging“ an und die Frage am Handy bestätigen; in Firefox zusätzlich Einstellungen → „Remote-Debugging via USB“.

1. Verbindung prüfen: `adb devices` nennt das Gerät mit `device` (`unauthorized`: Frage am Handy noch offen).
2. Steuern (`chrome` oder `firefox`):

```bash
node werkzeuge/geraete/android.mjs firefox "oeffnen=<Adresse>/?demo=ausgebaut#/stall" warte=10 "js=JSON.stringify([innerWidth,innerHeight])" foto=/tmp/stall.png
```

Chrome spricht das DevTools-Protokoll, Firefox ein eigenes; das Skript verdeckt den Unterschied. `oeffnen` legt jedes Mal einen neuen Tab an: danach im selben Tab mit `js=location.hash='#/…'` weitergehen. Angesprochen wird der vordere Spiel-Tab; einen bestimmten wählt `--tab l=7`, wenn die Adresse `&l=7` enthält. Am Ende die eigenen Tabs schließen.

**Querformat:** Ist die Drehsperre des Handys an, bleibt sie an. Das Spiel geht beim ersten Tippen ins Vollbild, erst dort darf die Seite sich drehen: vorher per `js` auf `fullscreenchange` lauschen und darin `screen.orientation.lock('landscape')` rufen, dann einmal tippen (`adb shell input tap 540 1900`). Kein eigenes `requestFullscreen` dazu, Firefox lehnt das zweite ab. Vor jeder Messung `innerWidth` prüfen: Hochformat und verdeckte Tabs liefern falsche Bildraten.

## Wenn ein Gerät fehlt

Zuerst `lsusb`: Steht es dort nicht (Android meist als „Google“, `18d1`), liegt es am Kabel (reine Ladekabel!), an der Buchse oder am USB-Hub, nicht an Freigaben; `journalctl -k` meldet dann oft „Maybe the USB cable is bad?“, und eine andere Buchse hilft. Steht es dort, aber nicht in `adb devices` bzw. `idevice_id -l`, fehlt die Freigabe am Gerät.

## Was prüfen

- **Vor Messungen** die eigenen alten Spiel-Tabs schließen, danach das Foto ansehen: Nach einem Absturz des Grafikprozesses fehlen die Drachen, und die Messwerte sehen zu gut aus.
- **Darstellung:** Stall, Händlerhof, Feldrennen (`#/minispiele?spiel=rennen&test=gut&feld=8&seed=3`), Schau, Kampf. Fotos ansehen: fehlende oder versetzte Stücke, Nähte, weiße Flächen, harte Schatten. Bewegte Szenen mehrmals aufnehmen. Minispiele je Spiel mit eigener Adresse neu laden (`?demo=ausgebaut&l=1#/minispiele?…`, Zahl hochzählen): Wechselt nur der Teil nach `#`, läuft das alte Spiel weiter. Im Smartphone-Querformat füllt das laufende Spiel dort den Bildschirm wie im Spiel. Auf einem Tablet danach `document.querySelector('canvas').scrollIntoView({block:'center'})`, sonst liegt die Leinwand unter dem Bildrand, und die Bildrate ist geschönt.
- **Tempo:** Bilder je Sekunde über `requestAnimationFrame` zählen, mehrere Läufe. Für einen Vergleich beide Builds nacheinander unter derselben Adresse ausliefern und die Reihenfolge der Szenen umkehren. Warme Geräte drosseln auf den halben Takt (Android: `adb shell dumpsys thermalservice`, „Thermal Status“ über 0); Gerät und Zustand dazuschreiben.
- Befunde mit Gerät, Browser und Datum in die [Beobachtungen, Smartphone](../../../design/beobachtungen/oberflaeche-und-texte.md#smartphone).
