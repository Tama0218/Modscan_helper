# ModScan Helper – felhasználói útmutató

A ModScan Helper egy böngészőben futó segédprogram a **ModScan32** Modbus programhoz. Segítségével:

- regisztertérképet állíthatsz össze, és abból ModScan szkriptet generálhatsz;
- ismeretlen eszközöket kereshetsz és térképezhetsz fel a buszon;
- kiértékelheted a ModScan logjait és méréseit, és grafikont rajzolhatsz belőlük;
- mindebből PDF jegyzőkönyvet készíthetsz.

A technikai leírás a [`README.md`](README.md) fájlban van.

---

## Tartalom

0. [Indítás és alapok](#0-indítás-és-alapok)
1. [Projekt adatok](#1-projekt-adatok)
2. [Felderítő script-ek](#2-felderítő-script-ek)
3. [Adatgyűjtő script generátor](#3-adatgyűjtő-script-generátor) – sablonok, regisztertérkép, szkriptgenerálás
4. [Adatgyűjtő script kiértékelő](#4-adatgyűjtő-script-kiértékelő)
5. [Riport / PDF export](#5-riport--pdf-export)
6. [Tipikus munkafolyamatok](#6-tipikus-munkafolyamatok)
7. [Hibaelhárítás és GYIK](#7-hibaelhárítás-és-gyik)

---

<!-- help:start -->
## 0. Indítás és alapok

- **Indítás:** nyisd meg az `index.html` fájlt dupla kattintással. Internet és telepítés nem kell.
- **Ajánlott böngésző:** Chrome vagy Edge. Csak ezekben működik az élő buszkapcsolat (Web Serial). A többi funkció minden modern böngészőben működik.
- **Nyelv:** a jobb felső **HU / EN** gombbal válthatsz. A riport is a kiválasztott nyelven készül.
- **Mentés:**
  - A program a munkádat automatikusan menti a böngészőbe. Ugyanazon a gépen és böngészőben megnyitva ott folytathatod, ahol abbahagytad.
  - **Projekt mentése:** a teljes projektet (adatok, regisztertérkép, betöltött logok, felderítés) egy `.json` fájlba menti. Ezt archiválhatod, vagy átadhatod egy kollégának.
  - **Projekt megnyitása…:** egy korábban mentett `.json` projekt betöltése.
  - **Új projekt:** mindent töröl (előtte érdemes menteni).
- **Súgó:** ez az útmutató a program **Használat / Súgó** lapján is olvasható. A lapokon a címek melletti **? Súgó** gomb a megfelelő fejezethez ugrik, a súgó tetején lévő **← Vissza** gomb pedig visszavisz oda, ahonnan jöttél.
- **Lapok:** a munka balról jobbra halad: *Projekt adatok → Felderítő script-ek → Adatgyűjtő script generátor → Adatgyűjtő script kiértékelő → Riport / PDF export*. Bármelyik lap bármikor elérhető.
- Az **Adatgyűjtő script generátor** fülön megjelenő sárga szám a térkép hibáinak és figyelmeztetéseinek számát mutatja.

> **Biztonság:** egy Modbus buszon egyszerre csak egy master lehet. Ha a ModScan vagy ez a program kérdezi a buszt, a felügyeleti rendszer (DDC/BMS) ne kommunikáljon közben, különben ütközések és üzemzavar lehetnek.

---

## 1. Projekt adatok

<!-- help:project-data -->
### Projektadatok

Ezek az adatok a riport első oldalára kerülnek.

| Mező | Tartalom |
|---|---|
| Projekt neve | pl. „Kazánház felújítás” |
| Projektszám | pl. „P-2026-042”, ebből lesz a letöltött fájlok neve is |
| Készítette | a mérést végző neve, az aláírásmező alá is ez kerül |
| Helyszín / berendezés | pl. „Kazánház, K1 szabályozó” |
| Dátum / idő | ha az **Automatikus** be van kapcsolva, a riport készítésekor az aktuális idő kerül ide. Kikapcsolva kézzel megadható. |
| Megjegyzés | szabad szöveg, a riport első oldalán jelenik meg |

<!-- help:project-settings -->
### Beállítások

- **Címek megadási módja:** add meg, hogyan szerepelnek a címek az eszköz dokumentációjában.
  - *ModScan cím (1-alapú):* `100` → 40100. Ezt használja a ModScan.
  - *Modicon formátum:* `40100` vagy `400100`. A program a prefixből a funkciókódot is kitalálja.
  - *Protokoll offset (0-alapú):* `99` → 40100. Sok gyártói táblázat így adja meg.

  > Ha minden érték „egy címmel arrébb” van, itt kell váltani.
- **Alapértelmezett szósorrend (32/64 bit):** *ABCD* (felső szó elöl) vagy *CDAB* (szócserélt). Pontonként felülírható.
- **Lekérdezési blokk: max. kihagyott cím:** legfeljebb ennyi nem használt címet hagyhat ki a program, amikor egy lekérdezésbe vonja össze a pontokat (Text Capture és adatgyűjtő szkript).
- **Mérés kiértékelése:** egy mérési pont akkor *megfelelt*, ha
  - *Minden minta* a tűrésen belül van;
  - *Utolsó minta* a tűrésen belül van;
  - *Átlag* a tűrésen belül van.
- **A ModScan log csak a hibás lépéseket tartalmazza (Log Errors to File):** maradjon bekapcsolva. A ModScan így működik: a logban nem szereplő lépés sikeres.

---

<!-- help:disc -->
## 2. Felderítő script-ek

Ismeretlen eszközök keresése a buszon, azonosításuk, a regisztereik feltérképezése és az adattípusok becslése. A felderítés **csak olvas**: írás és broadcast nem történik.

<!-- help:disc-mode -->
### Mód kiválasztása

- **ModScan szkript:** a program szkriptet készít, amelyet a ModScan futtat, a hibalogot pedig visszatöltöd. RTU-n és TCP-n is használható.
- **Élő (Web Serial, RTU):** a böngésző közvetlenül, USB–RS485 átalakítón keresztül kommunikál. Gyorsabb és automatikus, de csak RTU buszon, Chrome vagy Edge alatt működik, és közben a ModScan nem használhatja ugyanazt a COM portot.
  - **Soros port kiválasztása…:** a felugró ablakban válaszd ki az átalakítót.
  - **Válasz timeout (ms):** ennyit vár egy válaszra (300 ms általában elég).
  - **Szünet a kérések között (ms):** lassú eszközöknél növeld.
  - A folyamatjelző és a **Leállítás** gomb minden élő műveletnél működik. A *Kommunikációs napló* részletezi a forgalmat.

> **ModScan szkript mód – fontos tudnivalók**
> - A szkript csak csatlakoztatott állapotban fut: előbb **Connection → Connect**.
> - Egy nem válaszoló lépés a ModScan timeoutjáig tart (pl. 5 s). Ezt a *Connection → Connect → Protocol Selections* ablakban csökkentheted.
> - **Modbus TCP-n** a ModScan egy timeout után bontja a kapcsolatot. Eszközkeresésre ezért csak olyan gatewayjel használható, amely a hiányzó node-ra kivétellel válaszol. Egyébként RTU-t vagy élő módot használj.

<!-- help:disc-run -->
### Szkript futtatása a ModScanben

Minden itt generált szkriptre igaz:

1. **Connection → Connect** a megfelelő soros vagy TCP beállítással.
2. **Setup → Extended → Run Script**: nyisd meg a letöltött `.csv` fájlt.
3. Kattints a **Loop** gombra. A *Test Loop Control* ablakban:
   - kapcsold be a **Log Errors to File?** opciót, és adj meg egy fájlnevet;
   - a felderítéshez kapcsold ki a **Loop Continuously?** opciót, és a **Count** legyen **1**;
   - a *Delay between Steps* maradhat 200 ms.
4. Várd meg, amíg végigfut, majd töltsd be a hibalogot. Akkor is töltsd be, ha üres, mert az üres log azt jelenti, hogy minden lépés sikeres volt.

<!-- help:disc-bus -->
### 1. Eszközkeresés a buszon

1. Állítsd be a **Node-tól / Node-ig** tartományt (1–247), a **próbált funkciókódokat** (általában FC03, kétség esetén FC04 is) és a **próba címet** (általában 1).
2. **Szkript mód:**
   - Add meg a **ModScan timeoutot** (csak a becsült időhöz) és a **használt soros beállítást** (pl. „9600 8N1”, ez kerül az eszközlistába).
   - **Felderítő szkript letöltése** → futtasd a ModScanben → **Log betöltése…**.
   - Ha a soros beállítás ismeretlen, ismételd meg a tipikus kombinációkkal (9600/19200/38400 × 8N1/8E1/8N2), és minden futás előtt írd át a használt beállítást.
3. **Élő mód:**
   - Jelöld be a próbálandó **baud rate-eket** és **adatformátumokat**.
   - Az **Álljon le az első beállításnál, ahol talált eszközt** opció időt spórol.
   - Az **Eszközazonosítás** opcióval a talált eszközök gyártóját és típusát is lekérdezi.
   - **Keresés indítása**.

**Az eredménytáblázat jelölései:**

| Jel | Jelentés |
|---|---|
| ✔ OK | az eszköz adattal válaszolt |
| ✔ válasz | válaszolt (szkript módban, ha a válasz típusa nem ismert) |
| E01, E02, … | kivétellel válaszolt. Ez is azt jelenti, hogy **létezik**: pl. E02 = a próba cím érvénytelen. Ha az egeret fölé viszed, látszik a jelentése. |
| – | nem válaszolt erre a funkciókódra |
| · | nem volt lekérdezve |

A sor végén a **Feltérképezés →** gomb átviszi a node-ot a 3. lépésbe. Élő módban az **Azonosítás** gombbal utólag is lekérdezheted az eszköz adatait.

<!-- help:disc-ident -->
### 2. Eszközazonosítás

Sok eszköz megadja a gyártóját, típusát és verzióját (FC43/14 – Read Device Identification, vagy FC17 – Report Slave ID).

- **Élő mód:** a **Küldés élőben** gomb elküldi a kérést, és rögtön dekódolja a választ.
- **ModScan mód:**
  1. Add meg a Node-ot és a kérés típusát. A program kiírja a kérést **CRC nélkül** és **CRC-vel**.
  2. Másold a **Setup → Extended → User Msg** ablakba. A CRC-t a ModScan verziótól függően neked kell hozzáírni, vagy ő teszi hozzá.
  3. A kapott választ (hex bájtok) illeszd be a **Válasz (hex)** mezőbe, majd **Dekódolás**.
  4. A **Hozzárendelés az eszközhöz** gomb beírja az adatokat az eszközlistába és a riportba.

<!-- help:disc-map -->
### 3. Regiszter-feltérképezés

Megkeresi, mely címek olvashatók a kiválasztott eszközön.

1. Add meg a **Node**-ot (vagy használd az eszközlista **Feltérképezés →** gombját), a **funkciókódokat**, a **címtartományt** (pl. 1–9999) és a **blokkméretet** (pl. 100).
2. **Finomítás:** ha egy blokk hibát ad, a program kisebb blokkokra bontja (100 → 10 → 1):
   - *Csak érvényes blokkok mellett:* gyors, a határokat pontosan megtalálja;
   - *Minden hibás blokk:* alapos, de lassú;
   - *Nincs:* csak a blokkok szintjén vizsgál.
3. **Szkript mód:**
   - **1. kör szkript letöltése** → futtasd → **Log betöltése…**.
   - Ha a program jelzi, hogy van finomítható blokk: **Következő kör szkript** → futtasd → **Log betöltése…**. Ismételd, amíg ki nem írja, hogy a feltérképezés kész.
4. **Élő mód:** **Feltérképezés indítása**. A program az összes kört automatikusan lefuttatja.
5. Az eredmény az **érvényes tartományok** táblázata. Az összesítő a hibakódokat is mutatja, pl. „E02 (Illegal data address) ×28”.

<!-- help:disc-guess -->
### 4. Mintavétel és típusbecslés

Az érvényes regiszterekből több mintát vesz a program, és megbecsüli az adattípusukat.

- **Élő mód:** add meg a **minták számát** és a **mintavételi időt**, majd **Mintavétel indítása**.
- **Szkript mód**, két lehetőség:
  - **Adatgyűjtő szkript letöltése:** futtasd *folyamatos* Loop-pal (Loop Continuously bekapcsolva, Log Errors to File bekapcsolva), néhány perc után állítsd le az **End** gombbal, és töltsd be a hibalogot.
  - **Text Capture:** a megjelenő lista szerint hozz létre ModScan dokumentumokat (Device Id, Point Type, Address, Length), állítsd a kijelzést *Decimal*-ra, indítsd a *Setup → Text Capture*-t, majd töltsd be a fájl(oka)t. Ha a fájlban nincs cím, válaszd ki az **Oszlopok kezdőcímét**.
- **A javaslatok táblázata:**
  - *float32 (ABCD/CDAB):* lebegőpontos érték;
  - *uint32 számláló:* folyamatosan növekvő érték;
  - *előjeles:* negatív szám;
  - *0/1 állapot:* kapcsoló vagy állapotjelzés;
  - *×0,1 skálázás?:* pl. hőmérséklet tizedfokban;
  - *állandó:* paraméter vagy beállítás.

  A **Bizonyosság** (magas / közepes / alacsony) jelzi, mennyire biztos a becslés. Legalább 3–10 minta kell a számlálók és a változó értékek felismeréséhez.
- Jelöld ki a hasznos sorokat, majd **Kijelöltek hozzáadása a regisztertérképhez**. A pontok `N22 40129` formátumú nevet kapnak, ezeket a regisztertérképen átnevezheted.

> A típusbecslés javaslat. Mindig ellenőrizd az eszköz dokumentációjával.

---

<!-- help:map -->
## 3. Adatgyűjtő script generátor

Itt sorolod fel a lekérdezendő vagy írandó pontokat. A lap felépítése fentről lefelé: **gyári eszközsablonok**, a **regisztertérkép** szerkesztője, majd a térképből készülő **tesztszkript**, **Text Capture terv** és **adatgyűjtő szkript**. A program a méréseket is a térkép alapján értékeli ki.

<!-- help:map-templates -->
### Gyári eszközsablonok

Ismert eszközöknél nem kell kézzel felvinni a regisztereket: a sablon egy kattintással betölti a legfontosabb címeket.

1. **Eszköz:** válaszd ki a listából (pl. *Huawei – SUN2000MA inverter (SmartLogger)*). Alatta látszik a forrásdokumentum és a fontos tudnivalók (címzés, szósorrend).
2. **Node:** az eszköz címe a buszon. SmartLoggeren keresztül ez az inverter SmartLoggerben beállított logikai címe.
3. **Név előtag / utótag** (opcionális): a betöltött pontok neve elé, illetve mögé kerül (pl. `SL1_Active power`, `Active power_B`). Így két azonos eszköz (pl. két SmartLogger) pontjai is megkülönböztethetők, és a log is a helyes eszközhöz párosul. *A sablon pontjai* előnézet már a végleges neveket mutatja.
4. **Csoportok:** pipáld ki, mely regisztercsoportok kellenek (pl. *Azonosítás*, *Fő mérések és állapot*, *AC hálózat*, *Energia*). Zárójelben a pontok száma látszik.
5. **Csere:** bekapcsolva a sablon a jelenlegi térkép helyére kerül; kikapcsolva a pontok hozzáadódnak. Csak az azonos nevű és azonos című pont marad ki, így más Node-dal vagy más előtaggal ugyanaz a sablon többször is felvehető.
6. **Betöltés a regisztertérképre.** A pontok ezután a táblázatban szabadon szerkeszthetők.

Tudnivalók:

- A címeket a program a *Projekt adatok* lapon beállított címzési módra alakítja, a skálát (pl. 0,001) és az egységet a gyártói dokumentáció „gain” értékéből számolja.
- A szöveges regiszterek (pl. *Model*, *SN*, *Firmware version*) **str** típusúak: a mérés táblázatában és a riportban szövegként jelennek meg, grafikonra nem kerülnek.
- Az azonosító adatok, a riasztás-bitmezők és az időbélyegek alapból nem kerülnek grafikonra. A mértékegység nélküli értékek (pl. teljesítménytényező, eszközállapot, hibakód) külön diagramot kapnak.
- A **Huawei SUN2000MA** sablon tartalmazza a No.1–10 azonosító adatokat és a No.146–155 fő méréseket (hatásos és meddő teljesítmény, teljesítménytényező, frekvencia, hatásfok, belső hőmérséklet, szigetelési ellenállás, állapot, hibakód, indítási idő), valamint az AC, DC, energia és riasztás regisztereket. Ellenőrzésként a No.1 *Model* olvasható szöveget ad (pl. „SUN2000-…”); ha nem, a címek elcsúsztak.
- A sablon pontjait a **A sablon pontjai** lenyíló táblázatban betöltés előtt is megnézheted.

**Saját sablonok:**

- **Térkép mentése saját sablonként…:** a jelenlegi regisztertérképet névvel elmenti a sablonok közé (a böngészőben, a projekttől függetlenül).
- **Sablon exportálása (.json)** / **Sablon importálása…:** a sablon fájlba menthető és más gépen betölthető. Így egy kollégának is átadhatod egy új eszköz regisztereit.
- **Saját sablon törlése:** csak a saját sablonoknál látszik.

### Gombok

- **+ Új sor:** új pont. Az előző sor beállításait és a következő címet automatikusan kitölti.
- **CSV import…:** pontok betöltése táblázatból (pl. Excelből mentett CSV). A `;` és a `,` elválasztó is működik, a fejlécet magyarul és angolul is felismeri (*Név/Name, Cím/Address, FC, Típus/Type, Skála/Scale, Egység/Unit, Elvárt/Expected, Tűrés/Tolerance, Leírás/Description* stb.). Csak a cím oszlop kötelező.
- **CSV export:** a térkép mentése Excelben megnyitható formában.
- **Demó adatok:** kipróbáláshoz mintapontokat tölt be.
- **Összes törlése.**

<!-- help:map-columns -->
### Oszlopok

| Oszlop | Jelentés |
|---|---|
| Név | a pont neve. A szkriptbe ékezet nélkül kerül, és egyedinek kell lennie, mert a log a név alapján párosul. |
| Node | a slave címe (1–247) |
| FC | funkciókód: 01 Coil, 02 Input Status, 03 Holding Register, 04 Input Register; írás: 05, 06, 15, 16 |
| Cím | a Projekt adatok lapon beállított formátumban |
| ModScan cím | számolt érték (pl. 40100…40101), ellenőrzésre |
| Típus | bool (csak bit FC-hez), int16, uint16, int32, uint32, float32, float64, str (szöveg, regiszterenként 2 karakter) |
| Db | hány egymás utáni érték (bitnél a bitek száma, szövegnél a regiszterek száma) |
| Szósorr. | 32/64 bites típusnál ABCD vagy CDAB; „alap.” = a Projekt adatok lapon beállított |
| Skála, Offset | mérnöki érték = nyers × skála + offset (pl. 0,1 → tizedfok) |
| Egység | pl. °C, %, kWh |
| Elvárt / írandó | olvasásnál az elvárt, írásnál a beírandó érték **mérnöki egységben**. Több érték `;` jellel választható el (pl. `0;0;1;0`). Tizedesvessző is használható. |
| Tűrés, Tűrés típ. | megengedett eltérés abszolút értékben vagy %-ban |
| Ellenőrzés | a ModScan ellenőrző kódja (lásd lent) |
| Leírás | szabad szöveg |
| ↑ ↓ ⧉ ✕ | sor mozgatása, másolása (a következő címre), törlése |

<!-- help:map-controls -->
### Ellenőrző kódok

| Kód | Jelentés |
|---|---|
| **Auto** (javasolt) | a program választ. *T*, ha a ModScan pontosan ellenőrizni tudja. *%n*, ha százalékos tűrés van 16 bites regiszteren. Minden más esetben *D*, és az ellenőrzést ez a program végzi a mért adatokból. Ha az egeret a mező fölé viszed, látszik a választott kód. |
| T | adatellenőrzés: pontos egyezés |
| % | tűrés százalékban (csak FC3/4, 16 bites érték) |
| D | csak a válasz hosszát ellenőrzi |
| R | nem várunk választ |
| 1, 2, 4, 6 | adott kivételkódot várunk |
| C | hibás CRC-t küld (az eszköz hibakezelésének vizsgálata) |

A táblázat alatt piros (hiba) és sárga (figyelmeztetés) üzenetek jelzik a problémákat, pl. érvénytelen cím, túl hosszú lekérdezés, 06-os kód 32 bites értékhez, hiányzó írandó érték vagy ismétlődő név.

### Szkriptek és lekérdezési terv

A regisztertérkép alatt, ugyanezen a lapon készülnek a ModScan szkriptek. Mindhárom a táblázat aktuális tartalmából készül, és szerkesztés közben automatikusan frissül.

<!-- help:gen-script -->
### ModScan tesztszkript

- A regisztertérképből elkészült szkript itt látható. A **Fájlnév** átírható.
- **Szkript letöltése** / **Másolás vágólapra**.
- A futtatás lépéseit a *Szkript futtatása a ModScanben* lenyitható rész sorolja fel (lásd [2. lap](#szkript-futtatása-a-modscanben)).
- Jegyzőkönyvhöz Count = 1 ajánlott, hogy minden lépés pontosan egyszer fusson le.

<!-- help:gen-capture -->
### Folyamatos lekérdezés (Text Capture)

A táblázat felsorolja, hány ModScan dokumentumot kell megnyitni, és milyen beállításokkal (Device Id, Point Type, Address, Length). Az **Utasítások letöltése (.txt)** ugyanezt fájlba menti.

1. **Connection → Connect**.
2. Minden blokkhoz: **File → New**, majd a Device Id, Point Type, Address és Length beállítása.
3. **Setup → Display Options → Decimal** (vagy Hex). A 32/64 bites értékeket a program dekódolja.
4. **Setup → Text Capture**: fájlnév. Leállítás: **Capture Off**.
5. A fájl(oka)t a 4. Adatgyűjtő script kiértékelő lapon töltsd be.

<!-- help:gen-logging -->
### Adatgyűjtő szkript (grafikonhoz)

A ModScan szkriptje csak a hibákat naplózza, ezért egy normál szkriptből nem lehet grafikont rajzolni. Az adatgyűjtő szkript minden lekérdezést **„R” (nem várunk választ)** kóddal küld. Mivel az eszköz válaszol, a ModScan minden választ „hibaként” naplóz, az adattal és időbélyeggel együtt.

1. **Adatgyűjtő szkript letöltése**.
2. **Connection → Connect**, **Setup → Extended → Run Script**, **Loop**.
3. Kapcsold be a **Log Errors to File?** (fájlnév) és a **Loop Continuously?** opciót. A **Delay between Steps** legyen a kívánt mintavételi idő osztva a lépések számával.
4. A gyűjtést az **End** gombbal állítsd le.
5. A 4. Adatgyűjtő script kiértékelő lapon a **Folyamatos mérés** részben töltsd be a logot.

Ha egy lekérdezésre nem jön válasz, az a grafikonon lyukként jelenik meg. TCP-n egy timeout után a ModScan bontja a kapcsolatot, és a gyűjtés leáll. A logfájl gyorsan nő (lépésenként kb. 12 sor), a becsült méretet a lap kiírja.

---

## 4. Adatgyűjtő script kiértékelő

<!-- help:eval-log -->
### Szkript futtatási eredmény (log)

1. **Log betöltése…**: válaszd ki a ModScan hibalogját (a *Log Errors to File* fájlt). Az üres fájl is érvényes: azt jelenti, hogy minden lépés sikeres volt.
2. **A log tartalma (lépésenként):** minden lépés, amely a logban szerepel. Regisztertérkép nélkül is működik.

   | Oszlop | Tartalom |
   |---|---|
   | Név, Node, FC, ModScan cím, Hossz | a lépés adatai |
   | Bejegyzés | hányszor szerepel (folyamatos Loop esetén több) |
   | Utolsó, Ok | az utolsó hiba ideje és a ModScan által kiírt ok |
   | Kapott válasz / hiba | *Nincs válasz (timeout)*, *Kivétel 02 – Illegal data address*, vagy *Kapott: …* (a kapott adat) |

   A **Pontok létrehozása a logból** gomb a log lépéseiből regisztertérkép-pontokat készít.
3. **Pontonkénti kiértékelés** (ha van regisztertérkép):
   - A program név szerint, vagy Node/FC/cím alapján párosít.
   - *Automatikus:* MEGFELELT (nincs a logban) vagy NEM FELELT MEG (benne van).
   - *Kapott válasz / hiba:* a kapott adat a pont típusával, skálájával és egységével (pl. „Kapott: 25 °C”).
   - *Kézi eredmény:* felülírhatod (MEGFELELT / NEM FELELT MEG / NINCS ELVÁRÁS). A *Megjegyzés* is bekerül a riportba.
4. Figyelmeztetések:
   - Ha a log bejegyzései nem a jelenlegi szkripthez tartoznak, a program jelzi.
   - Ha egy adatgyűjtő szkript logját töltöd be ide, a program jelzi, hogy azt a *Folyamatos mérés* részbe kell betölteni.

<!-- help:eval-capture -->
### Folyamatos mérés (Text Capture / adatgyűjtő szkript)

1. **Mérésfájl betöltése…**: egy vagy több fájl egyszerre (Ctrl+kattintás). Lehet:
   - ModScan **Text Capture** fájl;
   - az **adatgyűjtő szkript hibalogja**. A program automatikusan mérési adattá alakítja; a dátum a fájl módosítási idejéből jön.
   - CSV vagy tagolt táblázat.
2. **Értékek formátuma:** az *Automatikus* általában jó. Ha a ModScan kijelzése *Float* vagy *Double* volt, válaszd azt, mert ilyenkor egy érték 2, illetve 4 regisztert jelent.
3. **Hozzárendelés:**
   - *Cím szerint:* a ModScan fájlokhoz (alapértelmezés);
   - *Oszlop = blokk címei:* címek nélküli táblázathoz, a mellette kiválasztott **Blokk** kezdőcímétől;
   - *Fejléc = pont neve:* ha a táblázat fejlécében a pontok neve szerepel.

   A **Node** szűrő akkor kell, ha több eszköz azonos címeit is mérted.
4. **Üzenetek:**
   - felismert formátum, rekordszám;
   - **kommunikációs hibák száma** (pl. „Device NOT CONNECTED”);
   - időtartam;
   - hány pontra talált adatot.
5. **Statisztika:** pontonként mintaszám, min, max, átlag és utolsó érték, valamint az eredmény az elvárt érték és a tűrés alapján (a kiértékelés módja a Projekt adatok lapon állítható).
6. **Grafikonok:**
   - mértékegységenként egy diagram; a bitek külön, lépcsős diagramon jelennek meg;
   - a *Grafikon* oszlopban ki-be kapcsolhatod a görbéket;
   - ha az egeret a diagram fölé viszed, látszik az időpont és az értékek;
   - ha a mérés szünetelt, a vonal megszakad.
7. A **Demó mérés generálása** kipróbálásra szolgál (feltételezett formátum, valódi mérésnek nem használható).

---

<!-- help:report -->
## 5. Riport / PDF export

1. Válaszd ki a riport tartalmát:
   - Felderítés;
   - Regisztertérkép;
   - Szkript eredmények;
   - Mérési statisztika;
   - Grafikonok.
2. Az **Előnézet frissítése** megmutatja az A4-es oldalakat:
   - címlap: projektadatok, összefoglaló, megjegyzés, aláírásmezők;
   - a kiválasztott fejezetek.

   A láblécben a projekt neve és száma, valamint az oldalszám szerepel.
3. **Nyomtatás / PDF:**
   - a nyomtatási ablakban a *Cél* legyen **Mentés PDF-ként**;
   - a *További beállítások* között kapcsold ki a **Fejléc és lábléc** opciót (a program saját láblécet ír), és kapcsold be a **Háttérgrafika** opciót;
   - **Mentés**.

A dátum automatikus módban a riport készítésének időpontja.

---

<!-- help:workflows -->
## 6. Tipikus munkafolyamatok

### A) Ismert eszköz átvételi vizsgálata jegyzőkönyvvel

1. **Projekt adatok:** projektadatok, címzési mód a gyártói dokumentáció szerint.
2. **Adatgyűjtő script generátor:** a pontok felvétele (vagy gyári sablon) (vagy CSV import), elvárt értékekkel és tűréssel.
3. **Adatgyűjtő script generátor → ModScan tesztszkript:** szkript letöltése, futtatás a ModScanben (Count = 1, Log Errors to File).
4. **Adatgyűjtő script kiértékelő:** a hibalog betöltése, szükség esetén kézi eredmény és megjegyzés.
5. Ha trend is kell: Text Capture vagy adatgyűjtő szkript, majd betöltés a *Folyamatos mérés* részbe.
6. **Riport / PDF export:** PDF mentése.

### B) Ismeretlen eszköz a buszon

1. **Felderítő script-ek → Eszközkeresés:** keresd meg a node-ot (és élő módban a soros beállítást).
2. **Azonosítás:** gyártó és típus (FC43 / FC17).
3. **Feltérképezés:** az érvényes címtartományok meghatározása.
4. **Mintavétel és típusbecslés:** a hasznos regiszterek felvétele a regisztertérképre.
5. **Adatgyűjtő script generátor:** a pontok átnevezése, a skálák és egységek pontosítása a dokumentáció alapján.
6. Folytatás az A) munkafolyamat szerint.

### C) Trendelés (grafikon)

1. **Adatgyűjtő script generátor:** a mérendő pontok.
2. **Adatgyűjtő script generátor:** a lap alján a Text Capture terv vagy az adatgyűjtő szkript.
3. Gyűjtés a ModScanben a kívánt ideig.
4. **Adatgyűjtő script kiértékelő → Folyamatos mérés:** a fájl(ok) betöltése, a görbék kiválasztása.
5. **Riport / PDF export:** mérési statisztika és grafikonok.

---

<!-- help:faq -->
## 7. Hibaelhárítás és GYIK

**A log betöltése után nem látok eredményt a pontoknál.**
A regisztertérkép pontjai nem egyeznek a log lépéseivel (más szkriptből származik a log). A *Log tartalma* táblázat ettől függetlenül mutatja a log tartalmát. A **Pontok létrehozása a logból** gombbal pontokat készíthetsz belőle.

**Minden érték „egy címmel arrébb” van.**
A *Projekt adatok* lapon állítsd át a **címek megadási módját** (1-alapú vagy 0-alapú).

**A 32 bites érték értelmetlen (pl. 1,2e-38 vagy óriási szám).**
Rossz a szósorrend: a pontnál állítsd *CDAB*-ra (vagy *ABCD*-re).

**Minden lépés 5 másodpercig tart.**
Az eszköz nem válaszol, és a ModScan kivárja a timeoutot. Ellenőrizd a Node-ot és a soros beállításokat, vagy csökkentsd a timeoutot (*Connection → Connect → Protocol Selections*).

**TCP-n a szkript megszakad.**
A ModScan timeout után bontja a TCP kapcsolatot. Csak olyan címeket kérdezz, amelyek válaszolnak, vagy használj RTU-t.

**Az „Élő” módban nem tudok portot választani.**
Chrome-ot vagy Edge-et használj, és zárd be a ModScant (vagy bontsd a kapcsolatát), hogy a COM port szabad legyen.

**E02 vagy E01 jelenik meg az eszköznél. Ez hiba?**
A felderítésnél nem. A kivétel azt jelenti, hogy az eszköz létezik és válaszol, csak az adott címen vagy funkciókóddal nincs adat.

**Üres a hibalog.**
Ha a szkript végigfutott, minden lépés sikeres volt. Töltsd be az üres fájlt, és a program mindent megfeleltnek jelöl.

**Elvesztek az adataim.**
A böngésző automatikus mentése gépenként és böngészőnként külön tárolódik. Fontos projektet mindig ments el a **Projekt mentése** gombbal.
