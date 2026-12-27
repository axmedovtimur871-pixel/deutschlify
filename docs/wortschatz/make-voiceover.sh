#!/usr/bin/env bash
# Erzeugt die deutsche Sprecher-Tonspur für Teil 1 (Szenen 1–4) und mischt sie
# mit der stummen Rohaufnahme zu assets/wortschatz/tutorial-part1.mp4.
#
# Verwendete TTS-Engine: espeak-ng + mbrola (deutsche Diphon-Stimme mb-de7).
# Das ist eine echte, offline verfügbare Sprachsynthese – kein lautloser Clip,
# keine simulierte Tonspur. Für Studio-Qualität kann dieselbe Pipeline mit einer
# Cloud-Stimme (OpenAI/NeuronAI/Google TTS) betrieben werden, sobald ein API-Key
# bzw. ein Edge-Function-Secret konfiguriert ist (NEURONAI_API_KEY / OPENAI_API_KEY).
#
# Voraussetzungen: espeak-ng, mbrola, mbrola-de7, ffmpeg.
#   apt-get install -y espeak-ng mbrola mbrola-de7
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/vo

say() { # $1=index $2=text
  espeak-ng -v mb-de7 -s 150 -p 42 "$2" -w out/vo/raw_$1.wav
  ffmpeg -y -i out/vo/raw_$1.wav -af "highpass=f=70,lowpass=f=8000,dynaudnorm=f=200:g=5,volume=1.4" \
    -ar 44100 -ac 2 out/vo/s$1.wav
}

say 1 "Willkommen bei Mein Wortschatz von Deutsch Kompass. Hier kannst du deinen deutschen Wortschatz systematisch erweitern, neue Wörter entdecken und deinen persönlichen Lernfortschritt verfolgen."
say 2 "Wähle zunächst ein Thema aus, das dich interessiert. Ob Bildung, Beruf, Umwelt oder Gesellschaft: Du kannst deinen Wortschatz thematisch und gezielt erweitern."
say 3 "Jeder Eintrag hilft dir, ein Wort richtig zu verstehen. Du lernst nicht nur die Übersetzung, sondern auch den Artikel, die Pluralform, die Verwendung im Satz und verwandte Wörter."
say 4 "Mit der Suchfunktion findest du Wörter schnell. Über die Niveaustufen kannst du passende Vokabeln für dein Sprachniveau auswählen."

# Tonspur: jede Szene an ihrer Szenengrenze platzieren (+0,5 s Vorlauf).
# Szenengrenzen (s): 0 / 14.6 / 28.2 / 44.1 / Ende 55.1
ffmpeg -y -i out/vo/s1.wav -i out/vo/s2.wav -i out/vo/s3.wav -i out/vo/s4.wav -filter_complex \
"[0]adelay=500|500[a0];[1]adelay=15100|15100[a1];[2]adelay=28700|28700[a2];[3]adelay=44600|44600[a3];\
[a0][a1][a2][a3]amix=inputs=4:normalize=0,apad,atrim=0:55.1,asetpts=N/SR/TB[a]" \
-map "[a]" -ar 44100 -ac 2 out/voice.wav

# Mux mit der stummen Rohaufnahme (out/vid_only.mp4, 1920x1080, 55.1 s):
ffmpeg -y -i out/vid_only.mp4 -i out/voice.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 160k -movflags +faststart ../../assets/wortschatz/tutorial-part1.mp4

echo "Fertig -> assets/wortschatz/tutorial-part1.mp4"
