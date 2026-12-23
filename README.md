# Árajánlatkészítő

Víz-, gáz- és fűtésszerelési árajánlatok összeállítása: munkadíj, boltnak küldhető anyaglista, ügyfélajánlat és belső összesítő.

## Jelenlegi állapot

Telefonról is használható weboldal. A beírt adatokat és árakat a böngésző megjegyzi.

1. **Munkadíj** a projekt adataiból.
2. **Anyaglista** a boltnak: vágólapra másolható, vagy előre kitöltött e-mailként küldhető.
3. **Árak a boltból:** a bolt két PDF-jét feltöltöd a „Bolti árak PDF” és a „Kedvezményes árak PDF” gombbal, mindegyik csak a saját oszlopát tölti ki. Ha mindkét ár egy levélben jön, a szövegét bemásolhatod, és a program tételenként kiolvassa a bolti és a kedvezményes egységárat. Amit nem tud tételhez kötni, kilistázza, és a hiányzó árat kézzel beírhatod.
3a. **Rossz PDF eltávolítása:** mindkét feltöltő alatt van egy „PDF eltávolítása” gomb. Visszavonja, amit az a PDF beírt: az árakat a saját oszlopában, a PDF szerinti mennyiségeket és a csak abban szereplő új tételeket. Ami a másik PDF-ben is szerepel, megmarad. Ha ugyanoda új PDF-et töltesz fel, az előzőt automatikusan visszavonja.
3b. **A bolt PDF-je az irányadó:** a PDF minden tétele bekerül az ajánlatba. A listán nem szereplő tételek automatikusan felkerülnek plusz tételként, „bolt” jelöléssel, a PDF szerinti mennyiséggel és mindkét árral, így a haszon is kiszámolódik rájuk. Ha egy tétel mennyisége a PDF-ben eltér a listától (pl. a levélben kiegészítetted), a PDF szerintivel számol, és ezt jelzi („PDF szerint; lista: 2”). Így az anyagköltség pontosan a PDF-ek összegével egyezik. Plusz tételt kézzel is hozzá lehet adni.
3c. **Kiállás-könyvtár bővítése:** egy plusz tétel a „Könyvtárba…” gombbal elmenthető egy kiállás csomagjába, így a következő ajánlatnál már magától benne van. A bővítés azon az eszközön tárolódik, ahol felvetted. A „Könyvtár letöltése (CSV)” gombbal a teljes könyvtár letölthető; ezt kell a `data/kiallas-konyvtar.csv` helyére tenni, hogy minden eszközön meglegyen. A már bekerült tételek nem duplázódnak.
4. **Ügyfélajánlat:** munkadíj tételesen, anyag bolti áron, végösszeg. **Belső összesítő:** beszerzési ár és haszon tételenként, illetve összesen.
5. **PDF:** mindkét kimenet külön sablonnal, A4-es lapra. A gomb a böngésző nyomtatási ablakát nyitja meg, ott a „Mentés PDF-ként” lehetőséget kell választani. A fájlnév javaslata például `Arajanlat_Kovács_Anna_2026-11-25`. A fejlécbe a vállalkozó adatai, a megrendelő, az ajánlat száma, a kelte és az érvényessége kerül. A saját adataidat a böngésző megjegyzi.
6. **E-mail az ügyfélnek:** az ügyfélajánlat alatt; előre megírt levél az ügyfél e-mail címére (tárgy, összesítés, érvényesség, aláírás). A PDF-et kézzel kell csatolni (a böngésző nem tud fájlt csatolni). Mentett ajánlatnál az állapot „Ajánlat elküldve” lesz.

- `data/munkadij.csv`: a munkadíj-táblázat (80 tétel; `Kategória` oszlop: viz, gerinc, szerelveny, futes, altalanos). Árat itt kell módosítani. A `Kód` oszlopot ne írd át.
- `data/b2b-arak.csv`: a céges (B2B) díjtételek (SLA, óradíj, karbantartási csomagok); a munkadíj-táblázattal összefésülve töltődik be.
- `data/kiallas-konyvtar.csv`: a kiállás-csomagok (kiállás, cikk, mennyiség, egység).
- `src/munkadij.js`: a munkadíj szabályai.
- `src/anyaglista.js`: az anyaglista összegyűjtése, a gerinc és a hüvelyszabály.
- `src/arak.js`: a bolt válaszának beolvasása és az ajánlat összesítése.
- `src/sablonok.js`: az ügyfélajánlat és a belső összesítő nyomtatható sablonja.
- `src/ikonok.js`: a saját vonalas piktogramok (kiállások, szerelvények, fűtés, csövek, műveletek).
- `src/konyvtar.js`: a kiállás-könyvtár bővítése és CSV-exportja.
- `src/pdfszoveg.js`: a bolt PDF-jének szövegét soronként kinyeri, és a cellán belül tördelt megnevezéseket visszailleszti a sorukba.
- `vendor/pdfjs-4.10.38-legacy/`: a Mozilla pdf.js (régebbi telefonokon is működő változat) PDF-olvasója (Apache 2.0 licenc). Csak PDF feltöltésekor töltődik be. A PDF a telefonon dolgozódik fel, nem kerül fel sehova.
- `index.html`, `src/app.js`: a weboldal.

### Szabályok

- A vízszerelés alapszerelés mennyisége az összes vízszerelési kiállás darabszáma. Ha egy kiállásnak saját munkadíja van (a szerkesztőjében a „Munkadíj (Ft / kiállás)” mező), az külön sorban szerepel: „Vízszerelés alapszerelés – <kiállás>”.
- A hőtermelő gépészete 1 db (gázkazán, vegyes tüzelésű kazán vagy hőszivattyú).
- Ha radiátoros és padlófűtéses kör is van, 1 db felár jár. Kazánnál ez automatikus, hőszivattyúnál külön be kell kapcsolni (nyitott kérdés).
- Puffertartály csak vegyes tüzelésű kazánhoz vehető fel. Hőszivattyúnál a gépészet díja tartalmazza.
- Anyaglista: a csomag sorai szorozva a kiállások számával, azonos cikkek összevonva. Ehhez jön a gerinc csöve és csőhéja (16-oshoz 4x18, 20-ashoz 4x22 mm-es).
- Hüvelyszabály: T-idom 3, falikorong 1, könyök 2, toldóidom 2 hüvely, átmérő szerint. A program figyelmeztet, ha egy csomag ettől eltér. A könyvtár jelenleg minden csomagja megfelel neki.
- Projektenként felülírható csomag: a számítás már kezeli, a felülethez még nincs szerkesztő.
- Árak: a bolt bruttó (ÁFÁ-s) árakat küld. Alanyi adómentesként az ÁFA nem igényelhető vissza, ezért ez a valódi beszerzési költség. Az ügyfélnek a bruttó bolti ár megy tovább, a haszon a két bruttó ár különbsége.
- Árbeolvasás: a sorokat a megnevezés szavai alapján köti tételhez (a szavak legalább 80%-ának egyeznie kell). A méreteknek pontosan kell egyezniük: a „20” nem azonos a „20-16-16”-tal, a tizedespont és -vessző viszont mindegy („20x2.9mm” = „20x2,9 mm”). Ha a bolt a sor értékét is megadja, az egységár abból számolódik (a kiírt egységár gyakran kerekített), így az összeg a PDF-fel egyezik. Ha ugyanaz a tétel több sorban szerepel, a mennyiségek összeadódnak. A bolt cikkszáma (pl. „FIS_79815”) a megnevezés elől levágódik. Ha a táblázatban nettó és bruttó sorösszeg is van („Mennyiség | Nettó | Nettó érték | Bruttó érték”), a bruttó egységár a bruttó értékből és a mennyiségből számolódik. Az előző tétel ide tördelt névvége („(600m/karton) REH_…”), a régi cikkszám („(régi: …)”) és a kiszerelés („(100db/doboz)”) lemarad a névből.
- Ha már van bolti árajánlat, a lista azon tételei, amik nincsenek benne, kimaradnak az ajánlatból (az ügyfélajánlatnál lenyitható listában látszanak). Ha kézzel árat kapnak, visszakerülnek.

## Felület

**Letisztult megjelenés:** nyugodtabb sötét paletta (háttér #111113, kártya #1A1A1E, kezelőelem #242429, halvány szöveg #9A9AA2), szellősebb térközök (16 px-es kártyák, 14 px a kártyák között). A fő munkaképernyőkön (Projekt, Anyag és árak, Ajánlat) a magyarázó bekezdések rejtve vannak, csak a mezők és a gombok látszanak; a dinamikus üzenetek (pl. a GPS-cím, a napi tipp) és a Beállítások leírásai megmaradnak. Az Anyag és árak oldal **Bolti árajánlat** kártyáján alapból csak a *Bolti PDF-ek feltöltése* gomb látszik; a külön bolti / kedvezményes PDF és a szöveg bemásolása a „Külön PDF vagy szöveg bemásolása” lenyitható részben van (magától nyitva, ha abból már van feltöltés).

**Egységes elrendezés:** a fejléc minden oldalon azonos magasságú; az ügyfél adatlapján bal fent vissza nyíl (oda visz, ahonnan jöttél – Kezdőlap, Naptár, Ajánlatok…). A biztonsági mentés emlékeztetője csak a Kezdőlapon és a Beállításokban jelenik meg (a tárhely-hiba mindenhol). A Pénz fülei (Áttekintés, Tartozás, Közös) egyforma szélesek és kiférnek. A szöveges gombok (pl. „Másolás új ajánlatként”) aláhúzás nélküliek, a kis kerek gombok legalább 40 px-esek, a billentyűzetes fókusz jól látszik, és ha a telefonon a „Mozgás csökkentése” be van kapcsolva, az app sem animál.

**Színek:** minden menüpontnak saját színe van (Projekt kék, Anyag türkiz, Árak narancs, Ajánlat lila, Ajánlatok zöld, Naptár piros, Bevétel sárga, Beállítások szürke); a menüben színes ikon-négyzet, a kijelölt pont a saját színével kiemelve, a fejléc alján vékony csík az aktuális oldal színével, és a Kezdőlap csempéi is ezeket a színeket használják.

**Lapozás csúsztatással:** a fő fülek között nincs húzásos lapozás (a fülsáv egy koppintással elérhető); a Naptár rácsán balra / jobbra húzva a hónap lapoz.

**Új verzió:** az app induláskor, félóránként és amikor visszaváltasz rá, megnézi, van-e frissebb változat; ha igen, a lap tetején „Új verzió érhető el – Frissítés” sáv jelenik meg (a mentett adatok megmaradnak).

**Kevesebb koppintás:** a csempék nyitott / csukott állapota megmarad (újraindítás után is); első alkalommal az Ajánlat oldalon az Ügyfélajánlat nyitva van. Az Ajánlat oldalon az alsó összegsávban ott a „PDF és küldés” gomb.

**Alsó menüsor (lebegő kapszula):** a képernyő alján, a szélektől 16 px-re lebegő üveg kapszula négy füllel: **Kezdőlap · Ajánlatok · Naptár · Pénz**, a jelvényekkel (döntésre váró ajánlatok, lejárt tartozások); az aktív fül narancs. A **Pénz** fül az áttekintéssel nyílik (lásd *Pénz áttekintés*); innen érhető el a Tartozások és a Közös könyv (ezek tetején a fülsor: Áttekintés | Tartozás | Közös). A **Beállítások** (és a Webshop árak) a fejléc jobb felső **profil** ikonjával nyílik (magán a Beállítások oldalon a profil ikon nem látszik); szerkesztés közben ott a bezárás (×) van. Minden fő nézet alján legalább 120 px hely marad, így a lebegő menüsáv sehol nem takarja a legalsó sort.

**Ajánlat előnézete (adatlap):** az Ajánlat kártya alján az „Ajánlat előnézete” gomb megmutatja, pontosan milyen ajánlat ment ki az ügyfélnek – ugyanúgy, mint a PDF-ben, a kiküldés dátumával; innen a PDF újra elkészíthető és megosztható. A kiküldött változat minden ügyfél-PDF készítésekor és az e-mail megnyitásakor elmentődik (ezen a készüléken, a böngésző tárhelyén), így ha később módosítod az ajánlatot, itt akkor is a kiküldött látszik. A funkció előtt kiküldött ajánlatoknál ez még nincs meg: ott a szerkesztőben látod a mostani változatot.

**Részletfizetés (Fizetés kártya):** nagyobb munkánál a kifizetés lépcsőkre bontható – egy koppintással „Anyag + munkadíj” (anyag a beszerzéskor, munkadíj az átadáskor) vagy „30 / 40 / 30 %” (előleg, részszámla, végszámla), vagy saját részletek (megnevezés, összeg, határidő). A kör alakú pipával jelölöd, ami megjött (a dátummal); felül egy sáv mutatja, hol tartotok: kifizetve / hátra, %, „2/3 részlet”. Ha a részletek összege eltér a végösszegtől, szól. Az Ajánlatok listában a kártyán „fizetve 2/3” látszik. A részletek az ajánlattal együtt mentődnek (a biztonsági mentésbe is). A bevétel továbbra is a munka befejezésekor számít.

**Ügyfél-adatlap:** az Ajánlatok listában, a Kezdőlap teendőinél, a keresőben és a Naptárban egy ügyfélre koppintva nem rögtön a szerkesztés nyílik, hanem az adatlapja: hívás és útvonal, végösszeg, profit (utókalkulációnál a valós), profit/munkanap, kelte, kivitelezés, állapot; elküldött ajánlatnál **Elfogadta / Nem fogadta el**; elfogadottnál a kivitelezés időszaka, kezdése, napjai és az utókalkuláció, valamint a **Fizetés** kártya; a hozzá tartozó nyitott tartozások; **Szerkesztés**, **PDF és küldés**, másolás új ajánlatként, törlés.

**Szerkesztés mint külön mód:** a Szerkesztéssel (vagy az Új ajánlattal) indul a három lépés (Projekt › Anyag és árak › Ajánlat). Közben nincs alsó menüsor: a fejlécben az ügyfél neve, alul az összeg-sáv és a Tovább / PDF és küldés gomb; a fejléc **×** gombja bezárja a szerkesztést – mentett ajánlatnál az adatlapjára, újnál a Kezdőlapra visz (a munka megmarad, az Új ajánlat csempe „félkész: …” sorral jelzi, és üres „Kezdés”-sel újra megnyílik).

**Bevétel oldal (egyszerűsítve):** felül a kör (az időszakban teljesült rész a teljesült + még várható összegből), mellette a **profit** (nagyban), a bevétel és a várható még; alatta minden cél kisebb körrel (kész / várható ív, ütem-pöcök, állás / cél, várható még) – rákoppintva szerkeszthető. Gombok: + Bevétel, − Kiadás, + Cél. A Havi bontás, a Kézi tételek és az **Ajánlatok** statisztikája alapból összecsukva; a társ / megosztás a kártya alján egy linkkel.

**Profit = munkadíj + az anyagon maradó haszon:** a **profit** mindenhol (Kezdőlap, Pénz, cél, profit/munkanap, Ajánlatok lista, belső összesítő, utókalkuláció) a munkadíj és az anyagon maradó haszon (bolti ár − beszerzési ár) összege, utókalkulációnál a pótmunkával növelve és az egyéb költségekkel (fuvar, segítő…) csökkentve. Az anyag haszna **külön is látszik**: a Pénz *Zsebben* csempéjén („anyag 40e Ft”), az *Elosztás* sávban saját (borostyán) részként a munkadíj mellett, a havi bontásban („ebből anyag …”), az ajánlat belső összesítőjében („– ebből munkadíj / – ebből haszon az anyagon”) és az utókalkulációban. Társ esetén a társ a munkadíjból részesül (a beállított %), az anyag haszna a tiéd. A korábbi külön *Széf* oldal megszűnt; a bevétel (amit az ügyfél fizet) nem változott.

**Kezdőlap (Bento, a mintaterv szerint):** az app ezzel indul. Fent nagy **Kezdőlap** cím, alatta a saját név és titulus (Beállítások → Saját adataim, pl. „Horváth Marcell • Víz- és fűtésszerelés”); jobbra a **profil** (Beállítások), a **kereső** és a **csengő** (a lezárásra váró, lejárt és mai teendők száma jelvényen; koppintva a Kezdőlap Teendők kártyájához görget). Alatta pontosan három sor: **1. Következő munka** (üveg Hero): „Következő · 08:00”, az ügyfél neve, az utca (a fejléc egy sorban: „Következő · holnap · 08:00 · 2 nap”), alatta egy sorban a **Navigáció** (Google Térkép az ügyfél címével) és a **Hívás** (csak ha van telefonszám); a kártya többi részére koppintva az ügyfél adatlapja. **2.** *+ Új ajánlat* („Új felmérés & kalkuláció”, félkésznél „Folytatás: név”) és *Naptár* („N munka · Ma ütemezve”). **3.** *E havi profit és bevétel* (a hónap neve, nagyban a profit – zöld, veszteségnél piros –, alatta „Bevétel 420e Ft”; társ esetén a saját rész; a kézi bevételek és kiadások is benne vannak; koppintva a Pénz fül) – és *Függő ajánlatok* („2 db · Döntésre vár”, koppintva az Ajánlatok az Elküldve szűrővel); ha nincs függő ajánlat, de van kintlévőség, helyette a *Kintlévőség* („85e Ft · 1 ügyfél tartozik”, koppintva a Tartozások), különben a csempe halvány. **4. Gyors bevétel / kiadás:** zöld **+ Bevétel** és piros **− Kiadás** gomb a kisebb-nagyobb tételekhez (pl. készpénzes javítás, üzemanyag, apró anyag). Az ablakban az összeg az első mező (számbillentyűzettel), egy koppintással választható kategória (bevételnél: Készpénzes munka, Kisebb javítás, Kiszállási díj, Előleg; kiadásnál: Üzemanyag, Anyag, Szerszám, Parkolás, útdíj, Étkezés), megjegyzés, dátum (alapból ma), társ esetén „Kié?”. **Mentés és újabb** gombbal több tétel is felvihető egymás után. A tétel a Pénz fül *Kézi tételei* közé kerül (ott szerkeszthető, törölhető), és beszámít a bevételbe és a profitba (az e havi csempébe is); alatta „December · kézi tételek +12 500 · −4 700 Ft ›” összesítő, koppintva a Pénz fül.

**Anyag beszerzése:** a korábbi pakolólista, majd az „Anyag beszerezve” pipa is kikerült a felületről (Kezdőlap, adatlap, Teendők, Ajánlatok idővonal). A régi mentésekben lévő `anyagBeszerezve`, `pakolas`, `szerszamok` mezők megmaradnak, csak nem látszanak.

**Naptár fül:** a havi **Naptár** (lapozás, „Ma” gomb, a napra koppintva alatta a nap teendői időrendben és a Hozzáadás gomb), alatta a **Teendők** kártya (+ gombbal gyors feladat) és a Google Naptár szinkron sávja.

**Lecsukható kártyák:** a nagy kártyák (Kezdőlap: Naptár, Következő munka, Teendők, a hónap kártyája, Közelgő, Legutóbbi mozgások; Webshop árak: feltöltés, tételek, eredmény) fejlécére vagy a jobb oldali nyílra koppintva becsukódnak / kinyílnak; csukva csak a fejléc látszik. Az app megjegyzi, melyiket hogyan hagytad (újraindítás után is). A fejléc saját gombjai (pl. a Teendők **+** gombja) működnek, és csukott kártyát kinyitnak. A hónap kártyáján a fejléc csuk, a kártya többi része továbbra is a Bevétel oldalt nyitja.

**Lépésjelző és alsó sáv:** ajánlatkészítés közben a fejléc alatt 4 pontos sáv mutatja az utat (1 Projekt → 2 Anyag és árak → 3 Ajánlat): a kész lépés zöld pipát kap, az aktuális a saját színével kiemelve, bármelyikre koppintva oda ugrik. A „Tovább” gomb az alsó sávban van (1. lépés: **Tovább: Anyag →**, csak munkadíjnál Tovább: Ajánlat →; 2. lépés: **Tovább: Ajánlat →**), az Ajánlat lépésnél ugyanott a **PDF és küldés** – mindig a hüvelykujj alatt. Az összegek nagyobbak, üresen „0 Ft”.

**Küldés:** az Ajánlat oldalon egy fő gomb (alsó sáv: PDF és küldés); a „Csak a PDF letöltése” és az „E-mail írása (PDF nélkül)” a **További lehetőségek** alatt.

**Csak munkadíj vagy anyaggal együtt:** az ügyfélsávban (a Lakossági / B2B váltó alatt) és az Új ajánlat választóban választható (az Ajánlat lépésben már nincs külön kapcsoló), hogy az ajánlat **anyaggal együtt** vagy **csak a munkadíjat** tartalmazza. Csak munkadíjnál az anyag nem számít bele sem a végösszegbe, sem a haszonba (az alsó sávban „Anyag: –”), a Projekt utáni *Tovább* egyből az Ajánlatra visz (az Anyag lépés halványan, de megnyitható), nincs bolti ár figyelmeztetés, a PDF-ből kimarad az anyag szakasz, a Feltételek közé bekerül: „Az ajánlat kizárólag a munkadíjat tartalmazza; a beépítendő anyagot a megrendelő biztosítja.”, és a levél is ezt írja. Az anyaglista megmarad (pakolólistának és a munka leírásához), visszaváltva az anyag újra beleszámít. A régi ajánlatok anyaggal együtt maradnak. A Gyakori kiállások kártya megszűnt; a kiállások a Vízszerelési kiállások csempén adhatók meg.

**Anyag és árak egy oldalon:** fent az Anyaglista (küldés a boltnak, tételek, alján a plusz tételek), alatta az „Árak a boltból” rész: Bolti árajánlat (PDF feltöltése), Boltok összevetése, Egységárak. Az ajánlat így 3 lépés; a régi „Árak” hivatkozások ide visznek.

**Két PDF egyszerre:** a Bolti árajánlat csempén a „Bolti PDF-ek feltöltése” gombbal egyszerre kijelölhető a bolt két PDF-je. Az app mindkettőt beolvassa, a közös tételek összege alapján összeveti őket: az **olcsóbb lesz a kedvezményes**, a drágább a bolti ár (kiírja, hány %-kal olcsóbb és hány közös tétel alapján). Ha mégis fordítva van, a „Fordítva van? Csere” egy koppintással megcseréli. Egy PDF kijelölésekor az a bolti. A „Csak bolti PDF” / „Csak kedvezményes PDF” gombokkal külön is feltölthető, mint eddig.

**Ügyfélajánlat kinézete („Modern & Ügyfélbarát”):** fejléc monogrammal (a név kezdőbetűi), nagybetűs névvel és titulussal, jobbra **ÁRAJÁNLAT** az azonosítóval, a keltével és az érvényességgel (alapból 20 nap); alatta egy sorban az elérhetőségek. Kétoszlopos kártya: Megrendelő (név, helyszín, B2B-nél adószám) és Munka jellege. Sötétkék–zöld színátmenetes **kiemelt sáv** a fizetendő végösszeggel („Alanyi adómentes (AAM) · Bruttó fizetendő összeg · Nincsenek rejtett költségek”) és 3 jelvénnyel (alapból: *12 hónap garancia*, *Felelősségbiztosítás*, *Fix áras garancia*; Beállítások → szövegek → „Jelvények”, soronként egy – csak a valóban vállalt állítást hagyd meg). A munka ütemei ikonos, számozott kártyák „Ár: X Ft”-tal (Tételes módban táblázat); utána a **Mit tartalmaz az ár? ✓ / Mit nem tartalmaz az ár? ✕** két oszlop (alapértéke a Beállításokban, ajánlatonként a Szöveg ✎ fiókban írható át; a modulok kizárásai és a „csak munkadíj” is ide kerül), 3 lépéses **ütemterv** a becsült munkanapokból, a feltételek, és alul *Készítette* / *Megrendelő jóváhagyása* vonal. A garancia alapból 12 hónap (1 év). A színek nyomtatásban / PDF-ben is megmaradnak (print-color-adjust), keskeny kijelzőn az oszlopok egymás alá kerülnek. Időpontfoglalás gomb nincs (a foglalás funkció törölve). A **Beállítások → Az ajánlat PDF kinézete** kártyán választható a **felépítés** (a megszokott sorrend, vagy az összesítő rögtön a bevezető után) és a **szín**.

**Csőrendszer márkája:** a munkaleírásban („Hideg- és melegvíz-vezeték kiépítése … ötrétegű csőrendszerrel”) a márkát maguk a csövek adják (pl. Rehau Rautitan), nem az idomok vagy kiegészítők (pl. TDM sárgaréz idomok); ha a csőnek nincs felismerhető márkája, nem ír márkát.

**Elfogadott ajánlat automatikusan a Google Naptárban:** ha a Google Naptár be van állítva, az elfogadott (Elfogadva / Kivitelezés / Kész) ajánlat kivitelezési időpontja gombnyomás nélkül felkerül a naptárba (pár másodperccel a mentés után). Ha később adod meg vagy módosítod az időpontot, a napok számát, a kezdés idejét, a címet vagy az adatokat, az esemény magától frissül; ha törlöd az időpontot, az ajánlatot elutasítottra állítod vagy törlöd, az automatikusan felvitt esemény törlődik (a kézzel felvitt eseményt elfogadáskor átveszi, nem kerül fel kétszer). Belépést magától nem kér: ha épp nincs csatlakozva, a Naptár fül tetején sáv jelzi („N elfogadott munka időpontja még nincs a Google Naptárban”), és a „Csatlakozás és feltöltés” gombbal egy koppintással minden felkerül; csatlakozáskor és induláskor is magától lefut. A nem elfogadott ajánlatoknál (pl. felmérés) a „Mentés a Google Naptárba” gomb ugyanúgy megvan.

**Beszédes csempék:** a kitöltött csempe a lényeget mutatja (pl. „2 WC-tartály, 1 zuhanyzó, 1 bojler +1”), az üres csempe kisebb és háttér nélküli. Az üres Anyag oldal elmondja, honnan jön a lista, és egy gombbal a Projektre visz.

**Kinézet:** Beállítások → Kinézet: **Sötét üveg** (alap), **Világos** (Bento) vagy **Automatikus** (a telefon beállítása szerint). A választás az eszközön megmarad; a korábbi „Napfény” beállítás a világosra vált. Nyomtatáskor / PDF-nél mindig világos.

**Kereső a Kezdőlapon:** a fejléc **nagyító** ikonjával megjelenő mező (üresen, máshova koppintva eltűnik) egyszerre keres az ajánlatokban és a saját feladatokban – ügyfélnév, cím, munka helye, e-mail, ajánlatszám, feladatnév, megjegyzés szerint, ékezet nélkül is; telefonszámnál csak a számjegyek számítanak (a „30 123” és a „06 30…” is megtalálja a „+36 30 123…”-at). A találatra koppintva megnyílik az ajánlat / a feladat; az ajánlatoknál hívás és útvonal gomb.

**Új ajánlat:** az „Új ajánlat” a „Hogyan kezdjük?” választót nyitja (lásd *Új ajánlat választó és harmonika*): **Gyors kalkuláció** (előbb a tételek, az ügyfél a végén) vagy **Felmérés rögzítése** (név, cím, telefon, időpont → azonnal az Ajánlatok közé kerül **Felmérés** állapotban, a Kezdőlapon és a Naptárban is látszik), illetve sablon vagy korábbi ajánlat másolása.

A régi oldalsó (☰) menü megszűnt: a fő oldalak az alsó menüsoron vannak, a ritkábbak (Beállítások, Webshop árak) a fejléc **profil** ikonja alatt; fent az aktuális oldal neve látszik. Alul az aktuális ajánlat munkadíja, anyaga és végösszege csak az ajánlat készítése közben látszik (Projekt, Anyag, Árak, Ajánlat); a Kezdőlapon, az Ajánlatok, Naptár, Bevétel és Beállítások oldalon nem foglal helyet. A menüben hét pont van. Az első négy az aktuális ajánlat lépései: **Projekt**, **Anyag**, **Árak**, **Ajánlat**. A másik három:
- **Ajánlatok:** napi teendők, az elmentett ajánlatok listája állapot szerinti szűréssel; a fejléc **+** gombja: „Ajánlat felvétele”.
- **Bevétel:** bevétel és profit a teljesült munkákon, célok, társ / megosztás, havi bontás, az ajánlatok statisztikája, felül időszakválasztó.
- **Beállítás:** ami minden ajánlatra érvényes: saját adatok (név, cím, adószám), az ajánlat állandó szövegei, munkasablonok, AI beállítás, társ, biztonsági mentés, kinézet.
 A menüpontok mellett kis szám mutatja az anyaglista tételeinek számát, és hogy hány tételnek van már bolti ára.

## Kiállás-csomagok szerkesztése

A Projekt lépésben egy kiállás nevére vagy ikonjára koppintva megnyílik a szerkesztője: a neve átírható (a beépített kiállásoké is), az anyagcsomagja (egy kiállásra számolva) a tételek átírhatók, törölhetők, újak vehetők fel, vagy PDF-ből beolvashatók. A változás minden további ajánlatra érvényes ezen az eszközön; az „Eredeti csomag visszaállítása” gombbal visszaáll az alkalmazás csomagja. A módosítások a biztonsági mentésbe és a „Könyvtár letöltése (CSV)” exportba is bekerülnek.

A Fűtés, a Szerelvények és a Gerinc és külső szerelés kártyán is van „Új …” gomb (Új fűtési tétel, Új szerelvény, Új tétel): az így felvett saját tétel abban a kártyában jelenik meg, és ugyanúgy működik, mint az egyéb munkák (név, egységár, egység, megjegyzés, anyag; a nevére koppintva szerkeszthető, törölhető).

Új kiállás is felvehető (pl. bidé, piszoár): a „Vízszerelési kiállások” kártya „Új kiállás” gombjával, névvel és anyagcsomaggal (kézzel vagy PDF-ből). Ugyanúgy működik, mint a többi kiállás – alapszerelés jár utána, a csomagja az anyaglistára kerül –, a nevére koppintva átnevezhető, szerkeszthető, törölhető, és bekerül a mentett ajánlatokba és a biztonsági mentésbe.

A többi sor is szerkeszthető (koppintás a sor nevére vagy ikonjára): a szerelvényeknél, a fűtésnél és a külső szerelésnél a megnevezés az ajánlaton, az egységár, a megjegyzés és a tételhez rendelt anyag (egységenként); a hőtermelőnél a kiválasztott típusé; a gerincnél az 1 fm-re jutó anyag (alapból cső és csőhéj). A módosított sorok neve mellett kék pont látszik, és mindegyik visszaállítható az eredetire.

A Projekt lépés fő pontjai (kiállások, fűtés, szerelvények, gerinc és külső szerelés, egyéb munkák) összecsukhatók: csukva csak a kitöltött sorok látszanak, a „Továbbiak” / „… megadása” gombbal nyílik a többi.

## Bővített árlista és céges (B2B) ajánlat

A munkadíj-táblázat új tételei (pl. lefolyó kiállás, falhorony, iszapleválasztó, kiszállási díj) kategóriájuk szerint jelennek meg a Projekt lépés szakaszaiban (vízszerelés, fűtés, szerelvények, gerinc, „Általános tételek”), ugyanúgy csempézve és a nevükre koppintva szerkeszthetően, mint a régiek. A mentett ajánlatban `extra.<kód>` néven tárolódnak; a régi mentések változatlanul betöltődnek.

Az ügyfélsávban és az „Új ajánlat” ablakban a **Lakossági / B2B Céges** váltó állítja az ügyfél típusát. B2B módban:
- megjelenik az ügyfél adószáma, és a PDF Megrendelő mezőjébe is bekerül;
- látszik a „Céges szolgáltatások” szakasz (SLA, óradíj, karbantartás); lakossági módban ezek a tételek nem számítanak bele (a beírt mennyiség megmarad);
- a PDF fizetési (8–15 napos átutalás) és garanciális (12 hónap, 1 év) feltételei a céges szöveget használják, ha a Beállításokban nincs saját szöveg;
- a „+10% anyagkezelési költség” jelölővel az anyag bolti ára 10%-kal nő (tételenként kerekítve), és az ajánlat a nagykereskedelmi beszerzés szövegét kapja.

A céges tételek az ütemezett ajánlatban külön ütemben („Céges szolgáltatások és karbantartás”) szerepelnek.

## Egyéb munkák

A Projekt lépés „Egyéb munkák” kártyáján az „Új munka” gombbal a táblázatban nem szereplő munka vehető fel (pl. hőcserélő csere): megnevezés, egységár, egység, megjegyzés az ajánlaton, és ha kell, a munkához tartozó anyag (egy munkára számolva). Ezután minden ajánlatnál ott van a többi sor között; a mennyiség szerint beleszámít a munkadíjba, az anyag pedig felkerül az anyaglistára. A nevére koppintva szerkeszthető vagy törölhető. Az „Anyag PDF-ből” gombbal egy PDF (anyagszükséglet vagy bolti ajánlat) tételei – megnevezés, mennyiség, egység – egyszerre bekerülnek a munka anyagai közé; azonos nevű tételnél a mennyiség összeadódik. Az eszközön tárolódik, és bekerül a biztonsági mentésbe; a mentett ajánlat a benne használt munkák leírását is megőrzi.

## Ajánlatok és profit

Az Ajánlat lépésnél a „Mentés az ajánlatok közé” gombbal az ajánlat bekerül az Ajánlatok közé; utána minden változás magától mentődik. Az „Új ajánlat” tiszta lappal indít (a saját adatok maradnak), a listából bármelyik ajánlat újra megnyitható a projekttel, árakkal, PDF-ekkel és plusz tételekkel együtt.

- Állapotok: Felmérés, Anyaglista elküldve, Árak megérkeztek, Ajánlat elküldve, Elfogadva, Kivitelezés, Kész, Elutasítva.
- Az Ajánlatok lépés tetején évre szűrhetően: a **profit** az elfogadott (elfogadva, kivitelezés, kész) ajánlatokon (munkadíj + az anyagon maradó haszon), a bevétel, az elfogadott ajánlatok száma és aránya, és a döntésre váró ajánlatok értéke.
- Biztonsági mentés: **Biztonsági mentés és visszaállítás** kártya: „Mentés letöltése (JSON)” (`ajanlatok-mentes-ÉÉÉÉ-HH-NN.json`) / „Visszaállítás (JSON)”, az ajánlatokkal, a saját adatokkal és a könyvtár bővítéseivel; így másik eszközre is átvihető.
- **Adatbiztonság (`src/sema.js`):** a mentett ajánlatok `schemaVersion: 1`-et kapnak; a régi (verzió nélküli) adatok betöltéskor migrálódnak (hiányzó mezők alapértéke, a tételek `source: 'auto' | 'manual'` jelölése – bolti PDF-ből jött plusz tétel *auto*, kézi tétel *manual* –, egész forintos összegek). A **Visszaállítás** előbb ellenőrzi a fájlt (hibás / idegen / újabb verziós fájlnál magyar hibaüzenet, és semmi nem íródik felül), majd megerősítést kér („A jelenlegi adatok felülíródnak. Folytatod?”), felülírja az ajánlatokat és a mentésben lévő beállításokat, és újratölt. A kártyán (csukva is) „Utolsó mentés: 2026. dec. 21.”; ha még nem volt, vagy több mint 7 napja, borostyán színnel emlékeztet. A Google Drive-ról visszatöltés továbbra is összefésül.
- **Tárhely-védelem:** minden `localStorage` hozzáférés `try/catch`-ben; privát módban vagy megtelt tárhelynél (`QuotaExceededError`) az app nem áll le, rövid magyar értesítés (toast) jelzi.
- **Egész forint:** a munkadíj sorai tételszinten kerekítve, a mentett összegek (munkadíj, anyag, árrés, végösszeg) egész forintban; az elosztás már eddig is.
- **Névtelen piszkozat:** ügyfélnév nélküli (Gyors kalkuláció) ajánlat mindenhol egységesen „Névtelen kalkuláció · dec. 21.” (Ajánlatok, adatlap, Kezdőlap, Naptár, Pénz, teendők).
- **Hibakezelés:** a CSV-k betöltése, a PDF készítés és a JSON mentés / visszaállítás hibájánál rövid magyar értesítés (toast) jelenik meg (pl. „nincs internetkapcsolat?”), az app nem áll le.
- **Telepíthető app (PWA):** a `manifest.webmanifest` önálló (standalone) módot kér, az iOS meta tagek miatt a főképernyőről teljes képernyős appként indul, és az app tartós tárhelyet kér, hogy a böngésző ne ürítse magától. **iPhone-on figyelem:** a főképernyőre tett app tárhelye külön van a Safaritól – áttérés előtt Safariban készíts „Mentés letöltése (JSON)” mentést, és az appban „Visszaállítás (JSON)”-nal töltsd vissza.
- **Rétegek:** a lebegő elemek közös `z-index` skálát használnak (`--z-base` 1, `--z-sticky` 100, `--z-sheet-backdrop` 190, `--z-sheet` 200, `--z-modal` 300, `--z-toast` 400), így a fiókok, ablakok és értesítések nem takarják ki egymást.
- A logika a `src/ajanlatok.js`-ben van.


**Lista sok ajánlatnál:** a lista csoportokra bomlik: *Most zajlik*, *Kezdés december / 2027. január…* (hónaponként, kezdés szerint sorban), *Kezdés nélkül*, *Döntésre vár*, *Folyamatban*, *Befejezett munkák* és *Elutasított* (alapból csak az aktuális hónap – pl. „Kezdés december” – és a „Most zajlik” nyitva, a többi becsukva; kereséskor minden nyitva); a csoportfejen a darabszám és a **profit** összege. Egy ajánlat egy kompakt, kétsoros kártya: fent a név és jobbra hangsúlyosan a **profit**; alatta egy sorban elfogadottnál a **kivitelezés kezdése** és hossza (pl. „dec. 7., H 08:00 · 3 nap”), különben az ajánlat kelte, majd a hely, jobbra kisebben a végösszeg („össz.”). A „Kezdés nélkül” csoport sárga (fejléc, csík, halvány háttér, „nincs időpont”), hogy ne olvadjon bele a többibe. Az Elfogadva / Elküldve / Elutasítva állapotot a kártya színe mutatja (külön címke csak a többinél). Rákoppintva az ügyfél adatlapja nyílik. Legfelül a szűrők (darabszámmal); a keresőt (név, cím, ajánlatszám, ékezet nélkül is) a fejléc **nagyítója** nyitja, üresen elhagyva újra elrejtőzik.

## Futtatás

```
npm install    # egyszer (esbuild)
npm run build  # minden módosítás után: dist/app.js és a verziójel az index.html-ben
npm start      # http://localhost:3000
npm test
```

A program a `src/` mappában van, a weboldal a `dist/app.js` csomagolt változatot tölti be. A hivatkozás a tartalomból számolt verziójelet kap (`dist/app.js?v=…`), így a telefon böngészője nem keverheti a régi és az új fájlokat.

### Telefonról

Az alkalmazás GitHub Pages-en fut: https://hmarci99-star.github.io/-raj-nlat/

Ha a böngésző menüjében a „Hozzáadás a kezdőképernyőhöz” lehetőséget választod, saját ikonnal indítható. A beírt adatok és árak csak az adott eszköz böngészőjében tárolódnak, a webre nem kerülnek fel.

A weboldal statikus fájlokból áll. Közvetlenül fájlként (`file://`) megnyitva nem működik, mert a CSV-t be kell töltenie.

## Következő lépések

1. Az árbeolvasás finomítása valódi bolti válaszok alapján. A szkennelt (képként mentett) PDF-ből nem lehet szöveget kiolvasni.
2. Csomag-felülírás szerkesztése a felületen; a gerinc idomai és a 25-ös cső.
3. Több ajánlat mentése és kezelése, ajánlat-követés: állapot, következő lépés, határidő.

## Mentés, becsült árak, ellenőrzés küldés előtt

- **Automatikus mentés:** nincs külön „Mentés” gomb. Az új ajánlat az első érdemi szerkesztéskor (ügyfél neve / címe / telefonja, egy tétel, kézi munkadíj) magától az Ajánlatok közé kerül piszkozatként, utána minden változás kis késleltetéssel mentődik. Az üresen hagyott új ajánlat nem kerül a listába. Az app megnyitása és egy ajánlat puszta megnyitása nem írja át a módosítás idejét. A 3. lépés tetején az **Állapot** választó és a „Mentve” jelzés látszik.
- **Becsült és friss ár:** új ajánlatnál a lista tételei, amelyeknek korábbról ismert a bolti ára (ármemória), azonnal árat kapnak, „becsült ár” jelöléssel (dőlt, halvány). A bolt PDF-je vagy beillesztett válasza után az ár „friss ár” lesz; kézzel átírva a jelölés eltűnik. Az „Árak törlése” után nem tölt vissza magától (a „Korábbi árak beírása” gombbal visszahozható). A korábban mentett ajánlatok árai megnyitáskor nem változnak.
- **Ellenőrzés küldés előtt:** nincs állandó figyelmeztető sáv. A „PDF és küldés” gombra: ha nincs ügyfélnév, kompakt ablak kéri be (név, cím, telefon – nem kötelező), és mentés után folytatja a küldést; ha anyag-tételek vannak, de 0 az anyagköltség, rákérdez: „Kitöltöm” vagy „Küldés így is”.

## Kezdőlap, Projekt, Ajánlat lépés (3. fázis)

- **Kezdőlap:** felül a két csempe (Árajánlatkészítés · Időpontok és munkák), alattuk csak akkor a „Folytatás” sáv, ha van félbehagyott ajánlat. A **Következő munka** kártya a legközelebbi elfogadott munkát mutatja (ügyfél, munka neve, időpont, cím, pakolólista állása) Navigáció, Pakolás és Naptár gombbal. A havi körnél a gyors gombok feliratosak: **Bevétel** / **Kiadás**. A Teendők feljebb kerültek.
- **Projekt (1. lépés):** felül ügyfélsáv, **alapból összecsukva**: egy sor mutatja a nevet és a munkát, alatta a címet, az ügyfél típusát és hogy csak munkadíj vagy anyaggal együtt. Koppintásra lenyílik (név nélküli, új ajánlatnál nyitva indul). Lenyitva: név, **a munka rövid neve** (pl. „Fürdőszoba felújítás” – ez látszik az Ajánlatok listán és a Következő munka kártyán), cím. A cím melletti gomb a telefon helyéből írja be a címet: a koordinátát az OpenStreetMap (Nominatim) fordítja címre; ha ez nem megy, a koordináta kerül be. A **Fotó, jegyzet** gomb: belső jegyzet és helyszíni fotók – csak ezen a készüléken (a fotók a böngésző tárhelyén), nem kerülnek az ügyfélajánlatba, a biztonsági mentésbe és az AI-hoz sem. A Foglalási link küldése a Beállításokban van.
- **Ajánlat (3. lépés) – PDF-központú:** a lépésjelző alatt egy sorban 3 matt kapszula: **Belső 🔒 | Beállítás ⚙️ | Szöveg ✎**; alattuk a képernyő nagy részén maga a fehér, lekerekített **PDF-előnézet** (görgethető). Alul tömör sáv: **Össz. (AAM)** és **PDF és küldés**. A kapszulák alulról felúszó üveg fiókot nyitnak (húzócsík, ×, elhalványított háttér; Esc vagy a háttérre koppintás bezárja):
  - **Belső 🔒** – *Csak neked látható · Az ügyfél nem látja*: kiemelt **Nettó profit** (mentazöld) és alatta **Ft / nap** kapszula; 2×2 rács: Munkadíj (koppintva szerkeszthető), Anyagköltség, Anyag árrés, **Munkanap** (alapból a kivitelezés idejéből, átírható); alul „Anyaglista tételes elszámolás ›” (a belső összesítő és a Belső összesítő PDF).
  - **Beállítás ⚙️**: állapot, ügyfél és munka kártyája (**Ügyféladatok szerkesztése** – az Ajánlat adatai űrlap), **Csomagáras / Tételes** váltó, a „+ Szöveges modulok” (alapból csukva), az összegek bontása, további lehetőségek (csak PDF, e-mail).
  - **Szöveg ✎**: bevezető, a munka leírása, kivitelezési idő, „Mit tartalmaz / nem tartalmaz az ár” listák; „Átírás közvetlenül a PDF-en” és „Újrakezdés az eredetiből”. A feltételek (fizetés, garancia…) a Beállításokban.
- **Ajánlatok lista:** legfelül a „Kezdés nélkül” és az **Utánkövetendő** (elküldött, döntésre vár) csoport. Egy kártyán csak három adat: bal felül az **ügyfél neve** (halványan mellette a munka rövid neve, céges ajánlatnál egy kis **B2B** jelvény), bal alul egy halvány sor (a kivitelezés kezdése, „N napja elküldve” vagy az ajánlat kelte · település · végösszeg; szűk kijelzőn a település rövidül), jobb oldalt középen zölden a **profit** (pl. „+ 224 727 Ft”). Minden más az ügyfél adatlapján látszik.

## Sötét üveg felület (alap) és Bento elrendezés

Arculat: `.claude/skills/ui-design-system/SKILL.md` (Sötét üveg / Glassmorphism), szerkezet: `.claude/skills/app-architektura/SKILL.md` (4 fül, Bento kezdőlap).

- **Háttér:** mély éjkék gradiens (`#070A14 → #0C1222`); **üvegkártyák:** `rgba(16,23,42,.65)`, 20 px elmosás, hajszálvékony fehér szegély, felül finom jégkék élfény, 24 px-es lekerekítés.
- **Szöveg:** fehér, a másodlagos jeges ezüstkék (`#94A3B8`); mikro-címek jégkékek (`#38BDF8`).
- **Fő gomb / Új ajánlat:** elektromoskék gradiens (`#1D4ED8 → #0284C7`) fénylő szegéllyel; a másodlagos gombok áttetszők.
- **Következő munka (Hero):** üvegkártya bal oldali jégkék fénycsíkkal; alul egy sorban a Navigáció és a Hívás gomb.
- **Naptár csempe:** finom jégkék; **E havi profit** neon menta.
- **Alsó menü:** lebegő, elmosott sötét üveg kapszula; az aktív fül jégkék, felette neon pont.
- **Tételválasztó:** áttetsző üvegcsempék két oszlopban; kijelölve 1,5 px jégkék keret, belső ragyogás és − db + léptető.
- A **Világos** (Bento) téma: homokszürke háttér `#F4F1EA`, fehér kártyák, terrakotta `#C85A28`, palakék `#26354D`, égkék, menta.
- Az üveg témát a `html.uveg` osztály kapcsolja (Sötét üveg, vagy Automatikus + sötét telefon); minden üveg-szabály `@media screen` alatt van.

## Alanyi adómentesség (AAM) figyelése

Az app figyeli, mennyire vagy közel az alanyi adómentesség éves értékhatárához (`src/elszamolas.js`, `aamAllas()`):
- **Bevétel:** a teljesült munkák végösszege (anyaggal együtt, a teljesítés napja szerint) és a pozitív kézi tételek. A kiadás nem csökkenti.
- **Várható:** az elfogadott, idén teljesülő munkák.
- **Értékhatár:** alapból a törvényi határ (2025-ben 18 millió, 2026-tól 20 millió Ft). A Pénz nézet AAM-kártyáján (**Határ ✎**) átírható, és a figyelés kikapcsolható.

Ahol megjelenik:
- **Pénz:** „Alanyi adómentesség · ÉÉÉÉ” kártya sávval (zöld, 80%-tól sárga, várható vagy tényleges túllépésnél piros) és teendővel.
- **Kezdőlap:** 80% felett, vagy ha várhatóan átléped, figyelmeztető sáv; koppintásra a Pénz fül nyílik.
- **Ajánlat lépés:** ha az éppen készülő ajánlattal idén átlépnéd a határt, piros figyelmeztetés az előnézet fölött.

A szám becslés, a pontos számítás a könyvelőé.

## A társ kifizetéseinek követése

A Pénz nézet **„<Társ> elszámolás”** kártyája (`tarsElszamolas()`):
- **Jár neki:** a társ része az összes teljesült munkából.
- **Kifizetve:** a rögzített kifizetések összege.
- **Még fizetendő:** a kettő különbsége, lilával.
- A folyamatban lévő munkákból várható rész külön sorban látszik.

A még nem kifizetett munkák listában szerepelnek; koppintásra a kifizetés a munka hátralévő összegével előtöltve nyílik meg. A **+ Kifizetés rögzítése** gombbal munkához nem kötött kifizetés is felvehető, ez a legrégebbi nyitott munkákra számít. A kifizetések a lenyíló listában szerkeszthetők és törölhetők.

Az ügyfél-adatlapon a társ része alatt látszik, hogy ki van-e fizetve; ha nincs, ott a **Kifizetem** gomb.

Tárolás:
- `arajanlat.tars-kifizetesek`: `[{ id, datum, osszeg, ajanlatId?, megj? }]`
- `arajanlat.aam`: `{ ki, hatar }`

Mindkettő benne van a biztonsági mentésben. Visszatöltéskor a kifizetések azonosító szerint összefésülődnek.

## Pénz: időszak választása hónapra is

A Pénz nézet jobb felső választójában:
- fent a gyors választás: **Ez a hónap**, **Előző hónap**, **Összes év**;
- alatta évenként csoportosítva az **egész év** és mind a **12 hónap** (pl. „2027. január”).

Évnek mindig ott van az aktuális év, és az is, amelyikben adat van.

## A társ része és a neked maradó profit

Ha be van állítva a társ (Beállítások → Társ / profitmegosztás), a profit mindenhol a **társ kifizetése után neked maradó rész** (`sajatProfit(r)`; a „Szima” profilnézetben a társ része):
- **Ajánlatok:** a kártyák profitja, a csoportfejek („3 db · profit …”), a Közelgő idővonal és a Lépni kell kártyák.
- **Ügyfél-adatlap:** a Profit és a Profit / munkanap sor a saját részed. Alatta a **„<Társ> része · 40% munkadíj”** lila színnel (az ajánlatnál megadott %, üresen az alapbeállítás), majd halványan a **„Közös profit (a kifizetés előtt)”**.
- **Kezdőlap:** a havi csempén a saját profit alatt lilával „Szima 54e Ft”, és a „várható még” részletezése is a saját részt mutatja.

A **Pénz** nézetben a társ része lila: az Elosztás sávban és jelmagyarázatban, a Zsebben és a Várható csempe alján („Szima: 54e Ft”), és a Havi bontásban.

Utókalkuláció után minden a valós számokból számol (`profitOsztas(valosOsszeg(r), …)`).

## Ajánlat küldése e-mailben (tagolt levél)

A „PDF és küldés” után a **Most küldd el az ügyfélnek** ablak:
- **E-mail (PDF csatolva):** a PDF szöveg nélkül nyílik meg a levelezőben (pl. Gmail). A tagolt levélszöveg a vágólapra kerül, ezt a levél szövegébe hosszan nyomva → Beillesztés teszed be. Így nem olvad egy bekezdésbe: a Gmail app a megosztott szöveg sortöréseit eldobja, a beillesztettét nem.
- **Viber, Messenger, más:** a PDF a levél szövegével együtt megy.
- **E-mail PDF nélkül:** `mailto:` link, kitöltött címzettel, tárggyal és szöveggel.

A levél (`ugyfelLevel()`) tagolt:
- megszólítás;
- köszönet, és hogy mellékelten küldöd az ajánlatot (a helyszínnel);
- „Az ajánlat főbb adatai:” felsorolással (• Munkadíj, • Anyagköltség, • Fizetendő végösszeg), alatta az ÁFA-mentesség;
- érvényesség és a következő lépés („Elfogadás esetén elegendő erre a levélre válaszolnia…”);
- aláírás külön sorokban (név, titulus, „Tel.:”, „E-mail:”).

A felsorolásjelek miatt egy bekezdésbe olvasztva is olvasható marad.

## Az ajánlat formája az előnézet végén

Az Ajánlat lépésben az ügyfélajánlat előnézete alatt az **Az ajánlat formája** kapcsolóval egy koppintással vált a két forma között:
- **Csomagáras:** a munkadíj ütemenként összesítve, anyaglista nélkül, csak a csoportokkal.
- **Részletes:** a munkadíj tételesen, az anyag részletes listával.

Ugyanez a beállítás a Beállítás ⚙ fiókban is megvan (`data-ao-mod`: `ajanlat.munkadijTetelesen` / `ajanlat.anyagTetelesen`).

## Projekt fő csoportok hozzáadása és törlése

A Projekt lépés részletes tétellistájában minden fő csoport ceruzájával (nyitott csempén) a csoport átnevezhető és eltávolítható:
- **Beépített csoport** (pl. Gerinc és külső szerelés): **Csoport eltávolítása**. Csak elrejtés, az adat megmarad. A csoportok alatti **Eltávolított csoportok (N)** gombbal visszahozható. Ha egy ajánlatban van benne megadott tétel, ott továbbra is látszik.
- **Saját csoport**: **Csoport törlése**. A tételei nem vesznek el, az Egyéb munkák (illetve csak anyagos csoportnál az Anyagcsomagok) közé kerülnek.

Az **Új csoport** gombbal saját fő csoportot veszel fel névvel. Kétféle lehet: munka munkadíjjal (és anyaggal), vagy csak anyag (munkadíj nélkül). A tételeit a csoport „Új tétel” gombjával adod hozzá. Minden ajánlatnál megjelenik. Tárolás: `arajanlat.sajat-csoportok` (`[{kod: 'csop-…', nev, csakAnyag?}]`) és `arajanlat.rejtett-szakaszok`. Mindkettő a biztonsági mentésben is benne van.

## Kis naptár a Kezdőlapon

A Kezdőlap „Következő munka” kártyájának jobb felén (a kártya kb. fele, teljes magasságban; a bal oldal arányosan kisebb) kis naptár látszik (ezért a külön Naptár csempe kikerült; alatta az „+ Új ajánlat” széles, lapos gomb) a mostani héttől 5 hétre. A következő munka napjai kiemelve, a többi kivitelezés halványabban, a más bejegyzés (feladat, felmérés, Google-esemény) pöttyel. A mai nap keretes. Koppintva a Naptár fül nyílik. 340 px-nél keskenyebb kijelzőn rejtve.

## Anyagcsomagok (csak anyag, munkadíj nélkül)

A Projekt lépésben külön **Anyagcsomagok** csempe van. Az „Új anyagcsomag” gombbal névvel és anyaglistával (egy csomagra számolva) veszel fel csomagot, például fürdőszobai apróanyagot. A csempén megadott darabszámmal szorozva csak az anyaglistába kerül. Munkadíj-sor nem lesz belőle, a munkadíjat és a végösszeget nem növeli. Minden ajánlatnál használható. Tárolás: saját tétel `szakasz: 'anyagcsomag'`, `egysegar: 0` értékkel.

## Kiállás duplikálása

A kiállás szerkesztőjében (a kiállás nevére koppintva – beépített és saját kiállásnál is) a **Duplikálás** gomb új, külön saját kiállást nyit „… (másolat)” névvel, az ablakban éppen látható munkadíjjal és anyagcsomaggal; átnevezed, módosítod, és Mentés. Az eredeti kiállás nem változik (a duplikáláskor az eredeti ablakban el nem mentett módosítás csak a másolatba kerül).

## Projekt csoportok átnevezése

A Projekt lépés részletes tétellistájában a fő csoportok (Vízszerelési kiállások, Fűtés, Szerelvények, Gerinc és külső szerelés, Egyéb munkák, Általános díjak…) neve átírható: a nyitott csempe címe mellett a **ceruzára** koppintva (Mentés, illetve „Eredeti visszaállítása”). Az új név minden ajánlatnál így látszik (`arajanlat.szakasz-nevek`: `{ szakasz kódja: név }`), és a biztonsági mentésbe is bekerül (`beallitasok.szakaszNevek`); az árakat és a tételeket nem érinti.

## Anyag lépés – kompakt, fiókos nézet

A 2. lépés tetején három gomb: **Bolti PDF ↑**, **+ Anyag**, **Árrés 🔒** – mind alulról felúszó fiókot nyit. Alattuk az anyaglista kategóriánként csukható csoportokban („› Szerelvények (4) — 75 403 Ft”), soronként a név, „25 m · 1 180 Ft/m” és a sorösszeg; az ár nélküli tétel borostyán „nincs ár” jelzést kap. Egy sorra koppintva kompakt szerkesztő nyílik (mennyiség, bruttó egységár egész forintban, törlés); a módosított tétel kézi (`source: 'manual'`) lesz, a törölt listatétel a „Törölt tételek” közül visszahozható. A lista fejlécén **Küldés a boltnak**; ha elküldted, az állapotsor „Elküldve a boltnak · várjuk az árajánlatot”, a PDF feltöltése után „✓ fájlnév · X/Y ár frissítve” – koppintva a PDF fiók nyílik.

**Cső és idomok (Rehau / TECE / Comap):** a kompakt nézetben a lista fölött, egy koppintással vált (TECE-nél TECElogo cső és idomok toldóhüvellyel, mint a Rehau; Comapnál MultiSkin cső, préselt idomok, toldóhüvely és O-tartó nélkül); ugyanaz a beállítás, mint a részletes nézetben.

- **Bolti PDF és árak:** szaggatott feltöltő (egy vagy két PDF – kettőnél az olcsóbb a beszerzési/kedvezményes ár), a fájl kártyáján „✓ X tétel ára frissül”, „+ Y új tétel felismerve”. Az **Árak alkalmazása a listára** kapcsolóval (alapból be) dönthető el, hogy a meglévő árakat is felülírja-e (kikapcsolva csak a hiányzókat tölti ki); az **Alkalmazás a listára ✓** gomb veszi át. Az alkalmazott PDF a kuka ikonnal eltávolítható (az árai, mennyiségei és felvett tételei törlődnek). A PDF-ből jött ár egész forintra kerekítve kerül a listára. Hibás / szkennelt PDF-nél magyar értesítés jelzi.
- **+ Anyag:** élő keresés az ismert tételek között (könyvtár, korábbi plusz tételek, ármemória; ékezet nélkül is), `− db +` léptetővel; alatta gyors kézi anyag: megnevezés, mennyiség, egység, bruttó egységár.
- **Árrés 🔒 (csak neked):** *Bolti listaár* (alap: az ügyfél a bolt listaárát fizeti, az árrés a bolti és a kedvezményes ár különbsége), *+ %* vagy *+ fix Ft* felár az anyagra. A felár a tételek egységárába épül be (fix Ft-nál arányosan elosztva), az ügyfél csak a végső egységárat látja; ahol nincs kedvezményes ár, a beszerzés a bolti ár. Élő összesítő: beszerzési költség, árrés (Ft, %), ügyfélnek számolt anyagösszeg. Az ajánlattal mentődik (`ajanlat.anyagArresMod`, `ajanlat.anyagArres`); a régi ajánlatok felár nélkül nyílnak.
- **Alsó sáv:** „ANYAG: X Ft” és alatta kicsiben „Munka: Y Ft” (koppintva a munkadíj szerkeszthető), jobbra **Tovább: Ajánlat →**. Minden változás azonnal megjelenik a 3. lépés PDF-előnézetében és a Belső fiókban.
- Üres listánál: „Az anyaglista még üres.” – **← Vissza a projekthez** / **Bolti PDF feltöltése**. Csak munkadíjas ajánlatnál rövid megjegyzés jelzi, hogy a lépés kihagyható.
- A korábbi részletes kártyák (külön bolti / kedvezményes PDF, szöveg bemásolása, boltok összevetése, egységár-táblázat, csőrendszer, duplikátumok összevonása, könyvtárba mentés) a **Részletes anyaglista és árak (haladó)** linkkel érhetők el.

## Anyaglista elfogadott munkáknál

Az anyaglista az ajánlat mentésekor eltárolódik (`adat.anyagLista`), így a boltnak küldhető lista és az utókalkuláció a szerkesztés megnyitása nélkül is megvan. A kipipálható pakolólista és az anyag-pipa megszűnt (lásd fent).

## Kinézet

Lásd fent: **Sötét üveg felület**. Jelentéshez kötött színek: zöld csak a profit, a bevétel és az elfogadott / kész; piros csak a kiadás, a lejárt és a hiányzó adat. Kivitelezés kék, felmérés barna, feladat szürke a naptárban és a Teendőkben.

## Új ajánlat választó és harmonika

**Választó – „Hogyan kezdjük?”:** minden „+ Új ajánlat” (Kezdőlap csempe, Ajánlatok fejléc +) ugyanazt az alulról felcsúszó üveg lapot nyitja. Fejléc: *Új ajánlat* és ×; alatta nagy cím és egy kapcsoló: **Anyaggal együtt** (alap) | **Csak munkadíj**. B2B kapcsoló itt nincs: minden új ajánlat lakossági (AAM); a B2B az ügyfélsávban állítható.
- **Gyors kalkuláció** (jégkék, kiemelt kártya): „Előbb a tételek és az ár, ügyfél a végén” – egyből a tételekhez (kérdés-felelet harmonika) visz a választott anyag-móddal, ügyfél nélkül. Az ügyfélsáv csukott „Ügyfél megadása” sor (rákoppintva kitölthető); ha a küldésig / PDF-ig sincs név, a **Kinek szól az ajánlat?** ablak kéri be (név, cím, telefon, e-mail), és utána megy tovább a PDF-hez.
- **Felmérés rögzítése:** rövid űrlap – ügyfél neve, cím (*Pl. Szombathely, Fő u. 12.*), telefon (nem kötelező), felmérés időpontja. Mentéskor az ajánlat **Felmérés** állapotban az Ajánlatok közé kerül, az időpont a Naptárba, és az ügyfél adatlapja nyílik.
- **Vagy másolás sablonból:** *Panel alap* (WC tartály, zuhanyzó, mosdó, mosógép kiállás), *Kádcsere* (kád, csaptelep, 2 sarokszelep), *Radiátorcsere* (radiátorcsere kötéstávval, szelep, termofej, nyomáspróba), utánuk a saját sablonok – egy koppintással betöltik a tételeket, és a szerkesztő nyílik.
- **Korábbi ajánlat másolása →:** kereshető lista (név, munka, cím, ékezet nélkül is; összeg, tételszám, dátum).
- Legalul: *Kész ajánlat felvétele PDF-ből*.

Másoláskor (itt és az adatlap „Másolás új ajánlatként” gombjával) a tételek és az anyagok mély másolatként kerülnek az új ajánlatba, a dátum mai, az ügyfél neve, címe, elérhetősége, az ajánlatszám és a felmérés időpontja üres; a munka neve, típusa (lakossági/B2B) és az anyag-mód megmarad. Az eredeti ajánlat nem változik. Az új ajánlat mentetlen piszkozatként nyílik; mentéskor **Felmérés** (Folyamatban) állapotba kerül.

**Projekt lépés – kérdés-felelet harmonika:** az alaprajz, a helyiség-fülek és a hosszú kategória-rács helyett négy összecsukódó kérdés; egyszerre egy van nyitva (jégkék #38BDF8 felső szegély), a megválaszolt egy sorra csukódik („✓ Munka jellege: Felújítás ›”), rákoppintva újra nyílik.
1. **Munka jellege:** Felújítás, Csere / javítás vagy Új építés – választásra bezárul, és a 2. kérdés nyílik (a jelleg szerint előre kijelölt fázisokkal).
2. **Mely fázisok kellenek?** Bontás, Alapszerelés, Szerelvényezés, Kiszállás (több is) + Tovább.
3. **Szerelvények:** Kád, Zuhanyzó, Mosdó, Beépített WC, Álló WC, Mosógép, Törölközőszárító, Mosogató / konyha – pipa és **− db +** (0-nál „+ Hozzáad”) + Tovább.
4. **Fűtés és kazánház (opcionális):** Radiátor csere, Radiátor bekötés, Padlófűtés, Kazán csere / bekötés, HMV tároló; amíg a 3. nincs kész, halvány, de bármikor kitölthető vagy kihagyható.

A válaszokból a tételek a munkadíj-táblázat (`data/munkadij.csv`) meglévő kódjaival állnak össze (`src/varazslo.js`): Alapszerelésnél szerelvényenként kiállás (pl. 2 mosdó → 2 víz/lefolyó kiállás és alapszerelés), Szerelvényezésnél a felszerelés (mosdó, kád + csaptelep, zuhanytálca, WC-csésze…), Bontásnál szerelvényenként 1 óra általános óradíj, Kiszállásnál a helyi kiszállási díj; a fűtés kérdései közvetlenül a radiátor-, padlófűtés-, kazán- és HMV-tételek. A varázsló megjegyzi a saját részét (*auto*): ha egy korábbi választ módosítasz, csak azt cseréli, a kézzel vagy a keresőből hozzáadott (*manual*) mennyiség megmarad.

**Egyedi vagy extra tétel keresése:** alulról felúszó fiók élő keresővel („Tétel keresése... pl. csaptelep, szűrő”) és szűrő chipekkel (Összes / Alapszerelés / Szerelvény / Fűtés / Egyéb); a teljes munkadíj-árlista **+ Hozzáad** / **− db +** gombbal, azonnal az ajánlatba kerül. Alul **Kézi tétel hozzáadása** (név, mennyiség, egységár): az ajánlat kézi munkadíj sora lesz.

**Alsó sáv a Projekt lépésen:** balra a **„X tétel · Y Ft ▴”** kapszula (Y a munkadíj), koppintva fiókban a tételek: mennyiség módosítása, törlés (×), a kézi tételek is, és a figyelmeztetések; jobbra **Tovább: Anyag →**. A régi, kategóriás tétellista (saját kiállás, új munka, gerinc, hőtermelő…) a **Részletes tétellista (haladó)** linkkel nyitható ki (alapból csukva). A számítás és a mentés formátuma nem változott; a válaszok a projekt `varazslo` mezőjében mentődnek, a régi ajánlatok változatlanul nyílnak (üres varázslóval, a tételeik megmaradnak).

## Pénz áttekintés

A Pénz fül (a fejlécben „Pénz”, jobbra az év választó és a profil) a mintaterv szerint:
- **3 csempe:** *Zsebben* (a teljesült munkák profitja; társsal a saját részed), *Kintlévőség* (a ki nem fizetett „nekem tartozik” tételek, koppintva a Tartozások), *Várható* (az elfogadott, még nem teljesült munkák, koppintva az Ajánlatok az Elfogadott szűrővel).
- **Havi előrejelzés („Terv & tény”):** az előző két hónap, ez a hónap és a következő; a teljesült rész tömör oszlop (ez a hónap zöld, fénylő, összeggel), a várható szaggatott kék keretes oszlop összeggel.
- **Elosztás (Teljes: X Ft):** társsal a két fél része (név · összeg · %), alatta a Közös / saját / társ nézetváltó; társ nélkül a bevétel profit és anyag szerinti aránya.
- Alatta a Tartozások · Közös könyv gombok, majd a célok, a + Bevétel / − Kiadás / + Cél gombok, a havi bontás és a kézi tételek.

A számítás nem változott (ugyanazok az összesítők adják a számokat).

## Gyors UX-takarítás (2026. dec.)

- **Ajánlatok:** minden kártya jobb felső sarkában **PDF / küldés** ikon (betölti az ajánlatot, és egyből a PDF / küldés lépést nyitja – ugyanaz, mint az adatlap „PDF és küldés” gombja); a település a teljes második sort kapja. (A szűrősáv és a statisztika-kártya azóta kikerült, lásd *Ajánlatok: teendő-központú nézet*.)
- **Teendők a Kezdőlapon:** a Teendők kártya (lejárt, mai, holnapi és közeli teendők, anyag-figyelmeztetés, tartozások) a Bento sorok alatt, a saját **+** gombjával (egysoros gyors felvétel, pl. „8:00 Kiss Béla 25000”, fölötte **Ma / Holnap** választó – alapból Holnap, az app megjegyzi; ha a szövegben van nap, pl. „péntek”, az számít –, és a Részletes űrlap). A Kezdőlap átlátszó fejléce görgetéskor hátteret kap, így nem fedi a kártyákat. A Naptárban már nincs második Teendők kártya; ott a nap kártyájának **Hozzáadás** gombja van.
- **Naptár:** Ha a Google Naptár be van állítva, a hónap alatt **Csak munka** kapcsoló: egy koppintással elrejti a személyes Google-eseményeket a naptárból és a Teendők közül (az app megjegyzi).
- **Pénz:** a fejléc „Pénz”; az időszak alapból **Ez a hónap** (választható: Előző hónap, évek, Összes év). Hónapnál a számok az adott év összesítőjének hónap-sorából jönnek; a *Várható* csempe is a választott időszakra szól: hónapnál az abban a hónapban még teljesülő (ütemezett, el nem végzett) munkák, évnél az abban az évben, *Összes év*-nél az összes folyamatban lévő munka (az időpont nélküli elfogadott munkák csak az évnél és az összesnél számítanak).

## Munkává alakítás

Az elfogadott, még időpont nélküli ajánlatnál az Ajánlatok listában (a kártya alján, kompakt gombként) és az ügyfél adatlapján kiemelt palakék **Munkává alakítás** gomb: kiválasztod a kivitelezés napját / napjait (a foglalt napok jelölve), majd a kezdés idejét (nem kötelező). Mentés után a munka a **Naptár**ban látszik (ha csatlakozva vagy, a Google Naptárban is), és az adatlap nyílik meg (az *Anyag* pipával). Ugyanazt menti, mint az adatlap Kivitelezés kártyája (kezdés, munkanapok, kezdési idő), a Mégse semmit nem változtat.

## Csempés megadás

A Projekt lépésben a kiállások, szerelvények és munkák **két oszlopban, nagy ikonos fehér csempék**: koppintás = +1; a kijelölt (0-nál több) csempe 2 px-es palakék keretet kap (sötét témában narancsot), és alján beépített **− db +** léptető jelenik meg (44 px-es gombok); hosszan nyomva nyílik a tétel szerkesztője. Görgetés közben alul végig látszik a munkadíj, a végösszeg és a Tovább gomb. A folyóméteres tételeknél (gerinc, külső szerelés) a hossz a csempén írható be. A hőtermelő és a kapcsolók a kártyákon maradnak. Az ajánlatkártyák bal szélén színes csík jelzi az állapotot.


Bármelyik beépített tétel (kiállás, fűtési tétel, szerelvény, gerinc, külső szerelés) eltávolítható a listából: hosszan nyomva a csempét megnyílik a szerkesztője, ott „Törlés a listából”. A kártya alján megjelenik az „Eltávolított tételek (n)” gomb, ahol bepipálva bármelyik visszaállítható. Ha egy régebbi ajánlatban mégis van mennyisége, a csempe megjelenik. A saját (új) tételeknél a szerkesztőben a „Törlés” végleg törli őket. Az eltávolítások a biztonsági mentésbe is bekerülnek.


**Szakaszok nagy csempeként:** a Projekt oldal szakaszai (Vízszerelési kiállások, Fűtés, Szerelvények, Gerinc és külső szerelés, Egyéb munkák, Munkadíj – benne a kézi munkadíj sorokkal) két oszlopban; ha egy csempe egyedül maradna a sorában, teljes szélességű lesz, nagy csempeként jelennek meg, első indításkor csukva; ezután minden csempe olyan állapotban marad (nyitva / csukva), ahogy legutóbb hagytad – újraindítás után is. Mindegyiken látszik, mennyi van benne megadva (pl. „3 kiállás”, „2 tétel megadva”, „Összesen 360 000 Ft”, vagy „nincs megadva”); a kitöltöttek kiemelt kerettel. Rákoppintva a csempe teljes szélességben kinyílik a tételeivel, a fejlécére koppintva becsukódik. Ugyanígy működik az **Árak** (bolti árajánlat feltöltése, boltok összevetése, egységárak), az **Ajánlat** (mentés és állapot, ajánlat adatai, ügyfélajánlat összeggel, belső összesítő a profittal) és a **Beállítások** oldal (saját adatok, szövegek, Google Naptár, kapcsolatok, utolsó biztonsági mentés, kinézet), az **Anyag** oldalon pedig egy kártya: az Anyaglista (tételszám, hány tételnek van bolti ára, plusz tételek száma), az alján a **Plusz tételek**kel.

**iPhone nagyítás:** érintőképernyőn minden beviteli mező legalább 16 px-es, mert a Safari a kisebb betűs mezőre koppintva ránagyít az oldalra, és úgy is marad (ettől lógott ki a tartalom jobbra).

## Anyaglista a boltnak

Az Anyaglista csempén (csukva is) a **Küldés a boltnak** gomb: Megosztás (telefonon Viber, Messenger…), E-mail vagy Másolás. Küldés után a „Bolti árajánlat” rész nyílik meg (a bolt PDF-jének feltöltése), és amíg nincs feltöltve, a csempén „Lista elküldve · a bolt válaszára vár” látszik. A Boltok összevetése és az Egységárak alul, kompakt sorként érhető el.

Az e-mailben (és a Másolás / Megosztás lehetőséggel) a tételek soronként mennek, márkánként (Rehau, Pipelife, Grohe…) egy blokkban, köztük üres sorral, sorszám és címek nélkül; a márka nélküli tételek (pl. „1/2" sarokszelep”) a végén. A levél sortörései minden levelezőben megmaradnak. Telefonon a Megosztás gombbal bármilyen alkalmazásba (Gmail, Viber, Messenger…) elküldhető.

**Cső és idomok: Rehau, TECE vagy Comap.** Az Anyaglista kártya tetején választható, ajánlatonként mentve (alapból Rehau). Comapnál a Rautitan cső Comap MultiSkin ötrétegű csőre, a PX/RX idomok és falikorongok Comap SkinPress megfelelőire cserélődnek (az azonos tételek összevonva); a toldóhüvely és az O-tartók kimaradnak, mert a Comaphoz nem kellenek. Az ügyfélajánlatban ilyenkor a gyártó Comap, a „német, prémium minőségű” kiemelés nélkül.

**TECE (TECElogo):** ugyanúgy toldóhüvelyes préskötés, mint a Rehau, ezért a csomagok és a toldóhüvely-szabály változatlanok, csak a nevek cserélődnek (`teceTetel()`). A Rautitan cső TECElogo ötrétegű csőre cserélődik (16x2,2 / 20x2,8 / 25x3,5 / 32x4,4 mm). A PX/RX idomok, a falikorongok és a toldóhüvelyek a TECElogo megfelelőikre, az O-tartók pedig TECE tartóra. Az ügyfélajánlatban a gyártó TECE, „német, prémium minőségű” kiemeléssel.

## Utókalkuláció és profit/munkanap

Az Ajánlatok listában egy elfogadott munkát lenyitva az **Utókalkuláció** gombbal a munka után beírható a tényleges anyagköltség (a boltnak fizetett), a pótmunka (amit az ügyfél pluszban fizet) és az egyéb költség (fuvar, gépbérlés, segítő), plusz megjegyzés; az ablak élőben mutatja a valós profitot, az eltérést az ajánlotthoz képest és a profit/munkanapot. Ami üres, ott az ajánlat szerinti érték marad. Mentés után a listában „VALÓS” jelöléssel a valós profit látszik, és ezzel számol a bevétel, a profit, a társ része, a cél és a statisztika is (a pótmunka a munkadíjhoz és a végösszeghez adódik). A Bevétel oldalon új mutató: **Profit / munkanap** – az elvégzett munkák átlaga a kezdéssel és napokkal megadott munkákból.

## Hívás és útvonal

Az Ajánlat adatainál megadható a megrendelő telefonszáma. A Kezdőlap „Ma és holnap” sorainál, a naptár napi listájában és a lenyitott ajánlatnál kis gombok: **hívás** (telefonon azonnal tárcsáz) és **útvonal** (a munka helye a Google Térképen, útvonaltervezéssel). A telefonszám nem kerül az ügyfélajánlatba és az AI-hoz.

## Bolti PDF anyaglista nélkül

Az Árak oldalon üres anyaglistánál is feltölthető a bolt PDF-je (bolti vagy kedvezményes): a tételei árral együtt új tételként kerülnek be az ajánlatba (az Anyag oldalon a plusz tételek közé), így a bolt listájából is indulhat egy ajánlat. A „PDF eltávolítása” ezeket is visszavonja.

## Boltok összevetése

Az Árak lépésben a „Másik bolt PDF” gombbal más boltok árajánlata is feltölthető (bruttó beszerzési ár). Boltonként látszik az összeg és hogy hány tételre adott árat, a közös tételekre vetített összeg (tisztességes összevetés), tételenként pedig zölddel a legolcsóbb. „Ezt használom”: az adott bolt árai lesznek a beszerzési árak; „Legolcsóbb árak átvétele”: tételenként a legolcsóbb. Az eredeti beszerzési árak ilyenkor külön oszlopban megmaradnak, így vissza lehet állni rájuk. A boltok az ajánlattal együtt mentődnek.

## Ármemória

Az alkalmazás megjegyzi a beolvasott és kézzel beírt árakat. Új bolti PDF-nél kiírja a legalább 15%-kal drágult tételeket (régi → új ár), az ártáblázatban pedig ▲ jelzi őket. Ha egy tételnek még nincs ára, de korábbról ismert, az Anyag lépésnél becsült anyagköltséget mutat, az Árak lépésnél pedig a „Korábbi árak beírása” gombbal kitölthetők. Az ármemória a biztonsági mentésbe is bekerül.

## Mentés a Google Drive-ra

A Beállítások → Biztonsági mentés kártyán: **Mentés a Drive-ra most**, **Visszatöltés a Drive-ról** és az automatikus mentés kapcsolója. Ugyanazzal a Google-kapcsolattal megy, mint a naptár; a belépés a `drive.file` jogosultságot is kéri, így az app a Drive-on csak a saját mentéseit látja. A mentések a Drive „Árajánlat mentések” mappájába kerülnek, naponta egy fájl (`arajanlat-mentes-ÉÉÉÉ-HH-NN.json`; aznap újra mentve felülíródik), az utolsó 30 nap marad meg. Automatikusan: csatlakozáskor (ha aznap még nem volt), és amikor változnak az ajánlatok, legfeljebb óránként – csak amíg csatlakozva vagy, belépést magától nem kér. Visszatöltéskor a legutóbbi 8 mentés közül választható; az ajánlatok összefésülődnek (semmi nem törlődik). A mentés-emlékeztető sávon is van „Mentés a Drive-ra” gomb. A Google Cloud-ban a Google Drive API-t is be kell kapcsolni.

## Biztonsági mentés emlékeztető

Ha van mentett ajánlat, és 7 napja (vagy még soha) nem készült biztonsági mentés, az oldal tetején sárga sáv szól („Mentés most” / „Később” – 3 napra elhalasztja). Telefonon a mentés a megosztás menüt nyitja meg, így a fájl a Fájlokba, iCloudba, Google Drive-ba vagy e-mailbe menthető. Az alkalmazás tartós tárhelyet is kér a böngészőtől, hogy az adatokat ne törölje magától.

## Naptár és időpont

Az Ajánlat lépésben („Időpont a naptárba”) megadható a felmérés vagy a kivitelezés kezdete és hossza (felmérésnél óra, kivitelezésnél nap). A „Google Naptárba” gomb a Google Naptárban előre kitöltött eseményt nyit (ügyfél, cím, ajánlatszám, végösszeg, megjegyzés); csak menteni kell. Bejelentkezés és beállítás nem kell hozzá.


### Google Naptár összekötés

A Beállítások → **Google Naptár** kártyán egy OAuth kliensazonosítóval (Google Cloud Console, egyszeri beállítás; a lépések a kártyán vannak) az app közvetlenül a saját Google Naptáradhoz kapcsolódik, szerver nélkül (Google Identity Services + Calendar API, csak a `calendar.events` jogosultsággal). A belépés (token) kb. egy óráig érvényes, és addig az app bezárása után is megmarad (az eszközön, a biztonsági mentésbe nem kerül). Lejárat után nem kell külön belépni: ha egyszer már csatlakoztál (és nem léptél ki), az app az első koppintásodra csendben új tokent kér – a Google ablaka egy pillanatra felvillan, beleegyezést nem kér. Teljesen ablak nélküli, napokig tartó belépéshez szerveres (refresh token) megoldás kellene.
- **Naptár oldal:** a Google-események a saját munkák mellett (az Ajánlatok oldalról a külön naptár kártya kikerült, ott csak a lista van).
- **Ajánlat lépés:** a link helyett „Mentés a Google Naptárba” (felmérés órára, budapesti időben; kivitelezés egész napos, napokban), utána „Frissítés a Google Naptárban” és „Törlés a naptárból”. Az esemény azonosítója az ajánlattal mentődik. Ha az időpont ütközik egy meglévő eseménnyel, az app jelzi, és mentés előtt rákérdez.
- Kliensazonosító nélkül minden a régi módon működik (Google Naptárba link).


### Saját feladatok

A Kezdőlap „Ma és holnap” kártyáján **egy sorban** is felvehető feladat: pl. *holnap 8:00 Kiss Béla csapcsere 25000* → Enter. Az app kiszedi a napot (ma, holnap, holnapután, a hét napjai – hétfőn, kedden… –, „12.15.”, „dec 20”), az időpontot („8:00”, „7.30”, „9-kor”, „8 órakor”, „du 3”) és az összeget („25000”, „25 000 Ft”, „25e”, „25 ezer”); a maradék a feladat neve. Gépelés közben alatta látszik, mit értett belőle („holnap, péntek 08:00 · Kiss Béla csapcsere · +25 000 Ft”); nap nélkül mára kerül. A részletes ablak a **+ Feladat** gombbal érhető el: így saját feladat vehető fel (pl. anyagot elhozni, visszahívni valakit): megnevezés, nap, időpont (nem kötelező), megjegyzés. A lejárt, mai és holnapi feladatok a Kezdőlapon látszanak (LEJÁRT / MA / HOLNAP), a kör alakú pipával késznek jelölhetők, rákoppintva szerkeszthetők / törölhetők. Az app naptárában lila sávval jelennek meg; ha a Google Naptár be van állítva, oda is felkerülnek (időponttal 1 órás, anélkül egész napos esemény; késznél „✓” kerül a cím elé, törléskor onnan is törlődik). A feladatnál megadható egy **bevétel** is (pl. egy kisebb javítás díja; társ esetén, hogy kié): kipipáláskor a pipálás napjával bekerül a kézi bevételek közé (bevétel, profit, cél), a sorban „+25 000 Ft” látszik. Ha a kész jelölést visszaveszed vagy az összeget átírod, a bevétel is követi; kész feladat törlésekor a bevétel megmarad. A feladatok a biztonsági mentésbe is bekerülnek.

### Naptár nézet

A menü **Naptár** pontja havi naptárat mutat (hétfővel kezdve, ‹ › lapozás, „Ma”). A napokon színes sávok: kék = kivitelezés, narancs = felmérés (az ajánlatokból, Google nélkül is), szürke = a Google Naptár többi eseménye (ha csatlakoztál). Egy napra koppintva alatta látszik a nap minden bejegyzése; a több napos munkánál, hogy hányadik nap („2. nap / 3”). Az ajánlat bejegyzésére koppintva megnyílik az ajánlat.

**Gyors hozzáadás a naptárból:** koppints egy napra (kiválasztja, és ha kell, feljön alatta a nap kártyája), majd **még egyszer ugyanarra a napra** – vagy a nap kártyáján a „Hozzáadás” gombra. Az ablak címe és a Nap mező a választott nappal érkezik: megnevezés, nap (előtöltve), időpont és összeg (mindkettő nem kötelező). Feladatként mentődik: látszik a naptárban, a Kezdőlap teendői között és (ha csatlakozva vagy) a Google Naptárban; az összeg a kipipáláskor kerül a bevételek közé. **Nap az app naptárából:** a Nap mezőre koppintva az app saját naptára nyílik (nem a telefon dátumválasztója): a foglalt napokon (ajánlat szerinti munka, felmérés, saját feladat / kivitelezés, Google-esemény) narancs pötty, alatta „Ezen a napon már: …”; két koppintással a befejező nap is kijelölhető (ez a napok számát is beállítja). **Több napos bejegyzés:** az Időpont mellett a **Hány napos?** léptető (− / +, alapból 1), alatta kiírva az időszak („dec. 17. – dec. 21. · 3 munkanap, hétvége nélkül”) – feladatnál és kivitelezésnél is; a naptárban minden munkanapon látszik („1. nap / 3”), a Teendők között „3 munkanap”, a Google Naptárban egész napos az első naptól az utolsóig. A régi, egynapos bejegyzések változatlanok. Felül a **Feladat / Kivitelezés** váltó: a kivitelezés (ajánlat nélküli munka, pl. egy gyors javítás) a naptárban narancssárgán látszik a munkanapokon (hétvége nélkül, „1. nap / 3”; a „Kivitelezés” felirat és az ajánlatoknál az „Elfogadva” címke nélkül – a szín jelzi, csak a „Kész” látszik), a Teendők között narancs pipa-körrel (több napnál „3 munkanap”), a Google Naptárban „Kivitelezés – …” címmel, és beleszámít a Kezdőlap „N munka a következő 7 napban” sorába. A feladat ablakában (koppintás a bejegyzésre) ugyanez a váltó, vissza is állítható sima feladatra.

**Kivitelezés napokban:** az Ajánlat lépésnél kivitelezésnél a kezdés egy nap (dátum, óra nélkül), mellette a „Hány nap?”, alatta kiírva az időszak (pl. „dec. 14., hétfő – dec. 17., csütörtök (4 nap)”); a napok **munkanapok**: a szombat és a vasárnap nem számít bele (pl. csütörtöktől 3 munkanap = csütörtök, péntek, hétfő); hétvégi napot csak akkor számol, ha kifejezetten azt választod kezdő napnak. Ez érvényes a listára, a naptárra (a hétvégén nincs sáv, „2. nap / 3” munkanap szerint), a teendőkre, a bevétel teljesítési napjára és a Google Naptár eseményére (az egész napos esemény a hétvégén át tart, a leírásában felsorolva a munkanapok). Az ünnepnapokat nem hagyja ki. **Kezdés ideje:** kivitelezésnél a kezdő nap mellé óra:perc is megadható (nem kötelező): az Ajánlat lépésnél a „Kezdés ideje” mezőben, a listában a lenyitott munkánál. Megjelenik a listában („Kezdés: dec. 7., hétfő 07:30”), a teendőknél („Holnap 07:30 – Kivitelezés”), a naptárban az első napon („07:30-tól · 1. nap / 2”), az ügyfélajánlat feltételeinél („2026. december 7., 07:30 órakor”) és a Google Naptár eseményének címében („… (kezdés 07:30)”); az esemény egész napos marad.

**Időszak kijelölése:** a saját naptárválasztóban a kezdő, majd a befejező napra koppintva a napok száma magától beíródik (pl. csüt.–hétfő → 3 munkanap, a hétvége csíkozva), hónapváltáson át is; a foglalt napokon (más munka, felmérés, Google-esemény) narancs pötty. Az Ajánlat lépésnél az „Időszak kiválasztása a naptárban” gombbal, a listában az „Időszak” gombbal nyílik (ott kiválasztás után azonnal mentődik). Az Ajánlatok listában egy elfogadott munkát lenyitva a „Kezdés napja” és „Hány nap?” közvetlenül is beállítható (Mentés); ha a Google Naptár csatlakoztatva van, ott is létrejön / frissül az esemény.

## Másképp írt tételnevek

Új tétel beírásakor (plusz tétel, kiállás- és munkaanyag) a mező felajánlja a már ismert neveket, és ha a beírt név egy meglévőhöz hasonlít, alatta megjelenik: „Már van hasonló a listában…” a meglévő névvel. Rákoppintva a mező a pontos nevet és egységet veszi át, így a tétel a meglévővel összeadódik, nem lesz kétszer a listán. A hasonlóságnál a méretnek egyeznie kell („20-as” ≈ „20x2,9”, „16-os” ≈ „16,2x2,6”, de „20” ≠ „25”), a szavak sorrendje, a kis-nagybetű, az ékezet és a ragozás mindegy („Rehau 20-as cső” ≈ „Rehau Rautitan Stabil cső 20x2,9 mm”). Ismert nevek: a kiállás-könyvtár, a plusz tételek, a munkák és a gerinc anyaga, valamint a korábbi árajánlatok tételei.

## AI anyagjavaslat (kikapcsolva)

A felületen jelenleg nem látszik (a kód és a Worker megmaradt, később visszakapcsolható).

Az Anyag lépésben az „AI anyagjavaslat” kártya a kiállások, munkák, a mostani anyaglista és (ha megadod) a munka rövid leírása alapján javasolja, mi hiányzik vagy miből kevés. A javaslatok bepipálva jönnek, a mennyiség átírható, a „Kijelöltek felvétele” a plusz tételek közé teszi őket. Ismert tételnél a pontos meglévő nevet használja, így összeadódik a listán lévővel. Az ügyfél neve, címe, elérhetősége nem megy ki. Minden kérés alján látszik a becsült ára.

Pontosság: az AI megkapja a kiállások anyagcsomagjait (ezeket teljesnek kell tekintenie), a munkák és a gerinc anyagát, a használt rendszereket és márkákat (pl. Rehau PX, Pipelife KAEM) és az ismert tételneveket; csak ezeket a rendszereket használhatja. Minden javaslatnál jelzi, hogy „biztosan kell” vagy „talán”; a „talán” javaslatok alapból nincsenek bepipálva. A hasonló nevű javaslatot az app a meglévő pontos névre és egységre írja át. Ami bepipálatlan marad, azt megjegyzi, és legközelebb nem javasolja (a Beállításnál elfelejthető). A szakmai utasítás az appban van, így finomításához a Workert nem kell cserélni. Egy javaslat a sarkában lévő ×-szel egy koppintással elvethető (legközelebb sem jön). Az AI-ból felvett tételek a plusz tételek között „AI” jelölést kapnak, és az „AI által felvett tételek törlése” gombbal egyszerre törölhetők. Új ajánlatnál vagy egy másik ajánlat megnyitásakor az előző munka AI-javaslatai és leírása eltűnnek (a könyvtárba mentett tételek természetesen maradnak).

A kérés a saját Cloudflare Workereden megy át (`worker/ai-javaslat.js`), az Anthropic API-kulcs csak ott van titkosan tárolva; az appban csak a Worker címe és egy jelszó van (csak a telefonon, a biztonsági mentésbe nem kerül). A Worker csak az app oldaláról és a helyes jelszóval fogad kérést, és csak a Claude Opus 5.5 vagy Sonnet 5.5 modellt hívja.

Beállítás egyszer:
1. platform.claude.com: egyenleg feltöltése, havi költési limit, API-kulcs létrehozása.
2. dash.cloudflare.com → Workers & Pages → Create → Worker („Hello World”) → név pl. `ai-javaslat` → Deploy → Edit code: a `worker/ai-javaslat.js` tartalmát bemásolni, Deploy.
3. A Worker Settings → Variables and Secrets: `ANTHROPIC_API_KEY` (Secret, az API-kulcs) és `APP_JELSZO` (Secret, saját jelszó).
4. Az appban: Anyag → AI anyagjavaslat → Beállítás: a Worker címe (`https://ai-javaslat.<fiók>.workers.dev`) és a jelszó.

**Helyszíni fotók:** a leírás alatti „Fotók hozzáadása (max. 6)” gombbal telefonon a kamerával vagy a galériából csatolhatók képek (kazánház, strang, meglévő csövek, fürdőszoba). Bélyegképként látszanak, a × törli őket; 6 fotó után több nem adható hozzá. Az app a küldés előtt átméretezi őket (hosszabbik oldal legfeljebb 1200 px) és JPEG-be tömöríti (0,78 minőség), így egy kép jellemzően 100–250 kB. A fotók csak a memóriában vannak (nem foglalják a böngésző tárhelyét), új vagy másik ajánlat megnyitásakor törlődnek. Fotóval akkor is kérhető javaslat, ha az anyaglista és a leírás üres; az AI a képen látható csatlakozásokat, csőtípusokat és a hiányzó átalakítókat is figyelembe veszi.

## Webshop árak (bolti PDF árösszehasonlító)

Megnyitás: **profil ikon → Webshop árak**, vagy az Anyag oldalon, a bolti PDF alatt az „Olcsóbb webshop-árak keresése” gomb.

1. **Feltöltés és ellenőrzés.** Feltöltöd a bolt árajánlatát (PDF, legfeljebb 10 MB). Az AI (Claude) kiolvassa a tételeket: megnevezés, cikkszám, mennyiség, egység és a tényleges (kedvezményes) egységár. A tételek szerkeszthető táblázatba kerülnek, minden mező átírható, sor törölhető vagy kézzel felvehető. A táblázat fölötti „A PDF árai nettók (+27% ÁFA)” kapcsoló alapból arra áll, amit az AI felismert. Átkapcsoláskor a bruttó egységár a PDF-ben álló eredeti árból számolódik újra. A kézzel átírt bruttó árat a kapcsoló nem írja vissza.
2. **Összehasonlítás.** A „Legolcsóbb árak keresése” gomb tételenként keres a Google Shoppingban (Serper.dev), és egy sáv mutatja, hány tételnél tart.
3. **Eredmény.** Tételenként látszik:
   - a bolti bruttó egységár;
   - a legolcsóbb webshop neve és linkje (új lapon nyílik), a webshopos terméknév és az ár (a top 3 találat lenyitható);
   - az egységár-különbség és a tételen elérhető megtakarítás.

   Ahol a net olcsóbb, a sor zöld. Alul a teljes megtakarítható összeg látszik. Az irreális találatokat (a bolti ár 35%-a alatt vagy 250%-a felett, pl. más kiszerelés vagy alkatrész) az app kiszűri. A webshop-árak szállítási díj nélkül értendők.

A lista és az utolsó eredmény ezen az eszközön megmarad, de a biztonsági mentésbe nem kerül.

**Adatvédelem:** a teljes PDF az Anthropic API-hoz kerül, a benne lévő név és cím is. A webshop-keresésbe csak a terméknév és a cikkszám kerül.

**Felépítés.** A két kulcs csak a szerveren van, az appba és a repóba soha nem kerül:

| Fájl | Szerep |
|---|---|
| `lib/pdfExtractor.ts` | Claude-dal kiolvassa a PDF tételeit. A modell alapból `claude-haiku-4-5`, az `ANTHROPIC_MODEL` változóval állítható. |
| `lib/priceChecker.ts` | Webshop-keresés és összehasonlítás. |
| `server/kezelo.ts` | A két végpont. A Workerben és a helyi szerveren ugyanez fut. |

A két végpont:
- `POST …/pdf-tetelek`: multipart, „pdf” mező, csak `application/pdf`, max. 10 MB.
- `POST …/ar-osszehasonlitas`: JSON `{ items }`, egy kérésben legfeljebb 50 tétel. Az app 10-esével küldi.

### Beállítás egyszer (Cloudflare Worker)

1. Kulcsok:
   - Anthropic API-kulcs: platform.claude.com. Az AI anyagjavaslathoz használt kulcs is jó.
   - Serper.dev API-kulcs: serper.dev, regisztráció után.
2. dash.cloudflare.com → **Workers & Pages → Create → Worker**, név pl. `webshop-arak` → **Edit code**. A `worker/webshop-arak.js` teljes tartalmát másold be, majd **Deploy**. Ez egy új Worker, a többit nem kell bántani.
3. A Worker **Settings → Variables and Secrets** alatt, Secret típussal:
   - `ANTHROPIC_API_KEY`
   - `SERPER_API_KEY`
   - `APP_JELSZO` (saját jelszó)

   Nem kötelező: `ANTHROPIC_MODEL`, `ENGEDETT_OLDAL`.
4. Az appban: **Webshop árak → Kapcsolat beállítása**. Add meg a Worker címét (`https://webshop-arak.<fiók>.workers.dev`) és a jelszót.

Ha valamelyik kulcs hiányzik, a szerver magyar hibaüzenetben megmondja, melyik és hol kell megadni.

A `worker/webshop-arak.js` generált fájl (az Anthropic SDK-val együtt), kézzel nem kell szerkeszteni. A forrás (`lib/`, `server/`, `worker/webshop-arak.ts`) módosítása után `npm run build:worker` készíti újra; utána a Cloudflare-ben is ki kell cserélni.

### Helyi fejlesztés

1. `npm install`
2. `cp .env.example .env.local`, majd írd be a két kulcsot.
3. `npm run szerver`

Az app a http://localhost:3000 címen fut, a végpontok az `/api/…` alatt vannak. Localhoston az app beállítás nélkül is ezeket használja.

Egyéb parancsok:
- `npm run typecheck`: a TypeScript-fájlok ellenőrzése.
- `npm test`: a szerver tesztjei is, valódi hívás nélkül.

## Anyaglista szerkesztése ajánlatonként

A lista a képernyőn is márkánként csoportosítva és ábécérendben jelenik meg, mint a boltnak küldött levélben.

Az Anyag lépés listájában minden tétel mennyisége átírható, és a × gombbal törölhető. Ez csak az adott ajánlatra vonatkozik, a kiállás-csomagok nem változnak. Az átírt tételnél látszik a lista szerinti mennyiség és a „visszaállít” gomb; a törölt tételek a lista alatt („Törölt tételek ennél az ajánlatnál”) visszahozhatók. A kézi módosítás az ajánlattal együtt mentődik, és a boltnak küldött e-mailbe, az árakba és az ajánlatba is így kerül. Plusz tételnél a plusz tétel mennyisége változik, a törlés pedig magát a plusz tételt törli.

Ha ugyanaz a tétel két néven kerül a listára (pl. kézzel felvett „Rehau 20-as cső”, vagy a bolt PDF-jéből jött „RPP 1/2´´ kék rézmenetes próbadugó” a csomagban lévő „RPP 1/2 col próbadugó” mellett), a lista fölött egy helyen, sárga dobozban jelennek meg a párok („Valószínűleg ugyanaz a tétel, két néven”), egyenként „Összevonás” / „Nem ugyanaz” gombbal, és „Mind összevonása” gombbal. Kézi/AI tételnél a mennyiségek összeadódnak; a bolt PDF-jéből jött tételnél a listatétel megkapja a bolti árat, és a bolt mennyisége lesz az irányadó (a PDF eltávolításakor ez is visszaáll). Az alapkönyvtár tételei egymás között nem jeleznek; a méretnek pontosan egyeznie kell (idomoknál a méretsor sorrendje is), rövid névnél minden szónak („kombinált sarokszelep” ≠ „sarokszelep”).

## Ajánlat-modulok

Az Ajánlat oldalon, az Ügyfélajánlat részben kiválasztható szöveges blokkok (Külső közművek, Víz alapszerelés, Fűtés alapszerelés: radiátoros, Padlófűtés, Kazánházi gépészet, Szerelvényezés, Üzembe helyezés és átadás). Mindegyik: egy mondat a munkáról, „Tartalmazza” és „Nem tartalmazza” pontok, ár nélkül.
- A bejelöltek a munka sorrendjében adják az ügyfélajánlat „A munka tartalma” részét, és a bevezető mondat is felsorolja őket. A munkadíj összege, a tételes munkadíj (ha be van kapcsolva) és az összesítő ugyanúgy marad.
- „Javasolt” jelölés és egy koppintásos bejelölés a projekt munkadíj-sorai alapján (alapszerelés, radiátor, padlófűtés, kazán, szerelvények → mellé az átadás).
- A ceruzával bármelyik modul szövege átírható (minden ajánlatra érvényes; „Eredeti visszaállítása”), az alapmodul elrejthető (a Beállításokban visszahozható), és saját modul vehető fel, választható hellyel a sorrendben.
- Modul nélkül az ajánlat a korábbi módon (az anyaglista alapján) készül. A szövegek a biztonsági mentésbe is bekerülnek.
- Az ügyfélajánlaton minden modul mellett a munkafolyamatra utaló ikon (cső, radiátor, padlófűtés, kazán, csaptelep, átadás…), „1. lépés” jelölés, a „Tartalmazza” pipákkal és a „Nem tartalmazza” halványan két oszlopban; 2+ modulnál felül „a munka menete” metróvonalként: számozott, ikonos állomások egy vonalon, nyilakkal, fölöttük a szakaszok (Burkolás előtt / Más szakember / Burkolás után / Befejezés). Ha van burkolás előtti és utáni munka is, közéjük szürke, szaggatott „Burkolás, festés – nem része az ajánlatnak” állomás kerül (a modulválasztóban kikapcsolható). A PDF-ben egy modul mindig egy oldalon marad (nem törik ketté). Modul nélkül az ütemek (alapszerelés, szerelvényezés, fűtés) kapnak ikont. Az ikonok és a halvány hátterek a választott PDF-színt követik (a kézzel átírt ajánlatban is). Saját modulhoz ikon választható.
- **Csomagok:** egy koppintással több modul (Fürdőszoba felújítás, Új ház teljes gépészet, Radiátoros fűtés kiépítése, Padlófűtés kiépítése, Kazáncsere / hőszivattyú). A csomag a kijelölést cseréli, újra koppintva törli; utána modulonként módosítható. A kijelölés saját csomagként menthető (névvel, ikonnal); az alapcsomag elrejthető (a Beállításokban visszahozható), a saját törölhető.
- Kód: `src/modulok.js`.

## Tartozások

A Pénz fül alatt: elsősorban az **ügyfelek, akik még nem fizettek** („Ügyfél tartozik” – ez az alap; a munka kiválasztása kitölti az ügyfél nevét), mellette az átutalásos bolti számlák. Felül a „Nekem tartoznak” összeg, a lejárt, és – ha van – az „Én tartozom”.
- **Csatolmány: PDF vagy fotó.** A számláról, papírról készült fotó is csatolható (JPEG-re tömörítve, 2000 px); fotóból adatot nem olvas ki, azt kézzel kell beírni.
- **Bolti számla (PDF):** a bolti ajánlat / számla PDF-jéből kiolvassa a bolt nevét, a bruttó végösszeget, a dátumot, a fizetési határidőt (pl. „Átutalás (20 nap)” → dátum + 20 nap, vagy a „Fizetési határidő” sor) és az ajánlatszámot; ellenőrzés után menthető. A PDF csatolva marad, a listából egy koppintással megnyitható.
- Munkához (ajánlathoz) köthető, kézzel is felvehető; „Kifizetve” gombbal lezárható (visszavonható).
- A lejárt és a holnap / ma esedékes tételek a Kezdőlapon a „Ma és holnap” listában jelennek meg (kipipálva kifizetett), a menüben jelvény mutatja a sürgőseket, a Kezdőlapon csempe az összeget.
- A tartozások a biztonsági mentésbe (fájl, Drive) bekerülnek, **a csatolt PDF-ek és fotók nem**: azok csak azon a készüléken vannak (IndexedDB), ahol feltöltötted.
- Kód: `src/tartozasok.js` (kiolvasás, összesítés), `src/fajltar.js` (PDF-tár).

## Bevételszámláló

Az Ajánlatok oldal tetején a „Bevétel” kártya a **teljesült** munkákat mutatja: egy elfogadott ajánlat a beírt kivitelezés utolsó napján (kezdés + napok − 1) kerül be a bevételbe és a profitba, ha nincs időpont, akkor amikor „Kész” állapotba kerül. Addig „várható”: a kártya külön mutatja a még hátralévő, elfogadott munkák összegét (és hogy ebből mennyi nincs dátumhoz kötve). A **havi bontás** hónaponként a bevételt (sávval) és a profitot mutatja, az előre beírt hónapoknál a várható összeget. A „+ Bevétel” / „− Levonás” kézi tételek (ajánlat nélküli munka, korrekció) a saját dátumukon számítanak bevételnek és profitnak. A „Profit a teljesült munkákon” mutató is így számol; mellette az „Elfogadott érték” az elfogadott ajánlatok teljes összege.

## Sablonok, másolás, egy gombos küldés, napi teendők

- **Sablonok** (Projekt lépés teteje): a mostani munka elmenthető névvel (pl. „Panel fürdő”); betöltéskor új ajánlat indul a kiállásokkal, munkákkal, plusz és kézzel átírt tételekkel – ügyfél, időpont, bolti árak és PDF-ek nélkül. A sablonok törölhetők, és bekerülnek a biztonsági mentésbe.
- **Másolás** (Ajánlatok listában): egy korábbi ajánlatból ugyanígy új ajánlat indul.
- **„Kész: PDF és küldés”** (Ajánlat lépés): elmenti az ajánlatot, „Ajánlat elküldve” állapotba teszi, megnyitja a PDF-mentést, utána egy gombbal a levelet az ügyfélnek (a PDF-et a gemkapoccsal kell csatolni).
- **Teendők** (Ajánlatok teteje): mai/holnapi és a következő 7 nap időpontjai (felmérés, kivitelezés – a több napos kivitelezés minden napján), a 3+ napja elküldött, döntés nélküli ajánlatok („Hívd fel”), a 2+ napja a boltnak elküldött anyaglisták, és a 7+ napja változatlan felmérések. Rákoppintva megnyílik az ajánlat; a × mára elrejti.

## Ügyfélajánlat (PDF)

Profi, kompakt felépítés, a munkából generált tartalommal: fejléc (név, titulus, elérhetőség, ajánlatszám, kelt, érvényesség), megrendelő és munkahely, megszólítás (magázó vagy tegező, az ajánlatonként választható) és bevezető, a szakmai indoklás, majd
1. **A munka tartalma** ütemenként (Alapszerelés – a burkolás előtt, Szerelvényezés – a burkolás után, Fűtéstechnika, Egyéb munkák), pontokba szedve, ütemenkénti munkadíjjal (vagy tételesen),
2. **Anyag és műszaki tartalom**: a beszerzés módja, az anyagár dátuma és a beépülő anyag közérthetően, felhasználás szerint csoportosítva (Vízvezeték, Lefolyó, Csőszigetelés, Elzárók és bekötések, WC, Fűtés, Rögzítés és segédanyagok), rövid, nem szakmai leírással; a fő (prémium) gyártó kiemelve, a sor elején (pl. „REHAU vízvezeték – …”); alatta „A beépülő anyagok főbb gyártói” (a minőség jelzése): márkánként, hogy miből (pl. „REHAU – vízvezeték · német, prémium minőségű”, „PIPELIFE – lefolyó”). A legnagyobb anyagértékű elöl, ár nélkül a tételszám dönt; legfeljebb 8, csak azonosítható szerepű gyártó (`foGyartok()`); alatta (alapból bekapcsolva, az „Anyaglista az ajánlaton” választóval) a **részletes anyaglista**: a bolti PDF szerinti tételek mennyiséggel, kompaktan, kis betűvel, két oszlopban, márkánként csoportosítva (az egytételes márkák az „Egyéb” csoportban, teljes névvel); választható helyette a tételes melléklet árakkal (külön oldalon) vagy semmi,
3. **Összesítés** (ütemek, anyag, végösszeg, ÁFA-mentesség),
4. **Feltételek**: kezdés, kivitelezési idő, fizetés, garancia, mit nem tartalmaz, érvényesség (új ajánlatnál alapból 20 nap); zárás és aláírás. Az alap garancia: 12 hónap (1 év) kivitelezői garancia.

Az állandó szövegek (titulus, anyagbeszerzés, fizetés, garancia, „nem tartalmazza”) az Ajánlat adatai → „Az ajánlat állandó szövegei” alatt állíthatók; üresen az alapszöveg kerül be (a fizetés üresen kimarad). A halvány alapszöveg szerkeszthető: belekoppintva beíródik a mezőbe, és átírható; változatlanul elhagyva a mező újra üres marad. Az Ügyfélajánlat kártyán élő előnézet látható.

**A munka leírása az anyaglistából:** az Ügyfélajánlat csempe tetején az app az anyaglista tételeiből javasol munkaleírásokat: *Vízszerelés* (egyben), *Alapszerelés – a burkolás előtt* (vízvezeték pl. „Rehau ötrétegű csőrendszerrel”, vízkiállások száma a falikorongokból, lefolyó, csőszigetelés, falba épülő WC-tartály, mosógép-csatlakozó, folyóka), *Szerelvényezés – a burkolás után* (WC-csésze, mosdó, csaptelepek, bojler, sarokszelepek), *Fűtésszerelés*, *Kültéri munkák* – csak azt, amihez van anyag. Egy vagy több bejelölhető (a „Vízszerelés egyben” és az ütemenkénti leírás kizárja egymást): a pontjai a „Munka tartalma” részbe kerülnek (ha a munkadíjból már van ilyen ütem, annak pontjai közé, különben külön blokkban összeg nélkül), és a bevezető kiegészül: „Az ajánlat a következő munkákat tartalmazza: alapszerelés és szerelvényezés.” A választás az ajánlattal mentődik.

**Kézi átírás:** az Ajánlat lépésnél a Szöveg ✎ fiók „Átírás közvetlenül a PDF-en” gombjával az előnézetben bármelyik szöveg átírható (koppintás a szövegre, gépelés), a „Kész” gomb lezárja. A PDF és a „Kész: PDF és küldés” ezt a változatot használja, és az ajánlattal együtt mentődik. Ha utána az ajánlat adatai változnak (tételek, árak, szövegek), a kézzel írt változat nem frissül: erre figyelmeztetés jelenik meg, és az „Eredeti visszaállítása” újra a számolt ajánlatot adja.

**Ha elrontottad:** szerkesztés közben a „Mégse – mostani módosítások elvetése” mindent (szöveget és átírt összeget) visszaállít arra, ahogy a „Szöveg szerkesztése” megnyomása előtt volt. Az „Újrakezdés az eredetiből” a számolt ajánlatot hozza vissza; ha összeget is átírtál, megkérdezi, hogy azok maradjanak-e.

**Összeg módosítása az ajánlaton:** szerkesztés közben az összegek pontozott aláhúzással látszanak. Egy ütem összegére (pl. Alapszerelés) koppintva megadható, mennyi legyen az ajánlaton (pl. 100 000 helyett 120 000 Ft). A különbség „Egyeztetett módosítás” sorként kerül az ütembe, így a munkadíj összesen, az összesítő, a végösszeg, a felső összegek, a mentett ajánlat és a profit is újraszámolódik, a kézzel átírt szöveg megmarad. A különbség tárolódik, így ha később új tétel kerül az ütembe, annak ára hozzáadódik. Az ablakban az „Eredeti visszaállítása” törli a módosítást. Az anyag és a végösszeg számolt érték, azokat az árak, illetve az ütemek módosítják.

## Ajánlatok: teendő-központú nézet

Az Ajánlatok fül nem állapot szerint szűr, hanem azt mutatja, mivel kell foglalkozni. Fejléc: cím balra, jobbra keresés, jégkék **+** (Új ajánlat választó) és profil.

- **Lépni kell (X)** (borostyán pont): először az *elfogadott, de időpont nélküli* munkák (borostyán csík, „Elfogadva · Időpont kell”, profit, **Ütemezés** gomb → Munkává alakítás ablak), utána a *legalább 3 napja válasz nélküli elküldött* ajánlatok, a legrégebbi elöl (kék csík, „Elküldve · X napja nincs válasz”, profit, **Rákérdezés** gomb). A Rákérdezés előre megírt üzenettel kínál **Hívás / SMS / E-mail** lehetőséget (ami az ügyfélnél meg van adva), illetve egy koppintással **Elfogadta / Nem fogadta el**. Ha nincs ilyen: „Nincs teendő”.
- **✓ Rendben · Közelgő:** idővonal – most zajló munkák, majd hónaponként az ütemezettek (első sorban a kezdés napjával, más évnél az évszámmal): darabszám és a várható **profit** (munkadíj + anyag haszna − egyéb költség; az anyag beszerzési ára nincs benne), „Ütemezve” vagy „Most zajlik”. Rákoppintva lenyílnak a munkák kártyái.
- **Többi ajánlat:** csukható csoportok – Készülő ajánlatok, Elküldve (válaszra vár, 3 napnál frissebb), Befejezett munkák, Elutasítva.
- Kereséskor (nagyító) egyszerű találati lista.

## Ajánlatok felvétele kézzel vagy PDF-ből

Az **Új ajánlat** választó alján a „Kész ajánlat felvétele (PDF-ből vagy kézzel)” linkkel máshol készült vagy korábban elfogadott ajánlatok is felvehetők. A leggyorsabb: ügyfél, munkadíj és az anyag összege (bruttó), ha kell a beszerzési ár a profithoz és a kivitelezés kezdete – tételes anyag nélkül is. Részletesen: ügyfél, dátum, állapot (alapból „Elfogadva”), cím; az anyag a régi ajánlat vagy a bolti árajánlat PDF-jéből olvasható be (név, mennyiség, egység, bruttó egységár – átírható, a pipával kihagyható, „+ Tétel”-lel kézzel bővíthető), a munkadíj kézzel írható (több sorban is). A „Kedvezményes PDF” gombbal a kedvezményes (beszerzési) árajánlat is feltölthető: tételenként beírja a kedvezményes egységárat (a bolti néven vagy hasonló néven párosítva), és ebből számolja az „Anyag beszerzési ára összesen” mezőt, alatta az anyaghasznot és a profitot. Ugyanígy az „Anyag összesen, bruttó” mező is magától kitöltődik a tételek bolti árából (mennyiség × bolti ár, csak a bepipált tételek). Kézzel átírva az marad érvényes (pl. kerekített régi ajánlatnál), üresre törölve újra számol. Ahol nincs kedvezményes ár, ott a bolti ár számít beszerzésnek. Az összeg kézzel felülírható; üresre törölve újra számol. Mentéskor az ajánlatok közé kerül („régi” jelöléssel), beleszámít a statisztikába és a bevételbe; a „Megnyitás” ugyanebben az ablakban szerkeszti. Bepipálva a tételek neve és ára a tudástárba (ármemória, névjavaslatok, AI) is bekerül, a dátumával – a régebbi ár nem írja felül az újabbat. A „Másolás” egy régi ajánlat anyagából új ajánlatot indít.

Felvételi mód: **Teljes ajánlat** (alapértelmezett) – a munka teljes értékű, szerkeszthető ajánlatként kerül be (anyag plusz tételként a PDF áraival, munkadíj kézi munkadíj-sorként, a megadott állapottal; a kivitelezés kezdete és napjai a naptárba és a Teendők közé kerülnek, az ügyfél PDF újra elkészíthető), vagy **Lezárt munka** – csak nyilvántartás a statisztikához és a bevételhez. Egy lezártként felvett ajánlat később teljessé alakítható (Megnyitás → Felvétel módja: Teljes).

## Kézi munkadíj ajánlatonként

A Projekt lépés Munkadíj csempéjén belül, a „Kézi munkadíj – ennél az ajánlatnál” részben – vagy gyorsan az Ajánlat lépés Belső 🔒 fiókjában a **Munkadíj** csempére, illetve az alsó sáv **Munka** összegére koppintva (felugró ablak: a tételekből számolt rész, a kézi sorok, élő összesen) – összegként is megadható munkadíj (több sorban, pl. „Alapszerelés 420 000”, „Szerelvényezés 80 000”). Hozzáadódik a csempékből számolt munkadíjhoz, és az ügyfélajánlaton a megnevezés szerinti ütembe kerül (szerelvényezés, fűtés, egyéb, különben alapszerelés).

## PDF készítése

Az „Ügyfélajánlat PDF”, a „Belső összesítő PDF” és a „Kész: PDF és küldés” gomb a PDF-fájlt magában az appban készíti el (html2canvas + jsPDF, `vendor/pdfgen/`, MIT licenc), mert a kezdőképernyőről indított webappban (iPhone) a nyomtatás nem működik. Az oldaltörés a szakaszok, pontok és sorok határán történik. Számítógépen a fájl letöltődik; telefonon a „Megosztás / mentés” gombbal a Fájlokba menthető vagy közvetlenül e-mailhez (Mail, Gmail), Viberhez csatolható – a „Kész: PDF és küldés” „PDF küldése” gombja a levél tárgyát és szövegét is átadja. Ha a PDF-készítés nem sikerülne, a nyomtatás menü nyílik meg.

## Társ: a profit megosztása

A Bevétel kártyán a „Társ / megosztás” gombbal megadható a társ neve és a része a munkadíjból (pl. 40%, ha 60–40%-ban osztoztok); az anyagon szerzett haszon nem oszlik meg, az a tiéd. Ezután a kártyán „Közös / [te] / [társ]” nézet választható: a saját nézetben a nagy szám az adott személy profitja (a teljesült munkákból), mellette a várható része, és a havi bontás is személyenként. Közös nézetben a profit mellett a megosztás is látszik, és a „Profit a teljesült munkákon” mutató is. Ajánlatonként felülírható a társ része (Ajánlat adatai: pl. 0, ha egyedül csináltad); a belső összesítő is mutatja a két részt. A kézi bevételtételeknél választható, kié (közös – a munkadíj arányában –, a tiéd vagy a társé). A beállítás bekerül a biztonsági mentésbe.

## Közös könyv a társsal

Közös felület a társaddal: ő is látja a közös munkákat, és ő is beírhatja a közös bevételeket, kiadásokat – de semmi máshoz nem fér hozzá. A **Pénz → Közös** fülön van (a menüben: Közös könyv).

**Mit lát a társ:** csak a „Közös munka”-ként megjelölt, elfogadott munkákat, és ezekből is csak a rövid megnevezést (amit te adsz meg – az ügyfél neve soha), a dátumot, a munkadíjat és a saját részét; plusz a közösen beírt tételeket és az elszámolást. Nem lát: ügyfélnevet, címet, telefont, anyagot, árakat, végösszeget, anyaghasznot, a többi munkádat, a saját kézi tételeidet. Ezt a **szerver** ellenőrzi (a társ kódjával a szerver eleve csak a közös adatot adja ki, és a munkák listáját nem írhatja felül) – nem csak az app rejti el.

**Használat:**
- Az ügyfél adatlapján (elfogadott munkánál) a **Közös munka** kártyán kapcsold be, és adj egy rövid megnevezést (pl. „Fürdőszoba, Szombathely”). Változáskor az app magától feltölti.
- A Közös oldalon: **+ Bevétel**, **− Kiadás**, **⇄ Átadás** (pénz, amit a másiknak adtál).
- A bevétel és a kiadás **közös**: a társ része a Társ beállításban megadott % (a munkadíj-megosztás aránya). A társ csak a saját beírásait módosíthatja / törölheti; te mindet.
- **Elszámolás:** felül látszik, ki kinek mennyit ad még (pl. „Marci → Peti: 20 000 Ft”). Feltételezés: a munkák pénzét te kapod meg, ezért a társ része neked jár tőle; aki közös kiadást fizetett, annak a másik a saját részét adja; aki közös bevételt kapott, az a másik részét adja tovább; az átadás ezt rendezi.
- **A társ telefonján:** a „Meghívó a társnak” gombbal küldd el a linket; a belépőkódot külön (szóban, üzenetben) add meg. A társ kódjával az app csak a Közös oldalt mutatja. iPhone-on: ha a kezdőképernyőre tett appból lép be, ott a Beállítás → szerver címe + kód (a meghívó szövegében benne a cím).

**Beállítás a Cloudflare-ben (egyszer, kb. 10 perc, ingyenes):**
1. Cloudflare → **Storage & Databases → D1 SQL Database → Create**, név pl. `kozos-konyv`.
2. **Workers & Pages → Create → Worker** (pl. `kozos-konyv`) → **Edit code** → a `worker/kozos-konyv.js` teljes tartalmát másold be → **Deploy**. (Ez egy új Worker, az AI-s Workert nem kell bántani.)
3. A Worker **Settings → Bindings → Add → D1 database**: Variable name `DB`, adatbázis: `kozos-konyv`.
4. **Settings → Variables and Secrets** → két **Secret**: `KOZOS_EN_KOD` (a te kódod) és `KOZOS_TARS_KOD` (a társé) – hosszú, egymástól eltérő jelszavak. Ha az app nem a `https://hmarci99-star.github.io` címen fut, egy sima változó is: `ENGEDETT_OLDAL` = az app címe.
5. Az appban: **Beállítások → Sablonok és kapcsolatok → Közös könyv a társsal**: a Worker címe (`https://kozos-konyv.….workers.dev`) és a te kódod. A táblák az első kéréskor maguktól létrejönnek.

A kódok csak az adott telefonon tárolódnak; kijelentkezni a Közös oldal alján lehet. Ha a társ kódját le akarod tiltani, a Workerben írd át a `KOZOS_TARS_KOD`-ot. A közös adatok a te Cloudflare-fiókodban vannak; a biztonsági mentésbe nem kerülnek bele (a tétel a szerveren marad).

## Célok

A Bevétel kártyán a „+ Cél” gombbal havi, éves vagy egyedi időszakra (kezdő- és zárónappal) szóló cél állítható bevételre, közös profitra, vagy (társ beállítása esetén) a saját vagy a társ profitjára. A kártya tetején célonként sáv mutatja, hol tartotok a teljesült munkák alapján (halványan a várható rész is), a függőleges vonal pedig azt, hogy az eltelt időhöz képest hol kellene tartani; alatta: elért / cél, hátralévő összeg, és hogy ütem szerint mennyivel vagytok előrébb vagy lemaradva. A „Számolás kezdete” (új célnál alapból a mai nap) előtt teljesült munkák nem számítanak, és az ütem is ettől a naptól indul. Rákoppintva a cél átírható vagy törölhető. A célok a biztonsági mentésbe is bekerülnek.
