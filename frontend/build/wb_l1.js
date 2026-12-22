/* Arbeitsbuch A1 – Lektion 1 "Hallo, ich bin …". Eigene Übungen und eigene Hörtexte (kein Lehrwerk-Material).
   Typen: match (Wortzuordnung), mc (Multiple Choice), order (Satzbildung), fill (Lückentext),
   listen (Hörübung mit eigenem Text; Gerätestimme, Text nach der ersten Antwort sichtbar). */
const WB_LESSONS=[{
  id:'l1',no:1,title:'Hallo, ich bin …',goal:'Begrüßen, nach dem Namen fragen, sich vorstellen',
  sections:[
    {id:'a',title:'Begrüßen',items:[
      {id:'l1-match',type:'match',prompt:'Ordnen Sie die deutschen Wörter der passenden Bedeutung zu.',
       pairs:[['Guten Morgen','Xayrli tong'],['Guten Abend','Xayrli kech'],['Tschüs','Xayr'],['Danke','Rahmat'],['Bitte','Marhamat']],
       explain:'„Guten Morgen“ sagt man am Vormittag. „Guten Abend“ am Abend. „Tschüs“ ist die lockere Form von „Auf Wiedersehen“.'},
      {id:'l1-mc-morgen',type:'mc',prompt:'Sie kommen um 8 Uhr morgens in den Deutschkurs. Was sagen Sie?',
       options:['Guten Morgen!','Gute Nacht!','Auf Wiedersehen!','Danke!'],answer:0,
       explain:'Am Morgen sagt man „Guten Morgen!“. „Gute Nacht!“ sagt man vor dem Schlafengehen.'},
      {id:'l1-mc-name',type:'mc',prompt:'Wie fragen Sie höflich nach dem Namen einer Person?',
       options:['Wie heißen Sie?','Woher kommen Sie?','Wie alt sind Sie?','Was machen Sie?'],answer:0,
       explain:'„Wie heißen Sie?“ fragt nach dem Namen. „Woher kommen Sie?“ fragt nach dem Land.'}]},
    {id:'b',title:'Sich vorstellen',items:[
      {id:'l1-order-name',type:'order',prompt:'Bilden Sie den Satz: Ich heiße Lena.',
       words:['heiße','Lena','Ich'],answer:'Ich heiße Lena',
       explain:'Im Aussagesatz steht das Verb an zweiter Stelle: „Ich heiße …“. Das Subjekt „Ich“ steht vorn.'},
      {id:'l1-order-herkunft',type:'order',prompt:'Bilden Sie den Satz: Ich komme aus Usbekistan.',
       words:['aus','komme','Usbekistan','Ich'],answer:'Ich komme aus Usbekistan',
       explain:'„Ich komme aus …“ – das Verb steht auch hier an zweiter Stelle.'},
      {id:'l1-fill-heissen',type:'fill',prompt:'Ergänzen Sie: Ich ___ Max.',hint:'heißen, Ich-Form',
       accept:['heiße'],explain:'Bei „ich“ endet „heißen“ auf „-e“: ich heiße.'},
      {id:'l1-fill-kommen',type:'fill',prompt:'Ergänzen Sie: Woher ___ du?',hint:'kommen, du-Form',
       accept:['kommst'],explain:'Bei „du“ endet „kommen“ auf „-st“: du kommst.'},
      {id:'l1-fill-alt',type:'fill',prompt:'Ergänzen Sie: Ich bin 20 Jahre ___.',hint:'Wie alt sind Sie? → Ich bin … Jahre …',
       accept:['alt'],explain:'Das Alter drückt man mit „Ich bin … Jahre alt“ aus.'}]},
    {id:'c',title:'Zuhören',items:[
      {id:'l1-listen-herkunft',type:'listen',audio:'Hallo! Ich heiße Lisa. Ich komme aus Berlin. Ich bin vierundzwanzig Jahre alt.',
       prompt:'Woher kommt Lisa?',kind:'mc',options:['Berlin','Hamburg','Wien','Taschkent'],answer:0,
       explain:'Lisa sagt: „Ich komme aus Berlin.“'},
      {id:'l1-listen-name',type:'listen',audio:'Guten Tag! Mein Name ist Karim. Ich bin Student.',
       prompt:'Ergänzen Sie den Namen: Er heißt ___.',kind:'fill',accept:['Karim'],
       explain:'„Mein Name ist Karim“ bedeutet: Er heißt Karim.'}]}
  ]}];
