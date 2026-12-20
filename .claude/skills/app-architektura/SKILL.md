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
   - **Alsó sor (2 fehér csempe):** Balra `Havi cél` gyűrűgrafikon (az 1 000 000 Ft-os célhoz viszonyítva, kattintásra a Pénz fülre visz), jobbra `Függő ajánlatok` darabszáma (kattintásra az Ajánlatok fül `Elküldve` szűrőjére visz).
   - *Szabály:* Nincs több blokk, nincs havi naptár, nincs mozgáslista a kezdőlapon.
2. **Ajánlatok:**
   - 3 szűrőfül: `Piszkozat` | `Elküldve` | `Elfogadva`.
   - Kártyákon csak: ügyfélnév, település, végösszeg (AAM), dátum, státusz-jelvény.
   - Az `Elfogadva` státuszú ajánlaton legyen egy kiemelt **`Munkává alakítás`** gomb.
3. **Naptár:**
   - Teljes havi/heti nézet színkódolt jelölésekkel (palakék = kivitelezés, terrakotta = felmérés).
   - Napra koppintva megjelenik az aznapi lista és a `+ Új időpont` gomb.
4. **Pénz:**
   - A meglévő modulok tiszta füleken: `Bevétel` | `Tartozás` | `Közös (60/40)` | `Széf`, alul a legutóbbi mozgások.
- **Profil / Beállítások (jobb felső ikon):** Saját adatok, munkadíj-árlista szerkesztő, nagykeres PDF-feltöltő, Google szinkron, biztonsági mentés.

## 3. Fő állapotátmenet (Munkafolyamat-logika)
1. **Létrehozás (3 lépés):** `1. Ügyfél` → `2. Tételek` (vizuális csemperács + `src/anyaglista.js`) → `3. PDF` (előnézet, mentés, küldés).
2. **Ajánlat életciklus:** `Piszkozat` → `Elküldve` → `Elfogadva` (vagy `Elutasítva`).
3. **Munkává alakítás:** Elfogadott ajánlatnál dátum/időpont megadása → automatikusan létrejön a bejegyzés a **Naptárban**, és legenerálódik a kapcsolódó **Pakolólista** (`src/pakolas.js`).
4. **Lezárás:** A munka befejezésekor egy gombnyomással rögzíthető a bevétel a **Pénz** fülön (`src/bevetel.js` / `src/kozos.js`).
