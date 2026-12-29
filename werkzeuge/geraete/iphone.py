#!/usr/bin/env python3
"""Steuert den Spiel-Tab in Safari auf einem per USB verbundenen iPhone (Web-Inspektor über pymobiledevice3).

  P=~/.local/share/pymobiledevice3-venv/bin/python
  $P werkzeuge/geraete/iphone.py [--tab 5183] url=<Adresse> warte=<s> js=<Datei|Ausdruck> foto=<Datei.png> …

Die Befehle laufen der Reihe nach. Es wird nur ein Tab angefasst, dessen Adresse den Text aus --tab enthält; andere
Tabs werden weder verändert noch ausgegeben. Der Tab muss offen und Safari im Vordergrund sein.
"""
import asyncio
import base64
import inspect
import json
import os
import sys

from pymobiledevice3.lockdown import create_using_usbmux
from pymobiledevice3.services.webinspector import WebinspectorService


async def main(tab, befehle):
    geraet = create_using_usbmux()
    geraet = await geraet if inspect.isawaitable(geraet) else geraet
    dienst = WebinspectorService(lockdown=geraet)
    await dienst.connect()
    seite, offen = None, []
    for _ in range(4):
        offen = await dienst.get_open_application_pages(timeout=2)
        seite = next((s for s in offen if 'Safari' in str(s) and tab in (s.page.web_url or '')), None)
        if seite:
            break
    if not seite:
        sys.exit(f'Kein Safari-Tab mit „{tab}“ in der Adresse ({len(offen)} Seiten sichtbar). Spiel am iPhone in Safari öffnen, Gerät entsperrt lassen.')
    sitzung = await dienst.inspector_session(seite.application, seite.page)
    await sitzung.runtime_enable()

    async def auswerten(code):
        return await sitzung.runtime_evaluate(code, return_by_value=True, repl=True)

    for befehl in befehle:
        name, wert = befehl.split('=', 1)
        if name == 'url':
            await sitzung.navigate_to_url(wert)
        elif name == 'warte':
            await asyncio.sleep(float(wert))
        elif name == 'js':
            code = open(wert).read() if os.path.isfile(wert) else wert
            # Ein Versprechen wird abgewartet. „await (…)“ läse Safari als Aufruf einer Funktion namens await, daher Promise.resolve
            print(await auswerten(f'await Promise.resolve((0, eval)({json.dumps(code)}))'), flush=True)
        elif name == 'foto':
            breite, hoehe = json.loads(await auswerten('JSON.stringify([innerWidth,innerHeight])'))
            antwort = await sitzung.send_command('Page.snapshotRect', x=0, y=0, width=breite, height=hoehe, coordinateSystem='Viewport')
            if 'params' in antwort:
                antwort = json.loads(antwort['params']['message'])
            bild = antwort.get('result', {}).get('dataURL')
            if not bild:
                sys.exit(f'kein Foto: {antwort}')
            with open(wert, 'wb') as datei:
                datei.write(base64.b64decode(bild.split(',')[1]))
            print(f'Foto {wert} ({breite} × {hoehe})', flush=True)
        else:
            sys.exit(f'unbekannter Befehl: {name}')
    await dienst.close()


if __name__ == '__main__':
    argumente = sys.argv[1:]
    tab = '5183'
    if argumente[:1] == ['--tab']:
        tab, argumente = argumente[1], argumente[2:]
    if not argumente:
        sys.exit(__doc__)
    asyncio.run(asyncio.wait_for(main(tab, argumente), 100))
