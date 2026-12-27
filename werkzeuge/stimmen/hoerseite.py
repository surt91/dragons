#!/usr/bin/env python3
"""Baut eine Hörseite zum Auswählen: eine HTML-Datei mit eingebettetem Ton, auch fürs Handy.

    python3 werkzeuge/stimmen/hoerseite.py <seite.json> <ausgabe.html>

seite.json: {"titel": "…", "abschnitte": [{"titel": "…", "frage": "…", "text": "…", "blind": true, "proben": ["a.wav", …]}]}
Dateien relativ zur seite.json. Mit „blind“ wird gemischt, und der Dateiname erscheint erst im Ergebnisfeld.
Alle Aufnahmen werden auf dieselbe Lautstärke gebracht, sonst gewinnt die lauteste.
Abgespielt wird über WebAudio statt mit <audio>: In der Handy-Ansicht der Claude-App ist dessen Abspielknopf ausgegraut.
"""
import base64
import html
import json
import pathlib
import random
import subprocess
import sys

VORLAGE = """<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>__T__</title>
<style>body{font:16px/1.5 Georgia,serif;max-width:860px;margin:1rem auto;padding:0 1rem;background:#f6efe0;color:#33261a}section{background:#fffaf0;border:1px solid #cbb68f;border-radius:8px;padding:1rem;margin:1rem 0}h1,h2{color:#6b2f1e;margin:.2rem 0}blockquote{margin:.5rem 0;white-space:pre-line;font-style:italic}.p{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin:.9rem 0}.p b{min-width:1.2rem}.ab{display:flex;gap:.5rem;align-items:center;flex:1 1 240px;min-width:0}.ab button{font:inherit;width:3rem;height:2.6rem;border:1px solid #6b2f1e;border-radius:6px;background:#6b2f1e;color:#fffaf0}.ab input{flex:1;min-width:0;accent-color:#6b2f1e}.ab span{font-variant-numeric:tabular-nums}label{white-space:nowrap}textarea,input[type=text]{width:100%;box-sizing:border-box;font:inherit}textarea{height:8rem}</style>
<h1>__T__</h1><p>Je Abschnitt die beste Aufnahme wählen. Passt keine, bitte dazuschreiben, was fehlt.</p><div id="r"></div>
<section><h2>Deine Auswahl</h2><p>Text kopieren oder Bildschirmfoto schicken.</p><textarea readonly></textarea></section>
<script>const T=__D__;document.getElementById('r').innerHTML=__A__;const alle=q=>[...document.querySelectorAll(q)];
let ctx,jetzt=null;const puffer=[],zeit=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const halt=()=>{if(!jetzt)return;const j=jetzt;jetzt=null;j.q.onended=null;j.q.stop();j.e.querySelector('button').textContent='▶'};
const spiele=async(e,ab)=>{halt();ctx??=new AudioContext();ctx.resume();const i=+e.dataset.i;try{puffer[i]??=await ctx.decodeAudioData(Uint8Array.from(atob(T[i]),c=>c.charCodeAt(0)).buffer)}catch(f){e.querySelector('span').textContent='Fehler: '+f.message;return}
halt();const b=puffer[i];if(ab>=b.duration-.05)ab=0;const q=ctx.createBufferSource();q.buffer=b;q.connect(ctx.destination);q.onended=()=>{halt();e.querySelector('input').value=0};q.start(0,ab);jetzt={e,q,b,start:ctx.currentTime-ab};e.querySelector('button').textContent='❚❚'};
setInterval(()=>{if(!jetzt)return;const t=Math.min(ctx.currentTime-jetzt.start,jetzt.b.duration);jetzt.e.querySelector('input').value=t;jetzt.e.querySelector('span').textContent=zeit(t)+' / '+zeit(jetzt.b.duration)},100);
alle('.ab').forEach(e=>{const r=e.querySelector('input');e.querySelector('button').onclick=()=>jetzt?.e===e?halt():spiele(e,+r.value);r.oninput=v=>{v.stopPropagation();if(jetzt?.e===e)halt()};r.onchange=()=>spiele(e,+r.value)});
const z=()=>{document.querySelector('textarea').value=alle('section[data-t]').map(s=>{const w=s.querySelector('input[type=radio]:checked')?.closest('.p'),n=s.querySelector('input[type=text]').value;return s.dataset.t+': '+(w?w.querySelector('b').textContent+' ('+w.dataset.m+')':'keine')+(n?' – '+n:'')}).join('\\n')};document.getElementById('r').addEventListener('input',z);z();</script></html>"""


TOENE = []


def ton(datei):
    mp3 = subprocess.run(["ffmpeg", "-v", "error", "-i", datei, "-af", "loudnorm=I=-19:TP=-2:LRA=11", "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k", "-f", "mp3", "-"], capture_output=True, check=True).stdout
    dauer = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", datei], capture_output=True, check=True, text=True).stdout)
    TOENE.append(base64.b64encode(mp3).decode())
    zeit = f"{int(dauer) // 60}:{int(dauer) % 60:02}"
    return f'<div class="ab" data-i="{len(TOENE) - 1}"><button type="button" aria-label="Abspielen">▶</button><input type="range" min="0" max="{dauer:.2f}" step="0.01" value="0" aria-label="Stelle"><span>0:00 / {zeit}</span></div>'


quelle, ziel = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
seite, teile = json.loads(quelle.read_text()), []
for nr, a in enumerate(seite["abschnitte"]):
    proben = list(a["proben"])
    if a.get("blind"):
        random.shuffle(proben)
    zeilen = "".join(
        f'<div class="p" data-m="{html.escape(pathlib.Path(p).stem)}"><b>{chr(65 + i)}</b>{ton(quelle.parent / p)}'
        f'<label><input type="radio" name="a{nr}"> {"diese" if len(proben) > 1 else "passt"}</label></div>'
        for i, p in enumerate(proben)
    )
    teile.append(f'<section data-t="{html.escape(a["titel"])}"><h2>{html.escape(a["titel"])}</h2><div>{html.escape(a["frage"])}</div><blockquote>{html.escape(a["text"])}</blockquote>{zeilen}<input type="text" placeholder="Anmerkung"></section>')
ziel.write_text(VORLAGE.replace("__T__", html.escape(seite["titel"])).replace("__D__", json.dumps(TOENE)).replace("__A__", json.dumps("".join(teile), ensure_ascii=False).replace("</", "<\\/")))
print(f"{ziel}: {ziel.stat().st_size / 1e6:.1f} MB")
