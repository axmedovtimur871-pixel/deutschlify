#!/usr/bin/env bash
# Erzeugt die deutsche Sprecher-Tonspur für Teil 1 (Szenen 1–4) und mischt sie
# mit der stummen Rohaufnahme zu assets/wortschatz/tutorial-part1.mp4.
#
# Stimme: gTTS (Google Text-to-Speech, Sprache "de") – eine natürliche, hörbare
# Stimme. Benötigt Netzzugang zu translate.google.com.
#   pip install gTTS   ·   apt-get install -y ffmpeg
#
# Alternativen für Studio-Qualität (dieselbe Mix-Pipeline), sobald ein Key/Secret
# vorliegt: OpenAI /functions/v1/voice, NeuronAI /functions/v1/tts (NEURONAI_API_KEY),
# oder Google Cloud TTS (texttospeech.googleapis.com). Als reiner Offline-Fallback
# ohne jeden Netzzugang: espeak-ng + mbrola (mb-de7) – klingt allerdings robotisch.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/vo

python3 - <<'PY'
from gtts import gTTS
import os
texts={
1:"Willkommen bei Mein Wortschatz von Deutsch Kompass. Hier kannst du deinen deutschen Wortschatz systematisch erweitern, neue Wörter entdecken und deinen persönlichen Lernfortschritt verfolgen.",
2:"Wähle zunächst ein Thema aus, das dich interessiert. Ob Bildung, Beruf, Umwelt oder Gesellschaft: Du kannst deinen Wortschatz thematisch und gezielt erweitern.",
3:"Jeder Eintrag hilft dir, ein Wort richtig zu verstehen. Du lernst nicht nur die Übersetzung, sondern auch den Artikel, die Pluralform, die Verwendung im Satz und verwandte Wörter.",
4:"Mit der Suchfunktion findest du Wörter schnell. Über die Niveaustufen kannst du passende Vokabeln für dein Sprachniveau auswählen.",
}
os.makedirs("out/vo",exist_ok=True)
for i,t in texts.items():
    gTTS(t,lang="de",slow=False).save(f"out/vo/g{i}.mp3")
    print("ok",i)
PY

# auf einheitliche Lautheit bringen (wav 44.1k stereo)
for i in 1 2 3 4; do
  ffmpeg -y -i out/vo/g$i.mp3 -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100" -ac 2 out/vo/n$i.wav
done

# Tonspur: jede Szene an ihrer Szenengrenze platzieren (+0,5 s Vorlauf).
# Szenengrenzen (s): 0 / 14.6 / 28.2 / 44.1 / Ende 55.1
ffmpeg -y -i out/vo/n1.wav -i out/vo/n2.wav -i out/vo/n3.wav -i out/vo/n4.wav -filter_complex \
"[0]adelay=500|500[a0];[1]adelay=15100|15100[a1];[2]adelay=28700|28700[a2];[3]adelay=44600|44600[a3];\
[a0][a1][a2][a3]amix=inputs=4:normalize=0,apad,atrim=0:55.1,asetpts=N/SR/TB[a]" \
-map "[a]" -ar 44100 -ac 2 out/voice.wav

# Mux: Video aus der vorhandenen Datei übernehmen, neue Tonspur einsetzen.
ffmpeg -y -i ../../assets/wortschatz/tutorial-part1.mp4 -i out/voice.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -movflags +faststart out/tutorial-part1.new.mp4
mv out/tutorial-part1.new.mp4 ../../assets/wortschatz/tutorial-part1.mp4

echo "Fertig -> assets/wortschatz/tutorial-part1.mp4"
