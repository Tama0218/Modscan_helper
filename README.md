# ModScan Helper

Önálló, offline HTML eszköz a WinTECH ModScan programhoz. A böngészőben fut, nincs szükség szerverre vagy internetre: elég megnyitni az `index.html` fájlt.

*A standalone, offline HTML tool for WinTECH ModScan. Open `index.html` in a browser; no server or internet needed. The UI and the report are bilingual (HU/EN).*

## Funkciók / Features

1. **Projekt**: a riport első oldalára kerülő adatok (projekt neve, projektszám, készítő, helyszín, automatikus dátum/idő, megjegyzés), valamint a beállítások (címzési mód, szósorrend, kiértékelés módja).
2. **Regisztertérkép**: pontok megadása (Node, FC, cím, típus: bool/int16/uint16/int32/uint32/float32/float64, darabszám, szósorrend, skála/offset, egység, elvárt érték, tűrés, ellenőrző kód). Hibakereséssel, CSV importtal és exporttal (az Excel `;` formátuma is működik).
3. **Generálás**
   - ModScan tesztszkript (`TEST NAME, NODE, FUNCTION, ADDRESS, LENGTH, DATA, CONTROL CODE`), amely a *Setup → Extended Options → Script Files* menüben futtatható. Az „Auto” ellenőrző kód akkor ad `D`-t, ha a ModScan maga nem tudja ellenőrizni az értéket (32 bites szócserélt típus, abszolút tűrés stb.). Ilyenkor a kiértékelést ez az eszköz végzi.
   - Text Capture lekérdezési terv: összevont blokkok (Device Id, Point Type, Address, Length) és lépésenkénti utasítás.
4. **Kiértékelés**
   - Szkript log: PASS/FAIL felismerés a tesztnevek alapján, kézi felülírással és megjegyzéssel.
   - Text Capture: `40101: <215>` párok vagy tagolt (CSV/TAB/`;`) táblázat beolvasása, 32/64 bites dekódolás, skálázás, statisztika (min/max/átlag/utolsó), tűrésvizsgálat és interaktív grafikonok (mértékegységenként egy diagram).
5. **Riport**: A4-es nyomtatási nézet, amely a böngésző *Mentés PDF-ként* funkciójával exportálható.

A projekt a böngészőben automatikusan mentődik, és JSON fájlba is menthető vagy onnan visszatölthető.

## Ismert korlátok / Known limitations

A ModScan log- és Text Capture-fájljainak pontos formátumát valódi mintafájlok alapján még pontosítani kell. A beolvasó addig heurisztikus, és a hozzárendelés kézzel állítható. Ugyanez igaz a szkript `DATA` mezőjének 32 bites egész és dupla pontosságú értékeire.

*Parsers for the ModScan log / Text Capture files are heuristic until real sample files are available.*
