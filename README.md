# ModScan Helper – technikai leírás

Önálló, offline HTML alkalmazás a WinTECH **ModScan32** Modbus master programhoz. Feladatai:

- ModScan tesztszkriptek generálása egy regisztertérképből;
- ismeretlen eszközök felderítése a buszon (ModScan szkripttel vagy közvetlenül a böngészőből, Web Serial API-val);
- a ModScan kimeneteinek (szkript hibalog, Text Capture) beolvasása, dekódolása és grafikonon való megjelenítése;
- A4-es PDF jegyzőkönyv készítése.

A felhasználói útmutató a [`usage.md`](usage.md) (magyar) és a [`usage.en.md`](usage.en.md) (angol) fájlban van. Ugyanez a program **Használat / Súgó** lapján is olvasható. Ez a dokumentum webfejlesztőknek szól, akik a kódot karbantartják vagy bővítik.

---

## Gyors áttekintés

| | |
|---|---|
| Futtatás | Az `index.html` megnyitása böngészőben (`file://` is működik). Nincs build, szerver vagy telepítés. |
| Függőségek | Nincsenek: vanilla JavaScript (ES2020), saját CSS és saját SVG grafikon. Hálózati kérést nem indít. |
| Böngésző | Bármely modern asztali böngésző. Az élő busz-mód (Web Serial) csak Chromium alapú böngészőben működik (Chrome, Edge). |
| Méret | Egyetlen fájl, kb. 2900 sor (CSS, HTML, JS). |
| Nyelv | A felület és a riport kétnyelvű (HU/EN), futás közben váltható. |
| Adattárolás | `localStorage` (automatikus mentés), valamint projektfájl (JSON) le- és feltöltése. |

```
index.html           – a teljes alkalmazás (<style>, HTML lapok, beágyazott súgó, <script>)
README.md            – ez a technikai leírás
usage.md             – felhasználói útmutató (magyar); a Súgó lap forrása
usage.en.md          – felhasználói útmutató (angol); a Súgó lap forrása
tools/sync-help.js   – a usage*.md fájlokat bemásolja az index.html-be
```

Az alkalmazás tudatosan egyetlen fájl: a terepi laptopokra e-mailben vagy pendrive-on is eljuttatható, és internet nélkül fut.

---

## A fájl felépítése

Az `index.html` három fő részből áll:

1. **`<style>`** – design tokenek (CSS custom property-k), világos és sötét téma, a táblázatok és űrlapok stílusa, grafikon-stílusok, riport (`.page`, `.report`) és `@media print` szabályok.
2. **HTML** – fejléc (projekt mentés/megnyitás, nyelvváltó), fülsor (`nav#tabs`) és hét `div.tab-panel`:
   `#tab-project`, `#tab-disc`, `#tab-map`, `#tab-eval`, `#tab-report`, `#tab-help`. A szkriptgenerálás kártyái (tesztszkript, Text Capture terv, adatgyűjtő szkript) a `#tab-map` alján vannak.
   A fő script előtt két `<script type="text/markdown">` blokk (`#help-hu`, `#help-en`) tartalmazza a beágyazott súgót.
3. **`<script>`** – egyetlen, nem modul jellegű script. Szakaszait `/* ===== … ===== */` kommentek választják el:

| Szakasz | Tartalom |
|---|---|
| i18n | `I18N` szótár (`hu`, `en`), `t(key, ...args)` |
| State | `defaultState()`, `loadState()`, `mergeState()`, `save()` |
| Modbus helpers | adattípusok, címzés, skálázás, ellenőrző kódok, szkriptsorok generálása |
| Validation | `validatePoints()` – a regisztertérkép hibái és figyelmeztetései |
| Register map UI | táblázat renderelése, eseménykezelés, CSV import/export, demóadatok |
| Scan blocks | `scanBlocks()` – pontok összevonása lekérdezési blokkokká |
| Generate tab | `renderGen()`: tesztszkript, Text Capture terv, adatgyűjtő szkript a 3. (Adatgyűjtő script generátor) lap alján; az `updateMapMsgs()` minden szerkesztés után frissíti |
| Script log parsing | ModScan hibalog beolvasása, párosítás, kiértékelés |
| Capture parsing | Text Capture és tagolt táblázat beolvasása, dekódolás, csatornák |
| Formatting / Charts | szám- és időformázás, saját SVG vonaldiagram |
| Discovery | RTU keretezés, Web Serial kliens, szkriptes és élő felderítés, típusbecslés |
| Device templates | `DEVICE_TEMPLATES` (beépített eszközsablonok), saját sablonok, alkalmazás a regisztertérképre |
| Help | Markdown-megjelenítő, Súgó lap, „? Súgó” hivatkozások |
| Report | nyomtatható A4 oldalak összeállítása |
| Misc UI | fájlbeolvasás, letöltés, fülváltás, `init()` |

---

## Állapotkezelés

Az alkalmazás teljes állapota egyetlen `state` objektum. Ezt menti a `localStorage`, és ez kerül a projektfájlba is.

```js
state = {
  version: 1, lang: 'hu' | 'en',
  project:  { name, number, author, site, datetime, autoDate, notes },
  settings: { addrMode: 'modscan'|'modicon'|'pdu0', wordOrder: 'ABCD'|'CDAB', maxGap, evalMode: 'all'|'last'|'avg', errorsOnly },
  points:   [ { id, name, node, fc, address, dtype, count, wo, scale, offset, unit, expected, tol, tolType, control, desc } ],
  log:      { fileName, text, overrides: { [pointId]: { status, comment } } },
  capture:  { fileName, text, display, mapping, block, node, selected: { [channelKey]: bool }, demo, converted, convSamples },
  report:   { incDisc, incMap, incScript, incCapture, incCharts },
  discovery: {
    mode: 'script'|'live', nodeFrom, nodeTo, fcs[], probeAddr, timeout, delay, msTimeout, scriptSetting,
    bauds[], formats[], stopFirst, ident,
    devices: [ { node, setting, fc: { 1..4: 'ok'|'eXX'|'none'|'resp'|'?' }, ms, ident, source } ],
    busLog, lastRun,
    target: { node, setting, fcs[], from, to, block, refine: 'adjacent'|'all'|'none' },
    ranges: [ { fc, start, len, level, status: 'pending'|'valid'|'invalid'|'split', code } ],
    rangeNode, rangeSetting,
    samples: { 'fc:addr': [raw16, ...] }, sampleCount, sampleInterval, sampleFile, guessSel
  }
}
```

- **Mentés:** a `save()` 300 ms késleltetéssel írja a `localStorage['modscanHelper.v1']` kulcsot. Ha a kvóta betelik (nagy mérésfájl), újrapróbálja a nyers `log.text` és `capture.text` nélkül.
- **Betöltés és kompatibilitás:** a `mergeState()` az alapértelmezett állapotra rétegezi a mentett adatot. Így egy régi projektfájl az új mezőket az alapértékkel kapja meg. Új mezőt elég a `defaultState()` vagy a `defaultDiscovery()` függvényben felvenni. Tömb típusú mezőnél a `mergeState()` ellenőrzi a típust.
- **Pontok:** a `newPoint()` adja az alapértékeket. A mezők *szövegként* tárolódnak, ahogy a felhasználó beírta, például tizedesvesszővel. A számértéket felhasználáskor a `pi()` (egész) és a `pf()` (lebegőpontos, `0x` hex és `,` tizedesjel is) számolja.
- **Származtatott adatok:** a `derived.log`, `derived.capture` és `derived.guesses` nem kerül mentésre, rendereléskor újraszámolódnak.

### Renderelés és eseménykezelés

Nincs keretrendszer. Minden laphoz tartozik egy `render*()` függvény, amely `innerHTML`-lel újraépíti a saját részét. A `showTab()` → `refreshActive()` mindig csak az aktív lapot rendereli.

Az űrlapelemek **`data-*` attribútumokkal** kötődnek az állapothoz:

| Attribútum | Állapot | Megjegyzés |
|---|---|---|
| `data-proj="name"` | `state.project.name` | szöveg, checkbox |
| `data-set="addrMode"` | `state.settings.*` | több elem is köthető ugyanahhoz a kulcshoz (pl. `errorsOnly` három helyen szerepel) |
| `data-rep`, `data-cap` | `state.report.*`, `state.capture.*` | |
| `data-dsc`, `data-tgt` | `state.discovery.*`, `state.discovery.target.*` | |
| `.chk[data-arr]` | `discovery.fcs / bauds / formats / target.fcs` | jelölőnégyzet-csoport. A `formats` szöveg marad (az `'8E1'` számként 80 lenne). |
| `data-f` | a regisztertérkép-sor mezője | delegált `input` és `change` kezelés a `#map-body`-n |
| `data-ov` | `state.log.overrides` | kézi eredmény és megjegyzés |
| `data-run` / `data-stop` | – | élő futás közben a `setRunning()` tiltja vagy engedi a gombokat |
| `data-i18n`, `data-steps` | – | szöveg, illetve lépéslista (`<li>`) a szótárból |

Szövegbevitelnél (`input`) a táblázat nem renderelődik újra, hogy a fókusz megmaradjon. Csak a számolt cellák (ModScan cím) és a hibaüzenetek frissülnek. Teljes újrarajzolás csak `select` váltáskor történik.

---

## i18n

- Szöveges kulcsok: `I18N.hu[key]` és `I18N.en[key]`, behelyettesítéssel: `t('cap_mapped', a, b, c)` → `{0} {1} {2}`.
- Tömb értékek (pl. `steps`, `run_steps`, `log_steps`) lépéslisták. Ezek HTML-t is tartalmazhatnak (`<b>`), és `data-steps` elemekbe kerülnek.
- Ha egy kulcs hiányzik a magyar szótárból, a `t()` az angolra esik vissza, ha onnan is hiányzik, magát a kulcsot adja.
- Új nyelvhez fel kell venni egy szótárat (`I18N.de = {…}`), egy gombot a `.lang-switch`-be, és ki kell bővíteni a `locale()` függvényt (szám- és dátumformátum).
- A ModScan szkriptbe kerülő nevek ASCII-re alakulnak (`asciiName()`): az ékezetek lekerülnek, a `°` helyett `deg` áll, a `,` és a `\` szóközre cserélődik. A régi ModScan ANSI kódolású, és a vessző mezőelválasztó.

---

## Modbus logika

### Címzés

- A ModScan szkript és a Text Capture **1-alapú címet** használ. Valódi mintán ellenőrizve: a szkriptben a `100`-as címből a protokollban `99` lesz (`Output Buffer = 22,3,0,99,0,1,…`).
- A felhasználó háromféle formátumban adhat meg címet (`settings.addrMode`). A `modscanAddr(p)` mindig a ModScan címét adja:
  - `modscan`: a megadott szám változatlanul;
  - `modicon`: `40101` → `101`, `400101` → `101` (a prefixből a funkciókódot is javasolja);
  - `pdu0`: a megadott szám + 1.
- A `modiconLabel(fcRead, addr)` a megjelenítéshez készít 5 vagy 6 jegyű címet (`4xxxx`, `3xxxx`, `1xxxx`, `0xxxx`). A `modiconKey('40101')` ennek a fordítottja: `'3:101'` (funkciókód:cím). Ez a minták és a mérések belső kulcsa.

### Adattípusok és dekódolás

| `dtype` | regiszter | megjegyzés |
|---|---|---|
| `bool` | – | csak FC 01/02/05/15 esetén, a `count` a bitek száma |
| `int16`, `uint16` | 1 | |
| `int32`, `uint32`, `float32` | 2 | szósorrend: `ABCD` (felső szó elöl) vagy `CDAB` |
| `float64` | 4 | `CDAB` = a szavak fordított sorrendben |
| `str` | `count` | ASCII szöveg, regiszterenként 2 karakter (felső bájt elöl), az első `\0`-ig. Egy csatorna, grafikonra nem kerül, a szkriptben mindig `D`. |

A `decode(dtype, words, wo)` és az `encode()` `DataView`-val dolgozik. A mérnöki érték: `raw * scale + offset`, az elvárt érték mérnöki egységben adható meg (`engToRaw()` alakítja vissza). A tűrés abszolút vagy %. A `withinTol()` float esetén kis relatív epsilonnal számol.

### Tesztszkript-generálás

Formátum (ModScan súgó): `TEST NAME, NODE, FUNCTION, ADDRESS, LENGTH, DATA, CONTROL CODE`. A `//` sor komment, a szkript `end` sorral zárul, a sorvége CRLF.

- Több adatérték esetén az első sor a `\` vezérlőkóddal folytatódik, a folytatósorokba legfeljebb 5 adatmező kerül (`scriptLines()`).
- A `effectiveControl(p)` az „Auto” ellenőrző kódot határozza meg:
  - írási kódnál `T`;
  - ha nincs elvárt érték, `D`;
  - FC3/4, 16 bites típus, egész százalékos tűrés és 0 offset esetén `%n`;
  - minden más tűrésnél `D` (a kiértékelést ilyenkor ez az alkalmazás végzi az adatokból);
  - `float64` és `CDAB` szósorrendű 32 bites típus esetén is `D`.
- A float adatmezőbe mindig kerül tizedespont (`fmtFloat`), mert a ModScan erről ismeri fel a lebegőpontos értéket.
- Bit funkciókódnál a 0/1 lista egyetlen 32 bites hex mezővé alakul (LSB = első coil).

### Lekérdezési blokkok

A `scanBlocks()` Node és olvasó FC szerint csoportosít (az írási kódok olvasási párjukhoz kerülnek: 5/15 → 1, 6/16 → 3). Az egymáshoz közeli címeket blokkokba vonja össze, legfeljebb `settings.maxGap` kihagyással és 125 regiszter / 2000 bit hosszal. Ezt használja a Text Capture terv, az adatgyűjtő szkript és a „blokk szerinti” oszlop-hozzárendelés.

### Adatgyűjtő szkript (`loggingScript()`)

A ModScan csak a hibás lépéseket naplózza. Ezért az adatgyűjtő szkript minden blokkot **`R` (nem várunk választ)** kóddal kérdez le: ha az eszköz válaszol, a lépés „hibás”, és a ModScan a teljes választ időbélyeggel beírja a logba. A lépésnév formátuma `LOG N022 FC03 00128 L2`.

---

## ModScan kimenetek beolvasása

### Szkript hibalog (Run Script → Loop → *Log Errors to File*)

Valódi formátum, lépésenként egy blokk:

```
10:15:00
MAP FC03 00101 L1
     TEST -- FAILED!
     (UNEXPECTED RESPONSE)
Script Entry: Node = 22   Function = 3  Address = 101   Quantity = 1
Control Code = D
Command Data =
Expected Data = Ignore Actual Data (Confirm Quantity Only)
Output Buffer = 22,3,0,100,0,1,198,242
Expected Rcv Buffer = 22,3,2,0,0          (RTU-n CRC-vel együtt)
  Actual Rcv Buffer = 22,131,2            (üres = nincs válasz)
```

- `parseErrorBlocks(text)` → `{ time, name, result, reason, node, fc, addr, qty, ctrl, out[], exp[], act[] }`.
- `blockResult(b)` a kapott pufferből állapítja meg, mi történt:
  - üres puffer: `timeout`;
  - beállított 0x80 bit a funkciókódban: `exception` (kód = 3. bájt);
  - FC1–4: `data` (szavak vagy bitek).
- `matchBlocks()`: egy blokk elsősorban **név szerint**, másodsorban `Node/Function/Address/Quantity` alapján párosul a szkript egy lépéséhez. A logban nem szereplő lépés **sikeres**. A visszaadott objektum: `{ structured, blocks, matched, unmatched, rounds, res, status, blockList }`.
- Ha nincs blokkszerkezet, a `matchLog()` heurisztikus módon dolgozik: soronként név vagy `Entry #n` alapján párosít, és PASS/FAIL kulcsszavakat keres. Ha a `settings.errorsOnly` be van kapcsolva, a logban szereplő lépés hibás, a hiányzó sikeres.
- `detailText(p, d)` a kapott adatot a pont típusával, skálájával és egységével írja ki.
- `logSteps(blocks)` lépésenként összesít: darabszám, utolsó idő, ok, válasz. Ez a regisztertérkép nélküli nézet alapja.

### Text Capture (Setup → Text Capture)

A súgó szerint soronként egy lekérdezés („one scan per line”), a kijelzés formátumában (Decimal / Hex / Binary / Float / Double). Hibánál a hibaüzenet kerül a sorba:

```
10:01:40 October 22, 2026 40129:    254
10:02:26 October 22, 2026 40129: ** Device NOT CONNECTED! **
```

- `captureGroups(line)`: egy `NNNNN:` cím után minden értéktoken a következő regiszterhez tartozik. Float kijelzésnél 2, Double-nél 4 regiszter jut egy értékre (`dispStep()`). A `40001: <00215>` alak is működik.
- `parseStamp()`: numerikus dátumokat (`2026.10.22`, `10/22/2026`) és hónapneveket (angol és magyar) is felismer, AM/PM-mel együtt.
- Az azonos időbélyegű sorok egy mintavételbe olvadnak. A Hex kijelzést fájlszinten ismeri fel (minden token 4 hex karakter). A `CAP_ERR_RE` számolja a hibasorokat.
- Ha a fájlban nincs `cím:` minta, tagolt táblázatként olvassa (TAB, `;`, `,` vagy szóköz). Ilyenkor felismeri a fejlécet és az időoszlopokat, az oszlopok pedig cím, blokk vagy név szerint rendelődnek a pontokhoz.
- `errorLogToCapture(text, endMs)` az adatgyűjtő szkript hibalogját Text Capture sorokká alakítja. A dátum a fájl `lastModified` értékéből jön, az éjfélátlépéseket visszaszámolja. A `captureFromFiles()` több fájlt fűz össze, és ezt az átalakítást automatikusan elvégzi.

### Kiértékelés és grafikon

- A `channels()` a pontokat csatornákra bontja (egy pont `count` darab csatorna). Az `evalCapture()` a csatornákhoz rendeli az értékeket a hozzárendelés módja szerint (`addr`, `block`, `name`), dekódol és skáláz, majd statisztikát (min/max/átlag/utolsó) és tűrésvizsgálatot végez (`settings.evalMode`: minden minta / utolsó / átlag).
- A `lineChart()` saját SVG-t rajzol, külső könyvtár nélkül:
  - mértékegységenként külön diagram, legfeljebb 8 sorozattal, mert két y-skálát nem használunk egy ábrán;
  - a színek a `--s1…--s8` tokenekből jönnek, és az entitáshoz kötődnek (szűréskor nem változnak);
  - 4 sorozatig a vonalak végén címke is van;
  - a tooltip és a szálkereszt egérmozgásra jelenik meg;
  - a vonal megszakad, ha két minta között a medián mintaköz háromszorosánál nagyobb idő telt el (a mérés szünetelt).
- A riport ugyanezt a függvényt hívja statikus módban, 700 px szélességgel.

---

## Felderítés (discovery)

### Szkriptes mód

| Funkció | Szkript | Kiértékelés |
|---|---|---|
| Eszközkeresés | `busScript()`: `SCAN N012 FC03,12,3,<probe>,1,0,R` | `applyBusLog()`: a logban szereplő lépés = válaszolt. A kapott pufferből `ok` vagy `eXX` lesz, a timeout nem számít eszköznek. |
| Feltérképezés | `rangeScript()`: `MAP FC03 00101 L10,…,D` (csak a függő blokkok) | `applyRangeLog()`: a logban szereplő lépés = érvénytelen, a hibakód is mentésre kerül. A hiányzó lépés érvényes. |
| Finomítás | `refineRanges()`: a hibás blokkot 10-es, majd 1-es blokkokra bontja | `refine`: `adjacent` (csak érvényes blokk mellett; ha egy FC-n nincs érvényes blokk, a 0. szinten mindet), `all`, `none` |

### Élő mód (Web Serial, RTU)

- `RtuClient`: `port.open({ baudRate, dataBits: 8, parity, stopBits })`, egy olvasó ciklus (`_pump`) gyűjti a bájtokat.
- A `transact()` a kérés előtt kivár egy 3,5 karakteridős szünetet (+ a beállított késleltetést), majd addig olvas, amíg az `expectLen(fc)` szerint teljes a válaszkeret, vagy le nem jár a timeout.
- `crc16()` (Modbus, 0xA001), `interpret()`: a CRC, a címzett és a funkciókód ellenőrzése után `ok` / `exception` / `noise` / `timeout`.
- `liveBusScan()`:
  - végigpróbálja a baud × formátum kombinációkat, és Node-onként lekérdezi a kiválasztott FC-ket;
  - a talált eszközöknél a többi FC-t is megnézi;
  - ha be van kapcsolva, azonosítást is kér (FC43/14 regular, ha az nem megy, basic, a `moreFollows` láncot követve; valamint FC17).
- `liveRangeScan()` ugyanazt a blokk- és finomítási logikát futtatja automatikusan. Időtúllépés vagy zaj esetén egyszer újrapróbál.
- `liveSample()` a beállított számú mintát veszi az érvényes tartományokból.
- A Web Serial biztonságos kontextust igényel. A `file://` a Chromiumban annak számít, ezt valódi eszközön még ellenőrizni kell. A port kiválasztása mindig felhasználói gesztushoz kötött.

### Típusbecslés (`guessTypes()`)

Heurisztika a nyers 16 bites minták alapján:

1. **Regiszterpár float32-ként:** minden mintának értelmesnek kell lennie (0,001 ≤ |v| < 1e7). Pontszámot ad, ha „kerek” (legfeljebb 2 tizedes), illetve ha simán változik. Kizárja a változó értékű párt, amelynek alsó szava mindig 0 (ez rossz párosítás jele). Ha a következő címtől induló pár jobb, az elsőt egyedi regiszternek veszi. Egyenlőségnél az alapértelmezett szósorrend dönt.
2. **uint32 számláló:** monoton nő, a felső szó lényegében állandó.
3. **Egyedi regiszter:** 0/1 állapot, előjeles (negatív érték), állandó, lassan változó 100–1500 közötti érték (feltehetően ×0,1 skálázás), egyéb egész.

Mindegyik javaslathoz bizonyosság (magas / közepes / alacsony) és indoklás tartozik. A kijelölt javaslatokat az `addGuessesToMap()` a regisztertérképre teszi.

**Biztonság:** a felderítés csak olvasó funkciókódokat küld (01–04, 17, 43). Broadcast (Node 0) soha nem megy ki.

---

## Eszközsablonok

A 3. Adatgyűjtő script generátor lap tetején a **Gyári eszközsablonok** kártya egy gyártói eszköz legfontosabb regisztereit tölti be egy kattintással. A beépített sablonok a `DEVICE_TEMPLATES` tömbben vannak (az `index.html` „Device templates” szakasza):

```js
{
  id: 'huawei-sun2000ma', vendor: 'Huawei', model: 'SUN2000MA inverter (SmartLogger)',
  source: 'SUN2000MA Modbus Interface Definitions (V3.0), Issue 06 (2025-06-12) – 3.1 …',
  addrBase: 0,            // a dokumentum címei: 0 = protokoll (PDU) cím, 1 = ModScan (1-alapú) cím
  wordOrder: 'ABCD', defaultNode: 1,
  note:   { hu: '…', en: '…' },
  groups: [ { id: 'main', hu: 'Fő mérések …', en: 'Main measurements …' }, … ],
  points: [
    { g: 'main', no: 146, name: 'Active power', addr: 32080, type: 'int32', gain: 1000, unit: 'kW',
      hu: 'Hatásos teljesítmény', en: 'Active power' },
    { g: 'ident', no: 1, name: 'Model', addr: 30000, type: 'str', n: 15, hu: '…', en: '…', chart: false },
    …
  ]
}
```

- Egy pont mezői:
  - `fc` (alapértelmezés: 3);
  - `addr`;
  - `type` (a `DTYPES` egyike);
  - `n` (értékek száma, `str` esetén regiszterek száma);
  - `gain` (a gyártói „gain”, skála = 1/gain) **vagy** `scale`, valamint `offset`;
  - `unit`, `wo`;
  - `hu`/`en` (rövid leírás, a pont *Leírás* mezőjébe kerül a `No.` számmal);
  - `chart: false` (alapból ne kerüljön grafikonra).
- Az `applyTemplate()` a címet a felhasználó címzési módjára alakítja (`addrForMode`), és a 32 bites típusokra beírja a sablon szósorrendjét. A pontnév a `tplName()` szerint `settings.tplPrefix + name + settings.tplSuffix`, így több azonos eszköz (pl. két SmartLogger) is megkülönböztethető. Hozzáadás módban csak az azonos Node/FC/cím **és** azonos nevű pont marad ki.
- A grafikon-beállítás a ponton tárolódik (`p.chart`). A `capture.selected` csak a felhasználó kézi ki- és bekapcsolását rögzíti.
- **Saját sablonok:** `localStorage['modscanHelper.templates']` (projekttől független), ModScan címekkel (`addrBase: 1`). A `templateFromMap()` a jelenlegi térképből készít ilyet. Importálni és exportálni ugyanebben a JSON formátumban lehet, így egy exportált saját sablon szó szerint bemásolható a `DEVICE_TEMPLATES` tömbbe is.
- **Új beépített eszköz felvétele:**
  1. A gyártói regisztertáblából vedd fel a legfontosabb pontokat a fenti formátumban, a dokumentum sorszámával (`no`) és forrásával.
  2. Ellenőrizd az `addrBase`-t: a Huawei táblázat protokollcímeket ad (30000 → ModScan 30001).
  3. Teszteld: a sablon betöltése után a 3. (Adatgyűjtő script generátor) lap alján lévő szkript és a ModScan cím oszlop mutatja a végleges címeket.
- A Huawei SUN2000MA sablon csak a dokumentumban szereplő adatokat tartalmazza (No.1–10, 118–120, 123–126, 135–155, 157, 161). A SmartLogger saját regiszterei (pl. erőművi összesítők) egy külön Huawei dokumentumban vannak.

---

## Súgó lap

A felhasználói útmutató egyetlen forrása a `usage.md` és a `usage.en.md`. A program `file://`-ról is működik, ott viszont a `fetch()` nem tud helyi fájlt olvasni. Ezért a Markdown szöveg **beágyazva** van az `index.html`-ben:

```html
<script type="text/markdown" id="help-hu"> …usage.md… </script>
<script type="text/markdown" id="help-en"> …usage.en.md… </script>
```

- **Szinkronizálás:** a `usage*.md` szerkesztése után futtasd a `node tools/sync-help.js` parancsot. A `--check` kapcsolóval csak ellenőriz, és 1-es kóddal lép ki, ha az `index.html` elavult (CI-hoz vagy commit előtti ellenőrzéshez). A Markdown fájl nem tartalmazhat `</script` szöveget, és a két blokknak a fő `<script>` előtt kell maradnia.
- **Megjelenítés:** a `mdBlocks()` és az `mdInline()` egy kis saját Markdown-megjelenítő. Ezeket kezeli:
  - címsorok, bekezdések, beágyazott listák (a számozott lista kezdőszámával együtt), táblázatok, idézetblokkok, vízszintes vonal;
  - `**félkövér**`, `*dőlt*`, `` `kód` ``, linkek.
  A címsorok GitHub-szerű azonosítót kapnak (`helpSlug()` → `id="help-<slug>"`), így az útmutató saját `#…` linkjei az alkalmazásban is működnek.
- **Témahivatkozások:** az útmutatóban egy címsor elé tett `<!-- help:kulcs -->` komment (GitHubon nem látszik) `#help-key-kulcs` horgonnyá válik. A lapokon a `<button class="help-link" data-help="kulcs">` gomb az `openHelp(kulcs)` függvénnyel erre a horgonyra ugrik. A kulcsok nyelvfüggetlenek, ezért ugyanazt a kulcsot mindkét Markdown fájlban fel kell venni.
  Jelenlegi kulcsok: `start`, `project-data`, `project-settings`, `disc`, `disc-mode`, `disc-run`, `disc-bus`, `disc-ident`, `disc-map`, `disc-guess`, `map`, `map-templates`, `map-columns`, `map-controls`, `gen-script`, `gen-capture`, `gen-logging`, `eval-log`, `eval-capture`, `report`, `workflows`, `faq`.
- **Navigáció:** az `openHelp()` megjegyzi, melyik lapról jött a felhasználó (`helpReturn`), a súgó tetején ide visz vissza a **← Vissza** gomb. Az oldalsó tartalomjegyzék a h2 és h3 címekből épül, keskeny kijelzőn rejtve marad. A súgó a nyelv váltásakor újrarenderelődik, és nyomtatásban nem jelenik meg.
- **Új témahivatkozás:**
  1. Tedd a `<!-- help:uj-kulcs -->` sort a címsor elé a `usage.md` és a `usage.en.md` fájlban is.
  2. Tegyél egy gombot a kártya címébe: `<h2 class="with-help"><span data-i18n="…"></span><button type="button" class="help-link no-print" data-help="uj-kulcs"></button></h2>`. A címet a `<span>`-ra kell tenni, különben az i18n felülírná a gombot.
  3. Futtasd a `node tools/sync-help.js` parancsot.

---

## Riport és nyomtatás

- A `renderReport()` `.page.report` blokkokat épít:
  - címlap a projektadatokkal, összefoglaló KPI-kkal és aláírásmezőkkel;
  - felderítés, regisztertérkép, szkripteredmények, mérési statisztika;
  - grafikonok.
- A `@media print` mindent elrejt a `#tab-report` kivételével, és világos színeket kényszerít. A `.report` saját, mindig világos tokenkészlettel dolgozik.
- `@page { size: A4 }`, a lábléc (projekt, oldalszám) a futás közben írt `<style id="page-style">` `@page` margódobozaiban van (Chrome 131+).
- A PDF a böngésző „Mentés PDF-ként” funkciójával készül. Ez vektoros és kereshető, és nem kell hozzá könyvtár.

---

## Fejlesztés és tesztelés

Nincs build lépés: a fájlt szerkeszd, majd frissítsd a böngészőt. Az útmutató módosítása után futtasd a `node tools/sync-help.js` parancsot (lásd [Súgó lap](#súgó-lap)). Gyors szintaxis-ellenőrzés Node-dal:

```bash
node -e "const s=require('fs').readFileSync('index.html','utf8');new Function(s.match(/<script>([\s\S]*)<\/script>/)[1]);console.log('ok')"
```

A repóban jelenleg nincs automatikus teszt. A fejlesztés során Playwright (headless Chromium) szkriptekkel ellenőriztük:

- a felület végigkattintását, a letöltéseket (`page.waitForEvent('download')`) és a fájlfeltöltést (`page.setInputFiles`);
- a belső függvényeket közvetlenül (`page.evaluate(() => decode('float32', [0x4234, 0], 'ABCD'))`), mivel a script globális függvényeket deklarál;
- az élő módot egy `navigator.serial` mockkal (`page.addInitScript`). A mock egy ál-portot ad, amelynek `writable` streamje a kéréseket egy szimulált Modbus slave-nek továbbítja, a `readable` stream pedig visszaadja a választ, CRC-vel együtt;
- a PDF-et `page.emulateMedia({ media: 'print' })` és `page.pdf()` segítségével;
- a súgót: minden `data-help` kulcshoz létezik-e `#help-key-…` horgony mindkét nyelven, és hogy minden belső link célja megvan-e.

Gyakori bővítések:

- **Új eszközsablon:** lásd [Eszközsablonok](#eszközsablonok).
- **Új pontmező:** `newPoint()` alapérték, `rowHtml()` oszlop + `<th>`, `CSV_COLS` és `HEADER_ALIASES`, valamint a felhasználás helye. A `mergeState()` a régi projekteket automatikusan kiegészíti.
- **Új adattípus:** `DTYPES`, `REG_PER`, `decode()`, `encode()`, és szükség esetén az `effectiveControl()`.
- **Új fájlformátum:** a `parseCapture()` legyen az egyetlen belépési pont. Ha a formátum átalakítható, egyszerűbb a `captureFromFiles()`-ban Text Capture sorokká konvertálni, ahogy az `errorLogToCapture()` teszi.

---

## Ellenőrzött ModScan viselkedés

- A szkript csak csatlakoztatott állapotban fut (Connection → Connect).
- A menü: **Setup → Extended → Run Script**, illetve **User Msg**.
- A *Log Errors to File* **csak a hibás lépéseket** írja. A *Loop Continuously* ismétel, és a program számolja az ismétléseket.
- RTU-n a nem válaszoló lépés üres `Actual Rcv Buffer` mezőt kap, és a ModScan timeoutjáig tart (a mintában kb. 5 s). Az `Expected Rcv Buffer` RTU-n tartalmazza a CRC-t, TCP-n nem.
- Modbus TCP-n timeout után a ModScan bontja a kapcsolatot. Eszközkeresés ezért csak olyan gatewayjel működik, amely a hiányzó node-ra kivétellel (0B) válaszol.
- Kivétel a kapott pufferben: `22,131,2` = FC 0x83, kód 02.

## Ismert korlátok

- A szkript `DATA` mezőjének 32 bites egész és többértékes 16 bites kezelése nincs valódi ModScannel ellenőrizve. Ezért ezeknél az „Auto” kód `D`, és a kiértékelést az alkalmazás végzi.
- A több regisztert tartalmazó Text Capture sorokat a súgó alapján olvassuk (egy sor = egy lekérdezés), valódi mintafájl még nem volt.
- Az adatgyűjtő szkript (`R` kód) valódi ModScanen nincs kipróbálva. Nem tudjuk, hogy RTU-n minden lépés kivárja-e a timeoutot.
- Az élő Web Serial mód csak szimulált slave-vel van tesztelve.
