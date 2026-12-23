---
name: app-architektura
description: Az alkalmazás 4 fülből álló felépítése, a munkafolyamat-logika és az érintetlen háttérmodulok listája. Akkor használd, amikor a navigációt, nézeteket, adatfolyamot vagy az app.js / index.html szerkezetét módosítod.
---

# Alkalmazás-architektúra és logika

## 1. Szigorúan érintetlen háttérmotor (NE írd újra!)
A következő modulok tesztekkel (`test/*.test.js`) védettek, a felületi átalakítás során **nem szabad** eltörni a működésüket:
- **Kiállás-könyvtár és anyaglista:** `data/kiallas-konyvtar.csv`, `data/munkadij.csv`, `src/anyaglista.js`, `src/konyvtar.js`
- **Ármotor és bolti PDF-olvasó:** `src/arak.js`, `src/pdfszoveg.js`, `src/boltok.js`, `src/arforras.js`, `src/nevek.js`, `src/webshoparak.js`
- **PDF-generálás és pénzügy:** `src/sablonok.js`, `src/pdfgen.js`, `src/bevetel.js`, `src/kozos.js`, `src/pakolas.js`

## 2. Navigáció – 4 fix fő fül (+ Profil ikon felül)
Távolítsd el a régi oldalsó `#fomenu` elemet, a `huzasLapozas()` 13 nézetes lapozását, valamint a duplázott `#teendok-kartya` és a kezdőlapra beköltöztetett havi naptár (`naptarHelyre()`) blokkokat.

A lebegő alsó menüsáv elemei:
1. **Kezdőlap (`Ma`):**
   - **Felső Hero kártya (mély palakék):** A legközelebbi időpontra ütemezett munka (időpont, név, utca/város, jobb oldalon kis térkép-előnézet vagy ikon, alul mentazöld `Pakolás X%` jelvény). Kattintásra megnyitja a munka részleteit / pakolólistát.
   - **Középső sor (2 egyforma csempe):** Balra terrakotta `+ Új ajánlat` (elindítja a 3 lépéses vizuális ajánlatkészítőt), jobbra égkék `Naptár` (mutatja a napi/heti munkák számát, átvált a Naptár fülre).
   - **Alsó sor (2 fehér csempe):** Balra az e havi `profit` (nagy szám, zöld / veszteségnél piros) és alatta a `Bevétel` (`bevetelOsszesites()` az aktuális hónapra, társnál a saját rész; kattintásra a Pénz fülre visz) – a korábbi Havi cél gyűrű a Kezdőlapról kikerült (a célok a Pénz fülön maradnak), jobbra `Függő ajánlatok` darabszáma (kattintásra az Ajánlatok fül `Elküldve` szűrőjére visz).
   - **Gyors pénz sor:** két gomb, zöld `+ Bevétel` és piros `− Kiadás` (`[data-gyors-penz]`) → `gyorsPenzAblak()`: összeg az első mező (számbillentyűzet), típusváltó, egy koppintásos kategóriák (`GYORS_KATEGORIAK`, `src/gyorspenz.js`), megjegyzés, dátum (ma), társnál „Kié?”; `Mentés` / `Mentés és újabb`. A tétel a kézi tételek közé kerül (`allapot.bevetelek`, `arajanlat.bevetelek`, ugyanaz az alak, mint a Pénz fül „+ Bevétel / − Kiadás” gombjánál, egész Ft, kiadás negatív), így a bevételbe és a profitba (az e havi csempébe) is beszámít. Alatta, ha van, „December · kézi tételek +X · −Y Ft ›” (`haviKeziOsszeg()`), koppintva a Pénz fül.
   - *Szabály:* Ezen kívül nincs több blokk, nincs havi naptár, nincs mozgáslista a kezdőlapon.
2. **Ajánlatok:**
   - 3 szűrőfül: `Piszkozat` | `Elküldve` | `Elfogadva`.
   - Kártyákon csak: ügyfélnév, település, végösszeg (AAM), dátum, státusz-jelvény.
   - Az `Elfogadva` státuszú ajánlaton legyen egy kiemelt **`Munkává alakítás`** gomb.
3. **Naptár:**
   - Teljes havi/heti nézet színkódolt jelölésekkel (palakék = kivitelezés, terrakotta = felmérés).
   - Napra koppintva megjelenik az aznapi lista és a `+ Új időpont` gomb.
4. **Pénz:**
   - Áttekintés (Zsebben / Kintlévőség / Várható, havi előrejelzés, elosztás) és a `Tartozás` | `Közös` fülek. Nincs Széf: a profit = munkadíj + az anyagon maradó haszon, az anyag haszna külön is kimutatva.
- **Profil / Beállítások (jobb felső ikon):** Saját adatok, munkadíj-árlista szerkesztő, nagykeres PDF-feltöltő, Google szinkron, biztonsági mentés.

## 3. Fő állapotátmenet (Munkafolyamat-logika)
1. **Indítás – „Hogyan kezdjük?” (`ujAjanlat()` az `app.js`-ben, egyetlen belépési pont):** minden `+ Új ajánlat` (Kezdőlap Bento csempe, Ajánlatok fejléc +, `data-ajanlat-muvelet="uj"`) ezt a lapot nyitja. Fejléc: `Új ajánlat` + `×`; alatta `Anyaggal együtt | Csak munkadíj` kapcsoló (nincs B2B – minden új ajánlat lakossági / AAM; a B2B az ügyfélsávban állítható).
   - **Gyors kalkuláció (fordított logika):** azonnal a Projekt lépés (kérdés-felelet harmonika), üres ügyféllel; az ügyfélsáv csukott „Ügyfél megadása” sor. Az ügyfél a végén jön: küldés / PDF előtt, ha nincs név, a „Kinek szól az ajánlat?” ablak (`ugyfelVegenAblak()`) kéri be (név, cím, telefon).
   - **Felmérés rögzítése:** rövid űrlap (név, cím, telefon – nem kötelező –, felmérés időpontja) → az ajánlat `Felmérés` állapotban mentődik, az időpont a Naptárba kerül, és az ügyfél adatlapja nyílik.
   - **Sablonok:** `Panel alap`, `Kádcsere`, `Radiátorcsere` (+ saját sablonok) – egy koppintás, tételek betöltve, a szerkesztő nyílik.
   - **Korábbi ajánlat másolása →:** kereshető lista; mély másolat a tételekről, mai dátum, üres ügyfél, új (mentetlen) piszkozat (`ajanlatKlon()`).
   - Alul visszafogott link: kész ajánlat felvétele PDF-ből (`regiAjanlatSzerkeszto()`).
2. **Létrehozás (lépések):** `Projekt / tételek` → `Anyag és árak` → `Ajánlat`.
   - **1. lépés (`#nezet-projekt`) – harmonika (`#varazslo`, `src/varazslo.js`):** 4 kérdés (Munka jellege · Fázisok · Szerelvények · Fűtés, opcionális), egyszerre egy nyitva (`VZ.nyitott`), a megválaszolt egysoros „✓ …” összefoglaló. A válaszok a rejtett `#projekt` űrlap meglévő mezőit állítják (`varazsloTetelek()`), a varázsló saját része a `varazslo` mezőben (JSON, `auto`); válaszmódosításkor `autoAlkalmaz()` csak az auto részt cseréli, a kézi (keresőből / részletes listából) mennyiség megmarad. Extra tétel kereső fiók (`[data-ao-fiok="kereso"]`: kereső, kategória chipek, kézi tétel → `keziMunkadij` `source:'manual'`), tétellista fiók (`[data-ao-fiok="tetelek"]`, az alsó sáv `#also-tetelek` „X tétel · Y Ft ▴” kapszulája nyitja). A régi kategóriás rács csak a „Részletes tétellista (haladó)” linkkel nyílik (`bp-lista-rejtve`). Nincs alaprajz. A fejlécben a cím balra, a `×` a jobb szélen (`space-between`); az alsó sáv gombja `Tovább: Anyag →` / `Tovább: Ajánlat →`. A részletes tétellistában a páratlanul maradt csempe teljes szélességű (`racsArvaJeloles()`), a kézi munkadíj a Munkadíj csempén belül van.
   - **iPhone nézet-igazítás** (`nezetablakIgazitas`): a `--vv-fent` / `--vv-lent` eltolás csak billentyűzet bezárása vagy átméretezés után 2,5 mp-ig, illetve helyreállásig él (`figyelIg`, `ragadt`). Sima görgetésnél, például az oldal alján rugózó túlgörgetésnél, nem tolja el a fejlécet.
   - **AAM és társ-kifizetések:** `src/elszamolas.js` (`aamHatarAlap`, `aamAllas`, `tarsElszamolas`); app.js: `aamKartyaHtml`, `aamAblak`, `aoAamFrissites` (`#ao-aam`), Kezdőlap `.aam-figyelo`, `tarsKartyaHtml`, `tarsKifizetesAblak` (`[data-tars-kifizet]`, `[data-tars-kifizetes-szerk]`); kulcsok `AAM_KULCS`, `TARS_KIFIZETES_KULCS` (mentésben is).
   - **Pénz időszak:** `#penz-idoszak`: gyors (ez / előző hónap, összes) + évenkénti `optgroup` (egész év + 12 hónap, `ÉÉÉÉ-HH`); `allapot.penzIdoszak`.
   - **Társ része:** `sajatProfit(r)` (app.js) a társ kifizetése után maradó profit; ezt mutatja az Ajánlatok lista, a csoportfejek, az idővonal, a Lépni kell kártyák és az adatlap. A társ színe mindenhol lila (`.adatlap-tars`, `.pa-resz.lila`, `.pa-pont.lila`, `.pa-tars-al`, `.tars-szin`, Kezdőlap havi csempe: `.bc-bev.bc-tars`; `#a78bfa`, világosban `#7c3aed`).
   - **Küldés:** a küldés-ablak `megoszt-email` ágában a PDF szöveg nélkül megy (`navigator.share({files, title})`), az `ugyfelLevel().szoveg` a vágólapra kerül; a `megoszt` ág a szöveggel együtt küld (üzenetküldők).
   - **Ajánlat formája:** `#ao-forma` az `#ugyfel-elonezet` alatt; ugyanaz a `[data-ao-mod]` kapcsoló (Csomagáras / Részletes), mint a Beállítás fiókban, leírás: `#ao-forma-leiras`.
   - **Fő csoportok:**
     - `sajatCsoportok()` (`SAJAT_CSOPORT_KULCS`): a kártyák a `sajatCsoportokFelepit()` révén az „Általános díjak” elé kerülnek, a `sajatCsoportRegisztral()` pedig bejegyzi őket a `SAJAT_SZAKASZOK` közé (a tételek saját munkák `szakasz: kod` értékkel).
     - `rejtettSzakaszok()` (`REJTETT_SZAKASZ_KULCS`): `.csoport-rejtett` (`rejtettCsoportokAlkalmaz()`, megadott értéknél nem rejt).
     - A ceruza `szakaszAtnevezes()` ablakában van a törlés és az eltávolítás.
     - `szakaszBekotes(sz)` egy csempét köt be, így az új csoport azonnal működik.
   - **Hero kis naptár:** `heroMiniNaptar(ma, k)` → `button.bh-mini[data-kezdo-ugras="naptar"]` (5 hét a mostani hét hétfőjétől; `.kov` a következő munka napjai, `.munka`, `.esemeny`, `.ma`, `.mult`, `.ho1`). A Hero `.van-mini` osztályt kap (jobb oldali hely).
   - **Anyagcsomagok:** `SAJAT_SZAKASZOK.anyagcsomag` (`csakAnyag: true`, lista `#anyagcsomag-lista`). `anyagcsomagKod(kod)` alapján a `frissit()` kiszűri a `szamolMunkadij` bemenetéből (`egyeb`), a `tetelAr` pedig `null`. Az anyaglista (`gyujtAnyaglista`) a teljes projekttel számol, ezért az anyaguk bekerül.
   - **Kiállás duplikálása:** `.ks-duplikal` gomb a `kiallasSzerkeszto()` és a saját kiállás ablakában → `sajatKiallasSzerkeszto(null, { nev, ar, csomag })` (új `sajat-k-…` kód, `kiallasArak`, `konyvtarFelulirasok[nev]`).
   - **Projekt csempék neve:** a `#nezet-projekt .szakasz-racs` csempéinek címe `.szakasz-nev[data-alap]` span, mellette `.szakasz-atnevez` ceruza (csak nyitott csempén) → `szakaszAtnevezes()`; a saját nevek `arajanlat.szakasz-nevek` (`szakaszNevek()`, mentésben `szakaszNevek`), csak megjelenítés.
   - **2. lépés (`#nezet-anyag`) – kompakt, fiókos (`#an`, `src/anyagnezet.js`):** felül 3 kapszula (`[data-ao-fiok-nyit]`): `Bolti PDF ↑` (kék fényű keret) | `+ Anyag` | `Árrés 🔒`. Alatta állapotsor (`#an-statusz`: „✓ fájl · X/Y ár frissítve ›” vagy „✉ Elküldve a boltnak · várjuk az árajánlatot”), alatta (ha van lista) a `Cső és idomok: Rehau | TECE | Comap` kapcsoló (`csoRendszerre()`: TECE = `teceTetel()`, toldóhüvellyel; Comap = `comapTetel()`, toldóhüvely nélkül) (`#an-cso`, ugyanaz a `csoRendszer` mező), majd kategóriás, csukható lista (`anyagCsoportok()`: Lefolyó, Csövek, Idomok, Fűtés, Szerelvények – „› Szerelvények (4) — 75 403 Ft”), soronként név, „25 m · 1 180 Ft/m”, sorösszeg. Sorra koppintva kompakt szerkesztő (mennyiség, bruttó egységár egész Ft, törlés): `anyagMennyisegBeallit()` / `anyagArBeallit()` – a plusz tétel `source:'manual'` lesz, a listatétel az `anyagKezi`-be kerül (a „Törölt tételek” közül visszahozható). Üres lista: „Az anyaglista még üres.” + `← Vissza a projekthez` / `Bolti PDF feltöltése`. Csak munkadíjnál rövid, kihagyható megjegyzés. A régi kártyák (bolti/kedvezményes PDF külön, bemásolás, boltok összevetése, egységár-táblázat, duplikátum-összevonás, könyvtárba mentés) a „Részletes anyaglista és árak (haladó)” linkkel (`an-reszletes`, kulcs: `arajanlat.anyag-reszletes`).
   - **Fiókok:** `anpdf` – szaggatott feltöltő (`#an-pdf`, 1–2 PDF), előnézet (`AN.fuggo`: „✓ X tétel ára frissül”, „+ Y új tétel felismerve”), kapcsoló „Árak alkalmazása a listára” (ki: csak a hiányzó árakat tölti ki, `AN.csakHianyzo`), `Alkalmazás a listára ✓` → `pdfFeltoltes()`; az alkalmazott fájl kártyája kukával (`feltoltesTorles()` → `visszavon()`). `ananyag` – élő keresés az `ismertNevek()` között `− db +` léptetővel, gyors kézi anyag (megnevezés, mennyiség, egység, bruttó egységár → plusz tétel `source:'manual'`). `anarres` – „Csak neked látható”: `Bolti listaár | + % | + fix Ft` (`ajanlat.anyagArresMod` / `ajanlat.anyagArres` rejtett `form="adatok"` mezők), élő összesítő (`arresOsszegzes()`: beszerzés, árrés, ügyfélnek számolt anyag). A felár az `ajanlat()` `anyagKezelesSzazalek` paraméterén át a tételárakba épül (fix Ft → arányos %), az `aktAjanlat()` minden számításnál ezt használja.
   - **Alsó sáv:** bal oldalt „ANYAG: X Ft” + kicsi „Munka: Y Ft” (koppintva a munkadíj-szerkesztő), jobbra `Tovább: Ajánlat →`.
   - **3. lépés (`#nezet-ajanlat`) – PDF-központú, fiókos:** a lépésjelző alatt 3 kapszula (`[data-ao-fiok-nyit]`): `Belső 🔒` | `Beállítás ⚙️` | `Szöveg ✎`; középen csak a PDF-előnézet (`#ugyfel-elonezet`); alul tömör sáv `Össz. (AAM)` + `PDF és küldés`. Nincs hosszú görgetés és nincs lebegő figyelmeztető sáv.
   - A kapszulák alulról felúszó üveg fiókot nyitnak (`.ao-fiok[data-ao-fiok]`, `aoFiokNyit()` / `aoFiokZar()`, `aoFiokElemhez()`; háttér: `#ao-fiok-hatter`; Esc / × / háttér zárja). **Belső:** nettó profit + Ft/nap kapszula, 2×2 rács (Munkadíj, Anyagköltség, Anyag árrés, Munkanap), alatta a belső összesítő. **Beállítás:** állapot, ügyfél kártya (`Ügyféladatok szerkesztése` → `#adatok` űrlap), `Csomagáras | Tételes`, `+ Szöveges modulok` (csukva), összegek. **Szöveg:** bevezető, munka leírása, kivitelezési idő (`form="adatok"` mezők), átírás közvetlenül a PDF-en.
   - Az `Anyaggal együtt | Csak munkadíj` csak az ügyfélsávban / indításkor állítható; a PDF kinézete (szín, felépítés) a Beállításokban (`data-szakasz="pdfkinezet"`).
   - Hiányzó ügyfélnév: a `PDF és küldés` nyitja a „Kinek szól az ajánlat?” ablakot (név, cím, telefon), mentés után folytatja a küldést.
3. **Ajánlat életciklus:** `Piszkozat` → `Elküldve` → `Elfogadva` (vagy `Elutasítva`).
4. **Munkává alakítás:** Elfogadott ajánlatnál dátum/időpont megadása → automatikusan létrejön a bejegyzés a **Naptárban**, és legenerálódik a kapcsolódó **Pakolólista** (`src/pakolas.js`).
5. **Lezárás:** A munka befejezésekor egy gombnyomással rögzíthető a bevétel a **Pénz** fülön (`src/bevetel.js` / `src/kozos.js`).

## 4. Adatbiztonság és tárolás
- **Séma (`src/sema.js`):** minden mentett ajánlat `schemaVersion: 1`; induláskor `ajanlatokMigralas()` hozza fel a régi rekordokat (hiányzó mezők, `source: 'auto' | 'manual'` a tételeken, egész forint). Új mezőnél: alapérték a migrációban, `SEMA_VERZIO` emelése csak törő változásnál.
- **Tételforrás:** `source: 'auto'` = varázslóból / bolti PDF-ből jött, `'manual'` = kézzel felvett; az automatikus újraszámolás a `manual` tételeket soha nem írja felül.
- **Pénz:** minden tétel- és végösszeg egész forint (`egeszFt()` / `Math.round` tételszinten).
- **JSON mentés / visszaállítás:** Beállítások → „Biztonsági mentés és visszaállítás”. Export: `exportAdat()` (`ajanlatok-mentes-ÉÉÉÉ-HH-NN.json`, `arajanlat.utolso-mentes` = lastBackupAt). Import: `mentesEllenorzes()` előbb validál (hibánál semmi nem íródik), megerősítés után `mentesVisszaallitas()` felülír és újratölt. Drive-ról visszatöltés: összefésülés.
- **localStorage:** minden olvasás / írás `try/catch`-ben; hibánál `tarhelyHibaJelzes()` / `uzenetToast()`. Induláskor `navigator.storage.persist()`. Elavult kulcsok induláskor törlődnek (`arajanlat.nyitott-csempek`, `arajanlat.alaprajz-ful`).
- **PWA:** `manifest.webmanifest` (`display: standalone`), iOS meta tagek (`apple-mobile-web-app-capable`, `status-bar-style`, `theme-color`). iOS-en a főképernyős app tárhelye külön van a Safaritól: váltás előtt JSON mentés Safariban, visszaállítás az appban.
