#!/usr/bin/env python3
"""Baut eine Hörseite zum Auswählen: eine HTML-Datei mit eingebettetem Ton, auch fürs Handy.

    python3 werkzeuge/stimmen/hoerseite.py <seite.json> <ausgabe.html>

seite.json: {"titel": "…", "abschnitte": [{"titel": "…", "frage": "…", "text": "…", "blind": true, "proben": ["a.wav", …]}]}
Dateien relativ zur seite.json. Mit „blind“ wird gemischt, und der Dateiname erscheint erst im Ergebnisfeld.
Alle Aufnahmen werden auf dieselbe Lautstärke gebracht, sonst gewinnt die lauteste.
Die Abspieler setzt ein Skript ein: Mit Ton fest im HTML ließen sie sich auf dem Handy des Auftraggebers nicht antippen (Ursache nur vermutet).
"""
import base64
import html
import json
import pathlib
import random
import subprocess
import sys

VORLAGE = """<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>__T__</title>
<style>body{font:16px/1.5 Georgia,serif;max-width:860px;margin:1rem auto;padding:0 1rem;background:#f6efe0;color:#33261a}section{background:#fffaf0;border:1px solid #cbb68f;border-radius:8px;padding:1rem;margin:1rem 0}h1,h2{color:#6b2f1e;margin:.2rem 0}blockquote{margin:.5rem 0;white-space:pre-line;font-style:italic}.p{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin:.9rem 0}.p b{min-width:1.2rem}audio{height:40px;flex:1 1 240px;min-width:0}label{white-space:nowrap}textarea,input[type=text]{width:100%;box-sizing:border-box;font:inherit}textarea{height:8rem}</style>
<h1>__T__</h1><p>Je Abschnitt die beste Aufnahme wählen. Passt keine, bitte dazuschreiben, was fehlt.</p><div id="r"></div>
<section><h2>Deine Auswahl</h2><p>Text kopieren oder Bildschirmfoto schicken.</p><textarea readonly></textarea></section>
<script>document.getElementById('r').innerHTML=__A__;const alle=q=>[...document.querySelectorAll(q)];alle('audio').forEach(a=>{a.addEventListener('play',()=>alle('audio').forEach(b=>b!==a&&b.pause()));a.addEventListener('error',()=>a.insertAdjacentText('afterend','Lässt sich hier nicht abspielen: '+(a.error?.message||a.error?.code)),{once:true})});
const z=()=>{document.querySelector('textarea').value=alle('section[data-t]').map(s=>{const w=s.querySelector('input:checked')?.closest('.p'),n=s.querySelector('input[type=text]').value;return s.dataset.t+': '+(w?w.querySelector('b').textContent+' ('+w.dataset.m+')':'keine')+(n?' – '+n:'')}).join('\\n')};document.getElementById('r').addEventListener('input',z);z();</script></html>"""


def ton(datei):
    mp3 = subprocess.run(["ffmpeg", "-v", "error", "-i", datei, "-af", "loudnorm=I=-19:TP=-2:LRA=11", "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k", "-f", "mp3", "-"], capture_output=True, check=True).stdout
    return "data:audio/mpeg;base64," + base64.b64encode(mp3).decode()


quelle, ziel = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
seite, teile = json.loads(quelle.read_text()), []
for nr, a in enumerate(seite["abschnitte"]):
    proben = list(a["proben"])
    if a.get("blind"):
        random.shuffle(proben)
    zeilen = "".join(
        f'<div class="p" data-m="{html.escape(pathlib.Path(p).stem)}"><b>{chr(65 + i)}</b><audio controls preload="none" src="{ton(quelle.parent / p)}"></audio>'
        f'<label><input type="radio" name="a{nr}"> {"diese" if len(proben) > 1 else "passt"}</label></div>'
        for i, p in enumerate(proben)
    )
    teile.append(f'<section data-t="{html.escape(a["titel"])}"><h2>{html.escape(a["titel"])}</h2><div>{html.escape(a["frage"])}</div><blockquote>{html.escape(a["text"])}</blockquote>{zeilen}<input type="text" placeholder="Anmerkung"></section>')
ziel.write_text(VORLAGE.replace("__T__", html.escape(seite["titel"])).replace("__A__", json.dumps("".join(teile), ensure_ascii=False).replace("</", "<\\/")))
print(f"{ziel}: {ziel.stat().st_size / 1e6:.1f} MB")
