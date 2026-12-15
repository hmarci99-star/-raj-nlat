// Ajánlat-modulok: önálló szöveges blokkok (mi a munka, mit tartalmaz, mit nem) az ügyfélajánlatba.
// Árat nem tartalmaznak; több választható, a kiválasztottak a munka sorrendjében kerülnek az ajánlatba.
// A szövegek a Beállításokban átírhatók (felülírás kód szerint), és saját modul is felvehető.

export const ALAP_MODULOK = [
  {
    kod: 'kozmu', ikon: 'haz', sorrend: 2, cim: 'Külső közművek',
    leiras: 'A telken belüli víz- és szennyvízvezeték kiépítése a közműcsatlakozási ponttól a házig.',
    tartalmazza: [
      'az ivóvízvezeték kiépítése a bekötési ponttól a házig',
      'a szennyvízvezeték kiépítése a háztól a csatlakozási pontig, megfelelő lejtéssel',
      'a vezetékek összekötése a házon belüli hálózattal',
    ],
    nemTartalmazza: [
      'az árokásás és a visszatemetés',
      'a közműszolgáltató díjait és a vízóra beszerelését',
      'a hatósági engedélyeket és az ügyintézést',
    ],
  },
  {
    kod: 'viz-alap', ikon: 'cso', sorrend: 3, cim: 'Víz alapszerelés (burkolás előtt)',
    leiras: 'A ház hideg-meleg vízhálózatának és a belső lefolyóknak a kiépítése azokig a pontokig, ahová később a szerelvények kerülnek.',
    tartalmazza: [
      'a hideg és meleg víz gerinc- és ágvezetékei a kiállásokig',
      'a kiállások lezárása próbadugóval, a csövek hőszigetelése',
      'a házon belüli szennyvíz-lefolyók a kiállásokhoz',
      'a vezetékek nyomáspróbája',
    ],
    nemTartalmazza: [
      'a szerelvényeket és a csaptelepeket (ezek a szerelvényezés modulban vannak)',
      'a bontást, a vésést és a burkolást',
    ],
  },
  {
    kod: 'radiator', ikon: 'radiator', sorrend: 4, cim: 'Fűtés alapszerelés: radiátoros rendszer',
    leiras: 'A radiátoros fűtés csővezetékeinek kiépítése a kazánháztól a radiátorok helyéig.',
    tartalmazza: [
      'a fűtési vezetékek a kazánháztól a radiátorokig',
      'a radiátorkiállások kiépítése az aljzatbetonba vezetve',
      'a radiátorok felszerelése és bekötése a festés után, külön lépésben',
    ],
    nemTartalmazza: [
      'a kazánházi gépészetet (külön modul)',
      'a vésést, a festést és a burkolást',
    ],
  },
  {
    kod: 'padlofutes', ikon: 'padlofutes', sorrend: 5, cim: 'Padlófűtés',
    leiras: 'A padlófűtés köreinek kiépítése az aljzat alá, a fűtőcsövek lefektetésével.',
    tartalmazza: [
      'a rendszerlemez (tacker) lefektetése és a fűtőcsövek rögzítése körönként',
      'a körök bekötése az osztó-gyűjtőbe',
      'a körök nyomáspróbája az aljzatbeton elkészítése előtt',
    ],
    nemTartalmazza: [
      'az aljzatbetont és a hőszigetelést',
      'a kazánházi gépészetet (külön modul)',
      'a burkolást',
    ],
  },
  {
    kod: 'kazanhaz', ikon: 'kazan', sorrend: 6, cim: 'Kazánházi gépészet',
    leiras: 'A hőtermelő (gázkazán, vegyes tüzelésű kazán vagy hőszivattyú) vízoldali bekötése a fűtési körökhöz.',
    tartalmazza: [
      'a szivattyúk, szelepek, szűrők és a tágulási tartály beépítése',
      'a biztonsági szerelvények és az elzárók',
      'a radiátoros és a padlófűtési kör bekötése, a padlófűtés keverőszelepes csoportja',
      'hőszivattyúnál a puffertartály és a hidraulikai váltó',
      'vegyes tüzelésű kazánnál a visszahűtés-védelem (a puffertartály külön tétel)',
    ],
    nemTartalmazza: [
      'a gázcsatlakozást és az égéstermék-elvezetést',
      'a hőszivattyú kültéri és beltéri egységének csőkötését',
      'a villanyszerelést',
    ],
  },
  {
    kod: 'szerelvenyezes', ikon: 'csaptelep', sorrend: 8, cim: 'Szerelvényezés (burkolás után)',
    leiras: 'A kész, burkolt helyiségekben a szerelvények felszerelése és bekötése.',
    tartalmazza: [
      'a WC, a mosdó (csapteleppel) és a mosogató felszerelése',
      'a fürdőkád vagy zuhanykabin felszerelése és bekötése',
      'a zuhany-, kád- és mosogató-csaptelepek szerelése',
      'a mosógép és a mosogatógép bekötése',
    ],
    nemTartalmazza: [
      'a burkolást és a fugázást',
      'a villanyszerelést (például elektromos zuhanykabin, bojler)',
      'azt a szerelvényt, amely nem szerepel az ajánlatban',
    ],
  },
  {
    kod: 'atadas', ikon: 'atadas', sorrend: 9, cim: 'Üzembe helyezés és átadás',
    leiras: 'A kész rendszer ellenőrzése, indítása és átadása.',
    tartalmazza: [
      'a víz- és fűtési rendszer nyomáspróbája',
      'a rendszer feltöltése és légtelenítése',
      'a fűtés beszabályozása',
      'az átadás és a rövid használati tájékoztatás',
    ],
    nemTartalmazza: [
      'a kazán vagy a hőszivattyú gyártói üzembe helyezését, ez külön, jogosult szakembert igényel',
      'a hatósági és a közműszolgáltatói átvételeket',
    ],
  },
];

// Csomagok: egy koppintással több modul (a gyakori munkatípusok). Saját csomag is menthető a kijelölésből.
export const ALAP_CSOMAGOK = [
  { kod: 'furdo', nev: 'Fürdőszoba felújítás', ikon: 'zuhany', modulok: ['viz-alap', 'szerelvenyezes', 'atadas'] },
  { kod: 'uj-haz', nev: 'Új ház teljes gépészet', ikon: 'haz', modulok: ['kozmu', 'viz-alap', 'padlofutes', 'kazanhaz', 'szerelvenyezes', 'atadas'] },
  { kod: 'radiatoros', nev: 'Radiátoros fűtés kiépítése', ikon: 'radiator', modulok: ['radiator', 'kazanhaz', 'atadas'] },
  { kod: 'padlofutes', nev: 'Padlófűtés kiépítése', ikon: 'padlofutes', modulok: ['padlofutes', 'kazanhaz', 'atadas'] },
  { kod: 'kazancsere', nev: 'Kazáncsere, hőszivattyú', ikon: 'kazan', modulok: ['kazanhaz', 'atadas'] },
];

// Az érvényes csomaglista: az alapok (az elrejtettek nélkül) és a saját csomagok; csak a létező modulokkal,
// és csak ha legalább egy modul megmaradt bennük.
export function csomagLista(beallitas = {}, modulok = modulLista(beallitas)) {
  const van = new Set(modulok.map((m) => m.kod));
  const rejtett = new Set(beallitas.rejtettCsomagok ?? []);
  return [...ALAP_CSOMAGOK.filter((c) => !rejtett.has(c.kod)).map((c) => ({ ...c, alap: true })),
    ...(beallitas.csomagok ?? []).filter((c) => c?.kod && c.nev).map((c) => ({ ikon: 'csavarkulcs', ...c, alap: false }))]
    .map((c) => ({ ...c, modulok: (c.modulok ?? []).filter((k) => van.has(k)) }))
    .filter((c) => c.modulok.length);
}

// Ugyanaz-e a kijelölés, mint a csomag (sorrendtől függetlenül).
export const csomagEgyezik = (c, kodok) => c.modulok.length === kodok.length && c.modulok.every((k) => kodok.includes(k));

// A saját modulhoz választható ikonok (a munkafolyamatra utalnak; az ügyfélajánlatban a modul címe mellett).
export const MODUL_IKONOK = [
  ['csavarkulcs', 'Szerelés (általános)'], ['kalapacs', 'Bontás, vésés'], ['haz', 'Ház, közmű'], ['cso', 'Csővezeték'],
  ['szennyviz', 'Lefolyó, szennyvíz'], ['radiator', 'Radiátor'], ['padlofutes', 'Padlófűtés'], ['kazan', 'Kazán'],
  ['hoszivattyu', 'Hőszivattyú'], ['lang', 'Gáz, láng'], ['bojler', 'Bojler'], ['csaptelep', 'Csaptelep, szerelvény'],
  ['wc', 'WC'], ['kad', 'Kád'], ['zuhany', 'Zuhany'], ['atadas', 'Átadás, ellenőrzés'],
];

const tisztaLista = (l) => (Array.isArray(l) ? l : String(l ?? '').split('\n')).map((x) => String(x).replace(/^[\s•\-–*]+/, '').trim()).filter(Boolean);

// Az érvényes modullista: az alapok a saját átírásokkal, a törölt alapok nélkül, a saját modulok a végén.
// beallitas: { felulirasok: { [kod]: {cim, leiras, tartalmazza, nemTartalmazza} }, rejtett: [kod], sajat: [modul] }
export function modulLista(beallitas = {}) {
  const fel = beallitas.felulirasok ?? {};
  const rejtett = new Set(beallitas.rejtett ?? []);
  const alap = ALAP_MODULOK.filter((m) => !rejtett.has(m.kod)).map((m) => ({ ...m, ...(fel[m.kod] ?? {}), kod: m.kod, sorrend: m.sorrend, alap: true, modositott: Boolean(fel[m.kod]) }));
  const sajat = (beallitas.sajat ?? []).filter((m) => m?.kod && m.cim).map((m, i) => ({ sorrend: 50 + i, ikon: 'csavarkulcs', ...m, alap: false }));
  return [...alap, ...sajat].map((m) => ({ ...m, tartalmazza: tisztaLista(m.tartalmazza), nemTartalmazza: tisztaLista(m.nemTartalmazza) }))
    .sort((a, b) => a.sorrend - b.sorrend);
}

// A kiválasztott kódok ("viz-alap,szerelvenyezes") modulokká, a munka sorrendjében.
export function valasztottModulok(kodok, lista) {
  const k = new Set(String(kodok ?? '').split(',').map((x) => x.trim()).filter(Boolean));
  return lista.filter((m) => k.has(m.kod));
}

// Javaslat a projektből (munkadíj-sorok kódja és megnevezése alapján): mely modulok illenek a munkához.
export function modulJavaslat(sorok = []) {
  const szoveg = sorok.map((s) => `${s.kod ?? ''} ${s.tetel ?? ''}`.toLowerCase()).join('\n');
  const ki = new Set();
  if (/alapszerel|gerinc|kiallas|kiállás|viz_|lefoly/.test(szoveg)) ki.add('viz-alap');
  if (/radiator|radiátor/.test(szoveg)) ki.add('radiator');
  if (/padlofutes|padlófűtés/.test(szoveg)) ki.add('padlofutes');
  if (/kazan|kazán|hoszivattyu|hőszivattyú|puffer|hoterm/.test(szoveg)) ki.add('kazanhaz');
  if (/kozmu|közmű|bekotovezetek|bekötővezeték|udvari|telken/.test(szoveg)) ki.add('kozmu');
  if (/wc|mosdo|mosdó|csaptelep|zuhany|kad_|kád|mosogep|mosógép|mosogato|mosogató/.test(szoveg)) ki.add('szerelvenyezes');
  if (ki.size) ki.add('atadas');
  return [...ki];
}

// A modul rövid neve a bevezető mondatába ("víz alapszerelés", "fűtés alapszerelés").
export function modulRovidNev(m) {
  const n = String(m.cim).replace(/\([^)]*\)/g, '').split(':')[0].trim();
  return /^[A-ZÁÉÍÓÖŐÚÜŰ][a-záéíóöőúüű]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n;
}
