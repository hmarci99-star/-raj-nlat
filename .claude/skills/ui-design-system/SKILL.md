---
name: ui-design-system
description: A Vizuális Bento (3. opció) arculati rendszer pontos színkódjai, kártyastílusai és mobil-first UX szabályai. Akkor használd, amikor új képernyőt, kártyát, gombot, navigációt vagy stílust módosítasz.
---

# UI Design System – Vizuális Bento (Világos, Színkódolt)

## 1. Színpaletta és jelentésük
Minden színnek fix funkciója van, ne keverd őket:

- **Háttér (Meleg homokszürke):** `#F4F1EA` – az alkalmazás fő háttere.
- **Aktív / Következő munka (Mély palakék):** `#26354D`
  - Szöveg rajta: `#FFFFFF` | Másodlagos szöveg: `#CBD5E1`
- **Új ajánlat / Fő CTA (Terrakotta narancs):** `#C85A28` (hover/aktív: `#B34D20`)
  - Szöveg rajta: `#FFFFFF`
- **Naptár / Időpontok (Lágy égkék):** `#E1EFFA`
  - Szöveg és ikon rajta: `#1B3A5C`
- **Standard kártyák (Tiszta fehér):** `#FFFFFF`
  - Fő szöveg: `#182230` | Másodlagos szöveg: `#64748B`
  - Finom keret: `1px solid rgba(24, 34, 48, 0.06)`
- **Kész / Pakolás státusz (Mentazöld):** `#74E3B0` (szöveg: `#064E3B`)
  - Folyamatjelző csíkhoz / jelvényekhez (`Pakolás 80%`, `Elfogadva`).
- **Lebegő alsó navigáció (Sötét pala kapszula):** `#232D3F`
  - Aktív ikon/szöveg: `#E87A48` | Inaktív: `#94A3B8`

## 2. Bento rács, kártyák és tipográfia
- **Kártya lekerekítés:** `border-radius: 22px` (nagy csempék), `14px` (gombok, belső elemek), `999px` (kapszula jelvények és alsó menüsáv).
- **Árnyék:** Puha, alig észrevehető emelés: `0 6px 20px rgba(24, 34, 48, 0.05)`.
- **Rácsköz:** `gap: 12px` a Bento csempék között, `16px` oldalsó margó a kijelző szélén.
- **Tipográfia:** Tiszta sans-serif (pl. `Inter` vagy rendszer-font), erős kontraszt a félkövér címek/számok (`700`) és a rövid alcímek (`400–500`) között.
- **Lebegő alsó sáv:** `position: fixed; bottom: 16px; left: 16px; right: 16px; height: 64px;` – alatta a görgethető tartalomnak mindig legyen elég `padding-bottom` (min. `100px`), hogy semmit ne takarjon ki.

## 3. Mobil UX és egykezes használat
- **Minimum érintési felület:** Minden gomb és csempe-vezérlő legyen legalább `44px × 44px`.
- **Vizuális árajánlatkészítő (2 oszlopos rács):** A tételek kiválasztása nagy, ikonos fehér csempékkel történjen (nem hosszú legördülő listából). Kiválasztáskor a csempe kapjon `2px solid #26354D` keretet és beépített `- db +` léptetőt.
- **Állandó alsó összesítő:** Az ajánlatkészítőben görgetés közben is maradjon alul a pontos AAM végösszeg és az `Előnézet →` gomb.
