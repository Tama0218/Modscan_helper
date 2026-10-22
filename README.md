# ModScan Helper

Önálló, offline HTML eszköz a WinTECH ModScan programhoz. A böngészőben fut, nincs szükség szerverre vagy internetre: elég megnyitni az `index.html` fájlt.

*A standalone, offline HTML tool for WinTECH ModScan. Open `index.html` in a browser; no server or internet needed. The UI and the report are bilingual (HU/EN).*

## Funkciók / Features

1. **Projekt**: a riport első oldalára kerülő adatok (projekt neve, projektszám, készítő, helyszín, automatikus dátum/idő, megjegyzés), valamint a beállítások (címzési mód, szósorrend, kiértékelés módja).
2. **Felderítés (discovery)**: két módban működik. *ModScan szkript* módban soros és TCP buszon is használható. *Élő* módban a böngésző USB–RS485 átalakítón keresztül, Web Serial API-val kommunikál (csak Chrome/Edge, csak RTU).
   - Eszközkeresés Node 1–247 tartományban. Élő módban a baud rate és az adatformátum automatikusan végigpróbálható.
   - Eszközazonosítás: FC43/14 (Read Device Identification) és FC17 (Report Slave ID). Élő módban automatikus, ModScan módban a program elkészíti a hex keretet a CRC-vel, és dekódolja a visszamásolt választ.
   - Regiszter-feltérképezés blokkokban, a hibás blokkok finomításával (100 → 10 → 1).
   - Mintavétel és típusbecslés: float32 ABCD/CDAB, uint32 számláló, előjeles érték, 0/1 állapot, ×0,1 skálázás, állandó érték. A kijelölt pontok egy kattintással a regisztertérképre kerülnek.
   - Csak olvasó funkciókódokat használ. Írás és broadcast nem történik.
3. **Regisztertérkép**: pontok megadása (Node, FC, cím, típus: bool/int16/uint16/int32/uint32/float32/float64, darabszám, szósorrend, skála/offset, egység, elvárt érték, tűrés, ellenőrző kód). Hibakereséssel, CSV importtal és exporttal (az Excel `;` formátuma is működik).
4. **Generálás**
   - ModScan tesztszkript (`TEST NAME, NODE, FUNCTION, ADDRESS, LENGTH, DATA, CONTROL CODE`), amely a *Setup → Extended → Run Script* menüben futtatható. Az „Auto” ellenőrző kód akkor ad `D`-t, ha a ModScan maga nem tudja ellenőrizni az értéket (32 bites szócserélt típus, abszolút tűrés stb.). Ilyenkor a kiértékelést ez az eszköz végzi.
   - Text Capture lekérdezési terv: összevont blokkok (Device Id, Point Type, Address, Length) és lépésenkénti utasítás.
5. **Kiértékelés**
   - Szkript log: PASS/FAIL felismerés a tesztnevek alapján, kézi felülírással és megjegyzéssel.
   - Text Capture: `40101: <215>` párok vagy tagolt (CSV/TAB/`;`) táblázat beolvasása, 32/64 bites dekódolás, skálázás, statisztika (min/max/átlag/utolsó), tűrésvizsgálat és interaktív grafikonok (mértékegységenként egy diagram).
6. **Riport**: A4-es nyomtatási nézet, amely a böngésző *Mentés PDF-ként* funkciójával exportálható.

A projekt a böngészőben automatikusan mentődik, és JSON fájlba is menthető vagy onnan visszatölthető.

## Valódi ModScan formátumok / Verified ModScan formats

- A szkript címe 1-alapú: a `100`-as cím a protokollban `99` (`12,3,0,99,0,1,…`).
- A *Test Loop Control → Log Errors to File* **csak a hibás lépéseket** írja a logba. A logban nem szereplő lépés sikeres, az üres log azt jelenti, hogy minden lépés sikeres volt. Ehhez a szkriptnek végig kell futnia (Count = 1).
- A hibalog lépésenként egy blokk: idő, tesztnév, `TEST -- FAILED!`, ok, `Script Entry: Node = … Function = … Address = … Quantity = …`, `Output Buffer`, `Expected Rcv Buffer`, `Actual Rcv Buffer`. A kapott válaszból a program kiolvassa a kivételkódot (`22,131,2` → 02) és a kapott adatot, üres válasz esetén pedig timeoutot jelez.
- Text Capture sor: `10:01:40 October 22, 2026 40129:    254`. Kommunikációs hiba: `40129: ** Device NOT CONNECTED! **`.

## Ismert korlátok / Known limitations

A ModScan log- és Text Capture-fájljainak (a felderítő szkriptek logját is beleértve) pontos formátumát valódi mintafájlok alapján még pontosítani kell. A beolvasó addig heurisztikus, és a hozzárendelés kézzel állítható. Ugyanez igaz a szkript `DATA` mezőjének 32 bites egész és dupla pontosságú értékeire.

*Parsers for the ModScan log / Text Capture files (including discovery logs) are heuristic until real sample files are available. The live Web Serial mode has been tested against a simulated slave only.*
