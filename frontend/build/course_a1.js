/* ---------- A1 course: lessons 1–4 (the rest are announced, not yet written) ----------
   Content is original DEUTSCH KOMPASS material. Grammar explanations are in Uzbek. Each lesson has a video
   placeholder with its script (no video file exists yet), vocabulary with pronunciation by the device voice,
   examples, a dialogue, four exercises with immediate feedback, and a test. A lesson is completed only when its
   test is passed and all its exercises were answered. Progress is saved in course_lesson_progress (per user). */
const A1_LESSONS=[
{no:1,title:'Begrüßung und Vorstellung',
 video:{script:'Teacher: Willkommen! Heute lernen wir, wie man sich auf Deutsch begrüßt und vorstellt. Hören Sie zu und sprechen Sie nach. "Hallo, ich heiße Anna." Erklärung: "heißen" bedeutet "ism bo‘lmoq". "sein" bedeutet "bo‘lmoq", "kommen" bedeutet "kelmoq". Beispiel: "Ich bin Anna. Ich komme aus Taschkent." Aussprache: das "ch" in "ich" ist weich; das "r" in "Tschüss" ist kurz. Dialog: Anna und Max treffen sich. Zusammenfassung: Hallo, ich heiße ..., ich komme aus ..., freut mich!'},
 grammar:[
  {t:'Das Verb „sein“ (bo‘lmoq)',uz:'„sein“ — men kimman, sen kimsan, u kim ekanini aytish uchun ishlatiladi. Gapda u ikkinchi o‘rinda turadi.',
   table:[['ich','bin'],['du','bist'],['er / sie / es','ist'],['wir','sind'],['ihr','seid'],['sie / Sie','sind']],
   pos:['Ich bin Anna.','Du bist Max.'],neg:['Ich bin nicht Lehrer.'],mistakes:['„Ich bist“ deb yozmang — to‘g‘ri shakli „Ich bin“.']},
  {t:'Das Verb „heißen“ (ism bo‘lmoq)',uz:'„heißen“ — ismingizni aytish uchun. „Wie heißt du?“ — Ismingiz nima?',
   table:[['ich','heiße'],['du','heißt'],['er / sie / es','heißt'],['wir','heißen'],['ihr','heißt'],['sie / Sie','heißen']],
   pos:['Ich heiße Anna.','Wie heißt du?'],neg:['Ich heiße nicht Max.'],mistakes:['„Ich bin heiße Anna“ emas — faqat „Ich heiße Anna“.']},
  {t:'Das Verb „kommen“ (kelmoq)',uz:'„kommen“ — qayerdan kelganingizni aytish uchun. „aus“ + mamlakat = ... dan.',
   table:[['ich','komme'],['du','kommst'],['er / sie / es','kommt'],['wir','kommen'],['ihr','kommt'],['sie / Sie','kommen']],
   pos:['Ich komme aus Usbekistan.','Woher kommst du?'],neg:['Ich komme nicht aus Berlin.'],mistakes:['„Ich komme von Usbekistan“ emas — „aus“ ishlating.']},
  {t:'Personalpronomen (kim?)',uz:'Olmoshlar: ular ot o‘rnida turadi. „Sie“ (katta harf bilan) — rasmiy „siz“.',
   table:[['ich','men'],['du','sen'],['er','u (erkak)'],['sie','u (ayol)'],['es','u (narsa)'],['wir','biz'],['ihr','siz (ko‘plik)'],['sie','ular'],['Sie','Siz (rasmiy)']],
   pos:['Er heißt Max. Sie kommt aus Berlin.'],neg:[],mistakes:['„Sie“ kichik harf bilan — ko‘plik (ular); katta harf bilan — rasmiy „siz“.']}
 ],
 vocab:[
  ['Hallo','Salom','','','Hallo, ich heiße Anna.','Salom, mening ismim Anna.'],
  ['Guten Tag','Xayrli kun','','','Guten Tag, Herr Müller.','Xayrli kun, janob Myuller.'],
  ['Guten Morgen','Xayrli tong','','','Guten Morgen, Mama!','Xayrli tong, onajon!'],
  ['Auf Wiedersehen','Xayr (rasmiy)','','','Auf Wiedersehen, bis morgen.','Xayr, ertaga ko‘rishguncha.'],
  ['Tschüss','Xayr (norasmiy)','','','Tschüss, bis bald!','Xayr, tez orada!'],
  ['der Name','ism','der','die Namen','Mein Name ist Anna.','Mening ismim Anna.'],
  ['die Stadt','shahar','die','die Städte','Taschkent ist eine große Stadt.','Toshkent katta shahar.'],
  ['das Land','mamlakat','das','die Länder','Usbekistan ist ein schönes Land.','O‘zbekiston chiroyli mamlakat.'],
  ['woher','qayerdan','','','Woher kommst du?','Sen qayerdansan?'],
  ['freut mich','tanishganimdan xursandman','','','Freut mich!','Tanishganimdan xursandman!'],
  ['danke','rahmat','','','Danke schön!','Katta rahmat!'],
  ['bitte','iltimos / marhamat','','','Bitte, sehr gern.','Marhamat, juda xohlayman.'],
  ['der Freund / die Freundin','do‘st (erkak / ayol)','der / die','die Freunde','Max ist mein Freund.','Max mening do‘stim.'],
  ['sein','bo‘lmoq','','','Ich bin Student.','Men talabaman.'],
  ['kommen','kelmoq','','','Ich komme aus Taschkent.','Men Toshkentdanman.']
 ],
 examples:[
  ['Ich heiße Anna.','Mening ismim Anna.'],['Wie heißt du?','Ismingiz nima?'],['Ich komme aus Usbekistan.','Men O‘zbekistondanman.'],
  ['Freut mich!','Tanishganimdan xursandman!'],['Guten Tag, ich bin Max.','Xayrli kun, men Maksman.'],['Woher kommen Sie?','Siz qayerdansiz?'],
  ['Du bist sehr nett.','Sen juda mehribonsan.'],['Auf Wiedersehen!','Xayr!'],['Wir sind Studenten.','Biz talabalarmiz.'],['Ihr seid aus Berlin.','Siz Berlindansiz.']
 ],
 dialog:{title:'Kennenlernen',lines:[
  ['Anna','Hallo! Ich heiße Anna. Wie heißt du?','Salom! Mening ismim Anna. Sening isming nima?'],
  ['Max','Ich heiße Max. Woher kommst du?','Mening ismim Maks. Sen qayerdansan?'],
  ['Anna','Ich komme aus Taschkent. Und du?','Men Toshkentdanman. Sen-chi?'],
  ['Max','Ich komme aus Berlin. Freut mich!','Men Berlindanman. Tanishganimdan xursandman!'],
  ['Anna','Freut mich auch. Auf Wiedersehen!','Men ham xursandman. Xayr!']
 ]},
 exercises:[
  {type:'mc',q:'„Wie heißt du?“ — qanday javob to‘g‘ri?',o:['Ich heiße Anna.','Ich komme aus Taschkent.','Guten Morgen.'],a:0,why:'„Wie heißt du?“ — ism so‘raydi, shuning uchun ismni aytasiz: „Ich heiße ...“.'},
  {type:'fill',q:'Ich ___ Anna. (sein)',a:['bin'],why:'„ich“ bilan „sein“ shakli „bin“.'},
  {type:'match',pairs:[['Hallo','Salom'],['Tschüss','Xayr (norasmiy)'],['danke','rahmat'],['der Name','ism']],why:'Har bir so‘zni o‘z tarjimasiga bog‘lang.'},
  {type:'order',words:['heiße','Ich','Anna'],a:'Ich heiße Anna.',why:'Fe’l gapda ikkinchi o‘rinda turadi: Ich (1) heiße (2) Anna.'}
 ],
 test:[
  {type:'mc',q:'Ich ___ Lehrer.',o:['bin','bist','ist'],a:0,why:'„ich“ — „bin“.'},
  {type:'mc',q:'Wie ___ du?',o:['heiße','heißt','heißen'],a:1,why:'„du“ — „heißt“.'},
  {type:'fill',q:'Sie ___ aus Berlin. (kommen)',a:['kommt'],why:'„sie“ (u, ayol) — „kommt“.'},
  {type:'mc',q:'Wir ___ Studenten.',o:['sind','seid','ist'],a:0,why:'„wir“ — „sind“.'},
  {type:'fill',q:'Wie ___ Sie? (heißen)',a:['heißen'],why:'Rasmiy „Sie“ bilan — „heißen“.'},
  {type:'order',words:['Taschkent','aus','komme','Ich'],a:'Ich komme aus Taschkent.',why:'„Ich“ birinchi, fe’l ikkinchi, keyin „aus Taschkent“.'},
  {type:'mc',q:'Was bedeutet „Tschüss“?',o:['Salom','Xayr','Rahmat'],a:1,why:'„Tschüss“ — norasmiy xayr.'},
  {type:'mc',q:'Welches Pronomen passt zu „Max und ich“?',o:['ihr','wir','sie'],a:1,why:'Ikki yoki undan ortiq kishi (men + u) — „wir“.'},
  {type:'fill',q:'Ich ___ Max. (heißen)',a:['heiße'],why:'„ich“ — „heiße“.'},
  {type:'order',words:['sehr','Freut','mich'],a:'Freut mich sehr.',why:'„Freut mich“ — tanishganda aytiladi; „sehr“ oxirida.'}
 ]},
{no:2,title:'Zahlen und persönliche Daten',
 video:{script:'Teacher: Heute: Zahlen, Alter, Telefonnummer und Adresse. Zahlen 1–12 kerak bo‘lib yodda tutiladi, keyin 13–19 (-zehn) va o‘nliklar. "Ich bin 25 Jahre alt." Telefon: raqamlar bittadan o‘qiladi: null-eins-zwei. W-Fragen: Wie, Wo, Woher, Wann, Was, Wer. Dialog: Wie alt bist du? Wo wohnst du? Zusammenfassung: Zahlen, Alter, W-Fragen.'},
 grammar:[
  {t:'Zahlen 0–20 und Zehner',uz:'Raqamlar: 0–12 alohida so‘z. 13–19 — „-zehn“ bilan. O‘nliklar: 20, 30 ... 90. Masalan 25 — „fünfundzwanzig“ (besh va yigirma, „und“ bilan).',
   table:[['0 — null','10 — zehn'],['1 — eins','11 — elf'],['2 — zwei','12 — zwölf'],['3 — drei','13 — dreizehn'],['5 — fünf','20 — zwanzig'],['7 — sieben','30 — dreißig'],['100 — hundert','25 — fünfundzwanzig']],
   pos:['Ich bin 25 Jahre alt.'],neg:[],mistakes:['„dreißig“ (30) — ß harfi bilan yoziladi.']},
  {t:'Alter sagen',uz:'Yoshingizni aytish: „Ich bin ... Jahre alt.“ So‘roq: „Wie alt bist du?“',
   table:[['Wie alt bist du?','Sen necha yoshdasan?'],['Ich bin 20 Jahre alt.','Men 20 yoshdaman.']],
   pos:['Ich bin 20 Jahre alt.'],neg:['Ich habe 20 Jahre.'],mistakes:['„Ich habe 20 Jahre“ — xato; „Ich bin 20 Jahre alt“ to‘g‘ri.']},
  {t:'W-Fragen (savol so‘zlari)',uz:'Savol so‘zi gapning boshida turadi, keyin fe’l, keyin ega: „Wo wohnst du?“',
   table:[['Wie?','qanday'],['Wo?','qayerda'],['Woher?','qayerdan'],['Wann?','qachon'],['Was?','nima'],['Wer?','kim']],
   pos:['Wo wohnst du?','Wer ist das?'],neg:[],mistakes:['„Wo du wohnst?“ — xato; fe’l ikkinchi o‘rinda: „Wo wohnst du?“.']},
  {t:'Telefonnummer und Adresse',uz:'Telefon raqami raqamlarni bittalab aytiladi: 0 — null, 1 — eins. Manzil: „Ich wohne in ...“.',
   table:[['die Telefonnummer','telefon raqami'],['die Adresse','manzil'],['die Straße','ko‘cha']],
   pos:['Meine Telefonnummer ist null eins zwei drei.','Ich wohne in der Navoi-Straße.'],neg:[],mistakes:['Telefon raqamini „zwölf“ deb o‘qimang — bittalab aytiladi.']}
 ],
 vocab:[
  ['null','nol','','','Null ist eine Zahl.','Nol — bu son.'],['das Alter','yosh','das','','Was ist dein Alter?','Yoshing nechada?'],
  ['die Telefonnummer','telefon raqami','die','die Telefonnummern','Meine Telefonnummer ist ...','Mening telefon raqamim ...'],
  ['die Adresse','manzil','die','die Adressen','Wie ist deine Adresse?','Manzilingiz qanday?'],['die Straße','ko‘cha','die','die Straßen','Die Straße ist lang.','Ko‘cha uzun.'],
  ['wohnen','yashamoq','','','Ich wohne in Taschkent.','Men Toshkentda yashayman.'],['wo','qayerda','','','Wo ist die Schule?','Maktab qayerda?'],
  ['wer','kim','','','Wer ist das?','Bu kim?'],['was','nima','','','Was ist das?','Bu nima?'],['wann','qachon','','','Wann kommst du?','Qachon kelasan?'],
  ['wie alt','necha yosh','','','Wie alt bist du?','Sen necha yoshdasan?'],['zwanzig','yigirma','','','Ich habe zwanzig Bücher.','Mening yigirmata kitobim bor.'],
  ['hundert','yuz','','','Das kostet hundert.','Bu yuz turadi.'],['die Zahl','son','die','die Zahlen','Die Zahl ist fünf.','Son beshdir.']
 ],
 examples:[
  ['Ich bin 25 Jahre alt.','Men 25 yoshdaman.'],['Wie alt bist du?','Sen necha yoshdasan?'],['Wo wohnst du?','Sen qayerda yashaysan?'],
  ['Ich wohne in Taschkent.','Men Toshkentda yashayman.'],['Meine Telefonnummer ist null eins zwei drei.','Mening telefon raqamim: nol-bir-ikki-uch.'],
  ['Wer ist das?','Bu kim?'],['Was ist das?','Bu nima?'],['Wann kommst du?','Qachon kelasan?'],['Ich bin dreißig Jahre alt.','Men 30 yoshdaman.'],['Die Adresse ist Navoi-Straße 12.','Manzil: Navoiy ko‘chasi, 12.']
 ],
 dialog:{title:'Persönliche Daten',lines:[
  ['Lehrer','Guten Tag! Wie heißen Sie?','Xayrli kun! Ismingiz nima?'],['Lena','Ich heiße Lena.','Mening ismim Lena.'],
  ['Lehrer','Wie alt sind Sie?','Yoshingiz nechada?'],['Lena','Ich bin dreiundzwanzig Jahre alt.','Men 23 yoshdaman.'],
  ['Lehrer','Wo wohnen Sie?','Qayerda yashaysiz?'],['Lena','Ich wohne in Taschkent. Meine Telefonnummer ist null neun eins zwei drei vier.','Men Toshkentda yashayman. Telefon raqamim: 091-234.']
 ]},
 exercises:[
  {type:'mc',q:'„25“ qanday o‘qiladi?',o:['fünfundzwanzig','fünfzehn','zwanzig'],a:0,why:'25 — „fünf“ + „und“ + „zwanzig“.'},
  {type:'fill',q:'Ich bin 20 Jahre ___.',a:['alt'],why:'Yoshni aytishda „alt“ so‘zi kerak.'},
  {type:'match',pairs:[['eins','1'],['zehn','10'],['zwanzig','20'],['hundert','100']],why:'Raqamlarni so‘zlar bilan bog‘lang.'},
  {type:'order',words:['du','wohnst','Wo'],a:'Wo wohnst du?',why:'Savol so‘zi (Wo) birinchi, keyin fe’l (wohnst), keyin ega (du).'}
 ],
 test:[
  {type:'mc',q:'Wie sagt man „14“?',o:['vierzehn','vierzig','vierte'],a:0,why:'14 — „vierzehn“.'},
  {type:'fill',q:'Wie ___ du? (heißen)',a:['heißt'],why:'„du“ — „heißt“.'},
  {type:'mc',q:'Welche Frage passt zur Antwort „Ich wohne in Taschkent.“?',o:['Wo wohnst du?','Wie alt bist du?','Was machst du?'],a:0,why:'Javob joyni aytadi — „Wo“ savoli.'},
  {type:'fill',q:'Ich bin 30 ___ alt.',a:['Jahre'],why:'„Jahre“ — yillar.'},
  {type:'order',words:['Telefonnummer','Meine','ist','null','eins'],a:'Meine Telefonnummer ist null eins.',why:'„Meine Telefonnummer ist ...“ — ega va fe’l boshida, keyin raqam.'},
  {type:'mc',q:'„50“ qanday o‘qiladi?',o:['fünfzig','fünfzehn','fünf'],a:0,why:'50 — „fünfzig“.'},
  {type:'fill',q:'Ich ___ 18 Jahre alt. (sein)',a:['bin'],why:'„ich“ — „bin“.'},
  {type:'mc',q:'Was bedeutet „die Adresse“?',o:['Telefon','Manzil','Yosh'],a:1,why:'„die Adresse“ — manzil.'},
  {type:'order',words:['bist','Wie','alt','du'],a:'Wie alt bist du?',why:'Savol so‘zi „Wie alt“, keyin fe’l, keyin ega.'},
  {type:'mc',q:'Wie ist die richtige Telefonnummer-Aussprache für „123“?',o:['eins-zwei-drei','zwölf-drei','hundertdreiundzwanzig'],a:0,why:'Telefon raqami bittalab aytiladi.'}
 ]},
{no:3,title:'Familie und Freunde',
 video:{script:'Teacher: Heute: Familie. Mutter, Vater, Bruder, Schwester. Possessivartikel: mein, dein, sein, ihr. Wichtig: die Endung hängt vom Wort ab: der Bruder — mein Bruder; die Mutter — meine Mutter; das Kind — mein Kind; die Eltern — meine Eltern. Dialog: Hast du Geschwister? Zusammenfassung: Familie und Possessivartikel.'},
 grammar:[
  {t:'Familienwörter',uz:'Oila a’zolari. Har bir so‘zning artikli bor: der, die yoki das.',
   table:[['der Vater','ota'],['die Mutter','ona'],['der Bruder','aka / uka'],['die Schwester','opa / singil'],['die Eltern','ota-ona'],['das Kind','bola']],
   pos:['Das ist mein Vater.'],neg:[],mistakes:['„die Vater“ emas — „der Vater“.']},
  {t:'Possessivartikel: mein, dein, sein, ihr',uz:'Egalikni bildiradi: „mening“, „sening“, „uning (erkak)“, „uning (ayol)“. Ot jinsiga qarab tugaydi.',
   table:[['der Bruder','mein Bruder / dein Bruder'],['die Mutter','meine Mutter / deine Mutter'],['das Kind','mein Kind / dein Kind'],['die Eltern','meine Eltern / deine Eltern']],
   pos:['Das ist mein Bruder.','Das ist meine Mutter.'],neg:[],mistakes:['„mein Mutter“ emas — „meine Mutter“ (ayol).']},
  {t:'sein / ihr (uning)',uz:'„sein“ — erkak yoki neytr egasi uchun ("uning"). „ihr“ — ayol egasi uchun. Ular ham ot jinsiga moslashadi.',
   table:[['sein Vater','uning otasi (erkak)'],['ihr Vater','uning otasi (ayol)'],['seine Schwester','uning opasi (erkak)'],['ihre Schwester','uning opasi (ayol)']],
   pos:['Max hat einen Bruder. Sein Name ist Tim.','Anna hat eine Schwester. Ihr Name ist Lisa.'],neg:[],mistakes:['„sein“ va „ihr“ ni egasiga emas, ot jinsiga qarab tanlang.']},
  {t:'Beschreiben (tavsiflash)',uz:'Sifatlar: „er ist ...“ / „sie ist ...“ / „das ist ...“. Sifat o‘zgarmaydi: „Er ist groß.“, „Sie ist groß.“',
   table:[['groß','baland'],['klein','kichik'],['alt','keksa / eski'],['jung','yosh'],['nett','mehribon'],['lustig','kulgili']],
   pos:['Er ist groß und nett.'],neg:['Er ist nicht klein.'],mistakes:['„Er ist großer“ emas — sifat o‘zgarmaydi (A1 da).']}
 ],
 vocab:[
  ['die Familie','oila','die','die Familien','Meine Familie ist groß.','Mening oilam katta.'],['die Mutter','ona','die','die Mütter','Meine Mutter ist nett.','Onam mehribon.'],
  ['der Vater','ota','der','die Väter','Mein Vater ist lustig.','Otam kulgili.'],['die Eltern','ota-ona','die','','Meine Eltern wohnen in Taschkent.','Ota-onam Toshkentda yashaydi.'],
  ['der Bruder','aka / uka','der','die Brüder','Ich habe einen Bruder.','Menda bitta aka bor.'],['die Schwester','opa / singil','die','die Schwestern','Meine Schwester ist klein.','Singlim kichik.'],
  ['der Sohn','o‘g‘il','der','die Söhne','Das ist mein Sohn.','Bu mening o‘g‘lim.'],['die Tochter','qiz','die','die Töchter','Sie ist meine Tochter.','U mening qizim.'],
  ['das Kind','bola','das','die Kinder','Das Kind spielt.','Bola o‘ynayapti.'],['die Großmutter','buvi','die','die Großmütter','Meine Großmutter ist alt.','Buvim keksa.'],
  ['der Großvater','bobo','der','die Großväter','Mein Großvater ist nett.','Bobom mehribon.'],['der Freund','do‘st (erkak)','der','die Freunde','Max ist mein Freund.','Maks mening do‘stim.'],
  ['die Freundin','do‘st (ayol)','die','die Freundinnen','Anna ist meine Freundin.','Anna mening do‘stim.'],['groß','baland / katta','','','Er ist groß.','U baland.'],
  ['klein','kichik','','','Das Kind ist klein.','Bola kichik.'],['nett','mehribon','','','Sie ist sehr nett.','U juda mehribon.']
 ],
 examples:[
  ['Das ist mein Vater.','Bu mening otam.'],['Das ist meine Mutter.','Bu mening onam.'],['Ich habe einen Bruder und eine Schwester.','Menda bitta aka va bitta opa bor.'],
  ['Mein Bruder ist groß.','Mening akam baland.'],['Ihre Schwester ist klein.','Uning opasi (ayol) kichik.'],['Seine Eltern wohnen in Berlin.','Uning ota-onasi Berlinda yashaydi.'],
  ['Meine Familie ist nett.','Mening oilam mehribon.'],['Das ist mein Freund Max.','Bu mening do‘stim Maks.'],['Sie ist meine Freundin.','U mening do‘stim (ayol).'],['Mein Großvater ist lustig.','Bobom kulgili.']
 ],
 dialog:{title:'Hast du Geschwister?',lines:[
  ['Anna','Hast du Geschwister?','Sening aka-ukalaring yoki opa-singillaring bormi?'],['Max','Ja, ich habe einen Bruder und eine Schwester.','Ha, menda bitta aka va bitta opa bor.'],
  ['Anna','Wie alt ist dein Bruder?','Akang necha yoshda?'],['Max','Er ist zwanzig. Meine Schwester ist klein.','U yigirma yoshda. Singlim kichik.'],
  ['Anna','Das ist schön! Wie heißt deine Schwester?','Bu juda yaxshi! Singlingning ismi nima?'],['Max','Sie heißt Lina.','Uning ismi Lina.']
 ]},
 exercises:[
  {type:'mc',q:'Das ist ___ Mutter.',o:['mein','meine','meinen'],a:1,why:'„die Mutter“ (ayol) — „meine“.'},
  {type:'fill',q:'Das ist ___ Schwester. (mein)',a:['meine'],why:'„die Schwester“ — „meine“.'},
  {type:'match',pairs:[['die Mutter','ona'],['der Vater','ota'],['die Schwester','opa / singil'],['der Bruder','aka / uka']],why:'Oila a’zolari va ularning tarjimasi.'},
  {type:'order',words:['Vater','mein','ist','Das'],a:'Das ist mein Vater.',why:'Ega „Das“, fe’l „ist“, keyin „mein Vater“.'}
 ],
 test:[
  {type:'mc',q:'Das ist ___ Bruder. (ich)',o:['mein','meine','meinen'],a:0,why:'„der Bruder“ — „mein“.'},
  {type:'mc',q:'Die Mutter von meinem Vater ist meine ___.',o:['Großmutter','Tochter','Freundin'],a:0,why:'Otaning onasi — buvi (Großmutter).'},
  {type:'fill',q:'Das ist ___ Kind. (mein)',a:['mein'],why:'„das Kind“ — „mein“.'},
  {type:'mc',q:'Was bedeutet „die Eltern“?',o:['ota-ona','aka-singil','bolalar'],a:0,why:'„die Eltern“ — ota-ona.'},
  {type:'order',words:['groß','ist','Er'],a:'Er ist groß.',why:'Ega „Er“, fe’l „ist“, keyin sifat „groß“.'},
  {type:'mc',q:'Sie ist meine ___.',o:['Schwester','Schwestern','Brüder'],a:0,why:'Bitta ayol — „Schwester“.'},
  {type:'fill',q:'Mein ___ Max ist nett. (Freund)',a:['Freund'],why:'„der Freund“ — do‘st.'},
  {type:'order',words:['klein','Ihre','Schwester','ist'],a:'Ihre Schwester ist klein.',why:'Ega „Ihre Schwester“, fe’l „ist“, sifat „klein“.'},
  {type:'mc',q:'Welches Possessivpronomen passt zu „die Eltern“?',o:['mein','meine','meinen'],a:1,why:'„die Eltern“ (ko‘plik) — „meine“.'},
  {type:'fill',q:'Das ist ___ Großvater. (mein)',a:['mein'],why:'„der Großvater“ — „mein“.'}
 ]},
{no:4,title:'Berufe und Sprachen',
 video:{script:'Teacher: Heute: Berufe, Länder und Sprachen. Männliche und weibliche Form: der Lehrer — die Lehrerin. Länder und Sprachen: Usbekistan — Usbekisch; Deutschland — Deutsch. Verben: sprechen, arbeiten; Satzbau: Verb auf Position 2. Häufiger Fehler: „Ich bin ein Lehrer“ — im Deutschen sagt man „Ich bin Lehrer“. Dialog: Was machst du beruflich? Zusammenfassung.'},
 grammar:[
  {t:'Berufe (männlich / weiblich)',uz:'Kasb nomlari ayol va erkakka qarab farqlanadi. Ayol shakli ko‘pincha „-in“ bilan tugaydi.',
   table:[['der Lehrer','die Lehrerin'],['der Arzt','die Ärztin'],['der Koch','die Köchin'],['der Student','die Studentin']],
   pos:['Ich bin Lehrerin.','Er ist Arzt.'],neg:[],mistakes:['„Ich bin ein Lehrerin“ — xato; „Ich bin Lehrerin“ (artikl kerak emas).']},
  {t:'Länder und Sprachen',uz:'Mamlakat nomi bosh harf bilan. Til nomi ham bosh harf bilan: „Ich spreche Deutsch.“',
   table:[['Usbekistan','Usbekisch'],['Deutschland','Deutsch'],['Russland','Russisch'],['England','Englisch'],['die Türkei','Türkisch']],
   pos:['Ich spreche Usbekisch.'],neg:['Ich spreche nicht Englisch.'],mistakes:['„ich spreche deutsch“ emas — „Deutsch“ katta harf bilan.']},
  {t:'Verben: sprechen, arbeiten (fe’l tuslanishi)',uz:'Fe’l egaga qarab o‘zgaradi. „du“ va „er/sie/es“ da qo‘shimcha harf bo‘lishi mumkin: „du sprichst“, „er spricht“.',
   table:[['ich','spreche / arbeite'],['du','sprichst / arbeitest'],['er / sie / es','spricht / arbeitet'],['wir','sprechen / arbeiten'],['ihr','sprecht / arbeitet'],['sie / Sie','sprechen / arbeiten']],
   pos:['Ich arbeite in Taschkent.','Er spricht Englisch.'],neg:['Ich spreche nicht Russisch.'],mistakes:['„er sprechtt“ emas — „er spricht“.']},
  {t:'Satzbau: das Verb auf Position 2',uz:'Darak gapda birinchi o‘rinda ega yoki boshqa so‘z turadi, fe’l esa ikkinchi o‘rinda.',
   table:[['Ich arbeite in Taschkent.','Men Toshkentda ishlayman.'],['In Taschkent arbeite ich.','Toshkentda men ishlayman.']],
   pos:['Heute arbeite ich.'],neg:[],mistakes:['„Ich in Taschkent arbeite“ emas — fe’l ikkinchi o‘rinda.']}
 ],
 vocab:[
  ['der Beruf','kasb','der','die Berufe','Was ist dein Beruf?','Kasbing nima?'],['der Lehrer / die Lehrerin','o‘qituvchi','der / die','die Lehrer / Lehrerinnen','Sie ist Lehrerin.','U o‘qituvchi.'],
  ['der Arzt / die Ärztin','shifokor','der / die','die Ärzte / Ärztinnen','Er ist Arzt.','U shifokor.'],['der Koch / die Köchin','oshpaz','der / die','die Köche / Köchinnen','Der Koch kocht.','Oshpaz pishiradi.'],
  ['der Student / die Studentin','talaba','der / die','die Studenten / Studentinnen','Ich bin Student.','Men talabaman.'],['arbeiten','ishlamoq','','','Ich arbeite viel.','Men ko‘p ishlayman.'],
  ['sprechen','gapirmoq','','','Sprechen Sie Deutsch?','Siz nemischa gapirasizmi?'],['lernen','o‘rganmoq','','','Ich lerne Deutsch.','Men nemis tilini o‘rganaman.'],
  ['das Land','mamlakat','das','die Länder','Usbekistan ist ein Land.','O‘zbekiston — mamlakat.'],['die Sprache','til','die','die Sprachen','Deutsch ist eine schöne Sprache.','Nemis tili chiroyli til.'],
  ['Deutsch','nemischa','','','Ich spreche Deutsch.','Men nemischa gapiraman.'],['Englisch','inglizcha','','','Er spricht Englisch.','U inglizcha gapiradi.'],
  ['Russisch','ruscha','','','Russisch ist auch eine Sprache.','Ruscha ham til.'],['Usbekisch','o‘zbekcha','','','Ich spreche Usbekisch.','Men o‘zbekcha gapiraman.']
 ],
 examples:[
  ['Ich bin Lehrerin.','Men o‘qituvchiman (ayol).'],['Er ist Arzt.','U shifokor (erkak).'],['Was machst du beruflich?','Kasbing bo‘yicha nima ish qilasan?'],
  ['Ich spreche Deutsch und Englisch.','Men nemischa va inglizcha gapiraman.'],['Sie arbeitet in Berlin.','U Berlinda ishlaydi.'],['Wir lernen Deutsch.','Biz nemis tilini o‘rganamiz.'],
  ['In Usbekistan spricht man Usbekisch.','O‘zbekistonda o‘zbekcha gapiriladi.'],['Ihr seid Studenten.','Siz talabalarsiz.'],['Ich komme aus Russland.','Men Rossiyadanman.'],['Du sprichst sehr gut Deutsch.','Sen nemischani juda yaxshi gapirasan.']
 ],
 dialog:{title:'Was machst du beruflich?',lines:[
  ['Anna','Was machst du beruflich?','Kasbing bo‘yicha nima qilasan?'],['Max','Ich bin Student. Und du?','Men talabaman. Sen-chi?'],
  ['Anna','Ich bin Lehrerin. Ich arbeite in einer Schule.','Men o‘qituvchiman. Maktabda ishlayman.'],['Max','Sprichst du Englisch?','Sen inglizcha gapirasanmi?'],
  ['Anna','Ja, ein bisschen. Und Deutsch lerne ich.','Ha, bir oz. Nemis tilini esa o‘rganyapman.']
 ]},
 exercises:[
  {type:'mc',q:'Die weibliche Form von „der Arzt“ ist ___.',o:['die Ärztin','die Arzt','der Ärztin'],a:0,why:'Ayol shakli — „die Ärztin“.'},
  {type:'fill',q:'Ich ___ Deutsch. (sprechen)',a:['spreche'],why:'„ich“ bilan — „spreche“.'},
  {type:'match',pairs:[['Deutschland','Deutsch'],['Usbekistan','Usbekisch'],['Russland','Russisch'],['England','Englisch']],why:'Mamlakat va uning tili.'},
  {type:'order',words:['Taschkent','arbeite','in','Ich'],a:'Ich arbeite in Taschkent.',why:'Ega „Ich“, fe’l „arbeite“ ikkinchi o‘rinda.'}
 ],
 test:[
  {type:'mc',q:'Ich ___ Ärztin.',o:['bin','bist','ist'],a:0,why:'„ich“ — „bin“.'},
  {type:'fill',q:'Er ___ Englisch. (sprechen)',a:['spricht'],why:'„er“ — „spricht“.'},
  {type:'mc',q:'Die Köchin = ?',o:['Oshpaz (ayol)','Ustoz','Shifokor'],a:0,why:'„die Köchin“ — ayol oshpaz.'},
  {type:'fill',q:'Wir ___ in Deutschland. (wohnen)',a:['wohnen'],why:'„wir“ — „wohnen“.'},
  {type:'mc',q:'In Usbekistan spricht man ___.',o:['Usbekisch','Deutsch','Englisch'],a:0,why:'O‘zbekistonda o‘zbekcha gapiriladi.'},
  {type:'order',words:['Deutsch','lernt','Sie'],a:'Sie lernt Deutsch.',why:'Ega „Sie“, fe’l „lernt“, keyin „Deutsch“.'},
  {type:'mc',q:'Welcher Satz ist richtig?',o:['Ich bin ein Student.','Ich bin Student.','Ich ist Student.'],a:1,why:'Kasb oldida artikl yo‘q: „Ich bin Student.“'},
  {type:'fill',q:'Du ___ gut Deutsch. (sprechen)',a:['sprichst'],why:'„du“ — „sprichst“.'},
  {type:'mc',q:'Wer kocht?',o:['Lehrer','Koch','Arzt'],a:1,why:'„kochen“ — pishirmoq; oshpaz — Koch.'},
  {type:'order',words:['Russland','aus','komme','Ich'],a:'Ich komme aus Russland.',why:'Tartib: ega, fe’l, aus + mamlakat.'}
 ]}
];
