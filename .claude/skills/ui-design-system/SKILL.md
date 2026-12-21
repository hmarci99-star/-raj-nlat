---
name: ui-design-system
description: Sötét üveg és Glassmorphism (Revolut Ultra ihletésű) arculati rendszer, színkódok, blur-effektek és mobil UX szabályok. Akkor használd, amikor felületet, kártyát, gombot, navigációt vagy CSS stílust írsz/módosítasz.
---

# UI Design System – Sötét Üveg & Glassmorphism (Ultra Sötét Mód)

## 1. Színpaletta és fénylő akcentusok
- **Fő háttér:** Mély éj- és zafírkék gradiens: `linear-gradient(135deg, #070A14 0%, #0C1222 100%)` (vagy fix `#080D1A`).
- **Üvegkártyák alapja (Glassmorphism):**
  - Háttér: `rgba(20, 28, 48, 0.55)` vagy `rgba(13, 19, 35, 0.65)`.
  - Elmosódás: `backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);`.
  - Hajszálvékony fénylő szegély: `1px solid rgba(255, 255, 255, 0.08)` és finom felső élfény: `rgba(56, 189, 248, 0.15)`.
  - Belső finom árnyék: `box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37), inset 0 1px 1px rgba(255, 255, 255, 0.05);`.
- **Szövegek:**
  - Elsődleges (tűéles fehér): `#FFFFFF`
  - Másodlagos (jeges ezüst-kék): `#94A3B8` (vagy `#A5B4FC` / `#38BDF8` a mikro-címeknek).
- **Akcentusok & Állapotok:**
  - **Fő CTA / Új ajánlat:** Luminous elektromoskék / jégkék gradiens: `linear-gradient(135deg, #1D4ED8 0%, #0284C7 100%)` (glowing border: `rgba(56, 189, 248, 0.4)`).
  - **Pakolás / Kész státusz (Neon menta):** `#10B981` / `#34D399` (szöveg: `#052E16`, háttér: `rgba(16, 185, 129, 0.15)`).
  - **Heti munkák / Naptár (Finom jégkék):** `rgba(56, 189, 248, 0.1)` (szegély/ikon: `#38BDF8`).
  - **Lebegő alsó navigáció:** Sötét átlátszó üveg kapszula: `rgba(11, 17, 33, 0.85)` blur-effekttel, aktív ikon elektromoskék neon ponttal (`#38BDF8`).

## 2. Kártyák, Bento rács és vizuális elemek
- **Lekerekítések:** Kártyák: `24px` | Belső gombok/léptetők: `14px` | Alsó navigáció: `999px`.
- **KÖVETKEZŐ MUNKA kártya:**
  - Kapjon egy nagyon finom bal oldali jégkék fénylő csíkot (`border-left: 3px solid #38BDF8`).
  - Jobb oldalon jelenjen meg egy stilizált, áttetsző sötét térkép-kontúr vagy minimál útvonal-grafika.
- **Tételválasztó (Vizuális csemperács):**
  - 2 oszlopos elrendezés, áttetsző üveg csempékkel.
  - Kiválasztott csempe: `border: 1.5px solid #38BDF8`, lágy kék belső ragyogás, beépített `- 2 +` léptető.
  - Alul fix, lebegő üvegsáv: `Összesen (AAM): X Ft` bal oldalon, jobb oldalon neonkék `Előnézet →` gomb.

## 3. CSS Változók beépítése (index.html)
```css
:root {
  --bg-main: #070A14;
  --bg-gradient: linear-gradient(135deg, #070A14 0%, #0C1222 100%);
  --glass-card: rgba(16, 23, 42, 0.65);
  --glass-border: rgba(255, 255, 255, 0.08);
  --glass-glow: rgba(56, 189, 248, 0.12);
  --text-primary: #ffffff;
  --text-muted: #94a3b8;
  --accent-blue: #2563eb;
  --accent-cyan: #38bdf8;
  --accent-mint: #10b981;
  --accent-mint-soft: rgba(16, 185, 129, 0.15);
  --accent-blue-gradient: linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%);
  --radius-lg: 24px;
  --radius-md: 14px;
}
```

## 4. Rétegek (z-index skála) és biztonságos sávok
Számszerű `z-index` helyett mindig a `:root` változói (index.html):
```css
--z-base: 1;            /* kártyán belüli kiemelés */
--z-sticky: 100;        /* fejléc, alsó menü / összegsáv (calc(var(--z-sticky) + n)) */
--z-sheet-backdrop: 190;/* fiókok sötét háttere (#ao-fiok-hatter) */
--z-sheet: 200;         /* alulról felúszó fiókok (.ao-fiok) */
--z-modal: 300;         /* párbeszédablakok (dialog.parbeszed; csatolmány-néző +10) */
--z-toast: 400;         /* rövid értesítés (#toast, uzenetToast()) */
```
- Fix alsó / felső sávok, fiókok és ablakok tömör (vagy erős blur-ös) háttérrel, és `env(safe-area-inset-*)` paddinggel (a `viewport-fit=cover` miatt).
- Hibaüzenet: `uzenetToast(szoveg, 'hiba')` – rövid, magyar, nem blokkol.
