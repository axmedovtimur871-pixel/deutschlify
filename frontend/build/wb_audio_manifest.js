/* Hörübungen: Zuordnung Übung → Originalaufnahme (MP3 aus dem Netzwerk-Neu-Archiv).
   Status der Freigabe: pending_license = noch keine schriftliche Streaming-Freigabe.
   Solange file = null ist, wird KEIN Audio geladen oder ausgeliefert. Dateinamen: nur nach Zuordnungsliste (siehe docs).
   Eigene Übungen ohne Original-Entsprechung bekommen status no_match: keine Aufnahme, nur der eigene Text. */
const WB_AUDIO_BASE='audio/workbook/';
const WB_AUDIO_FILES={
  'l1-listen-herkunft':{file:null,status:'no_match',note:'Für diese eigene Übung gibt es keine Originalaufnahme. Lesen Sie den Text unten.'},
  'l1-listen-name':{file:null,status:'no_match',note:'Für diese eigene Übung gibt es keine Originalaufnahme. Lesen Sie den Text unten.'}
};
