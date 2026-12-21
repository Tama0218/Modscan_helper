# ModScan Helper – user guide

ModScan Helper is a browser-based companion for the **ModScan32** Modbus program. With it you can:

- build a register map and generate ModScan scripts from it;
- find and map unknown devices on the bus;
- evaluate ModScan logs and measurements and chart them;
- turn all of this into a PDF test report.

The technical description is in [`README.md`](README.md).

---

## Contents

0. [Getting started](#0-getting-started)
1. [Project data](#1-project-data)
2. [Discovery scripts](#2-discovery-scripts)
3. [Data collection script generator](#3-data-collection-script-generator) – templates, register map, script generation
4. [Data collection script evaluator](#4-data-collection-script-evaluator)
5. [Report / PDF export](#5-report--pdf-export)
6. [Typical workflows](#6-typical-workflows)
7. [Troubleshooting and FAQ](#7-troubleshooting-and-faq)

---

<!-- help:start -->
## 0. Getting started

- **Start:** double-click `index.html`. No internet or installation is needed.
- **Recommended browser:** Chrome or Edge. The live bus connection (Web Serial) only works in these; everything else works in any modern browser.
- **Language:** switch with the **HU / EN** buttons at the top right. The report is produced in the selected language.
- **Saving:**
  - Your work is saved in the browser automatically. Opened again on the same computer and browser, you continue where you left off.
  - **Save project:** saves the whole project (data, register map, loaded logs, discovery) to a `.json` file. Archive it or hand it over to a colleague.
  - **Open project…:** loads a previously saved `.json` project.
  - **New project:** clears everything (save first if needed).
- **Help:** this guide is also available on the **Usage / Help** tab. The **? Help** button next to a section title jumps to the matching chapter; the **← Back** button at the top of the help returns to where you came from.
- **Tabs:** work flows from left to right: *Project data → Discovery scripts → Data collection script generator → Data collection script evaluator → Report / PDF export*. Any tab can be opened at any time.
- The yellow number on the **Data collection script generator** tab shows the number of errors and warnings in the map.

> **Safety:** a Modbus bus can only have one master at a time. While ModScan or this program polls the bus, the supervisory system (DDC/BMS) must not communicate, otherwise collisions and disturbances can occur.

---

## 1. Project data

<!-- help:project-data -->
### Project data

This data goes on the first page of the report.

| Field | Content |
|---|---|
| Project name | e.g. "Boiler room refurbishment" |
| Project number | e.g. "P-2026-042"; also used for the names of downloaded files |
| Prepared by | name of the person doing the test; also printed under the signature line |
| Site / equipment | e.g. "Boiler room, controller K1" |
| Date / time | with **Automatic** ticked, the current time is used when the report is generated. Untick it to enter a date manually. |
| Notes | free text, shown on the first page of the report |

<!-- help:project-settings -->
### Settings

- **Address entry mode:** choose how addresses appear in the device documentation.
  - *ModScan address (1-based):* `100` → 40100. This is what ModScan uses.
  - *Modicon notation:* `40100` or `400100`. The function code is derived from the prefix.
  - *Protocol offset (0-based):* `99` → 40100. Many vendor tables use this.

  > If every value is "one address off", change this setting.
- **Default word order (32/64 bit):** *ABCD* (high word first) or *CDAB* (word swapped). Can be overridden per point.
- **Poll block: max. skipped addresses:** how many unused addresses may be skipped when points are merged into one request (Text Capture and logging script).
- **Measurement evaluation:** a measured point passes if
  - *Every sample* is within tolerance;
  - the *Last sample* is within tolerance;
  - the *Average* is within tolerance.
- **The ModScan log only contains failed steps (Log Errors to File):** leave it ticked. This is how ModScan works: a step missing from the log passed.

---

<!-- help:disc -->
## 2. Discovery scripts

Find unknown devices on the bus, identify them, map their registers and estimate the data types. Discovery **only reads**: it never writes and never broadcasts.

<!-- help:disc-mode -->
### Choosing the mode

- **ModScan script:** the program creates a script, ModScan runs it and you load the error log back. Works on RTU and TCP.
- **Live (Web Serial, RTU):** the browser talks directly to the bus through a USB–RS485 adapter. Faster and automatic, but RTU only, Chrome or Edge only, and ModScan must not use the same COM port meanwhile.
  - **Select serial port…:** pick the adapter in the pop-up.
  - **Response timeout (ms):** how long to wait for an answer (300 ms is usually enough).
  - **Delay between requests (ms):** increase it for slow devices.
  - The progress bar and the **Stop** button work for every live operation. The *Communication log* shows the traffic in detail.

> **ModScan script mode – important**
> - Scripts only run while connected: **Connection → Connect** first.
> - A step without an answer lasts as long as ModScan's time-out (e.g. 5 s). Lower it under *Connection → Connect → Protocol Selections*.
> - On **Modbus TCP** ModScan drops the connection after a time-out. Node scanning therefore only works through a gateway that answers missing nodes with an exception; otherwise use RTU or the live mode.

<!-- help:disc-run -->
### Running a script in ModScan

This applies to every script generated here:

1. **Connection → Connect** with the right serial or TCP settings.
2. **Setup → Extended → Run Script**: open the downloaded `.csv` file.
3. Click **Loop**. In the *Test Loop Control* window:
   - tick **Log Errors to File?** and choose a file name;
   - for discovery untick **Loop Continuously?** and set **Count** to **1**;
   - *Delay between Steps* can stay at 200 ms.
4. Wait until it finishes, then load the error log. Load it even if it is empty: an empty log means every step passed.

<!-- help:disc-bus -->
### 1. Device scan

1. Set the **Node from / Node to** range (1–247), the **function codes to probe** (usually FC03; add FC04 when in doubt) and the **probe address** (usually 1).
2. **Script mode:**
   - Enter the **ModScan timeout** (only for the time estimate) and the **serial setting used** (e.g. "9600 8N1"; it goes into the device list).
   - **Download discovery script** → run it in ModScan → **Load log…**.
   - If the serial setting is unknown, repeat with the typical combinations (9600/19200/38400 × 8N1/8E1/8N2) and update the setting before each run.
3. **Live mode:**
   - Tick the **baud rates** and **data formats** to try.
   - **Stop at the first setting where devices are found** saves time.
   - **Identify found devices** also asks the found devices for vendor and model.
   - **Start scan**.

**Symbols in the result table:**

| Symbol | Meaning |
|---|---|
| ✔ OK | the device answered with data |
| ✔ answered | it answered (script mode, when the type of answer is not known) |
| E01, E02, … | it answered with an exception. This also means it **exists**: e.g. E02 = the probe address is invalid. Hover to see the meaning. |
| – | no answer for this function code |
| · | not probed |

**Map registers →** at the end of a row takes the node to step 3. In live mode **Identify** asks a device for its data afterwards.

<!-- help:disc-ident -->
### 2. Device identification

Many devices report their vendor, model and version (FC43/14 – Read Device Identification, or FC17 – Report Slave ID).

- **Live mode:** **Send live** sends the request and decodes the answer immediately.
- **ModScan mode:**
  1. Enter the node and the request type. The request is shown **without CRC** and **with CRC**.
  2. Copy it into **Setup → Extended → User Msg**. Depending on the ModScan version you add the CRC yourself or ModScan adds it.
  3. Paste the answer (hex bytes) into **Response (hex)** and click **Decode**.
  4. **Assign to device** writes the data into the device list and the report.

<!-- help:disc-map -->
### 3. Register mapping

Finds which addresses can be read on the selected device.

1. Enter the **node** (or use **Map registers →** in the device list), the **function codes**, the **address range** (e.g. 1–9999) and the **block size** (e.g. 100).
2. **Refinement:** failing blocks are split into smaller ones (100 → 10 → 1):
   - *Only next to valid blocks:* fast, finds the borders exactly;
   - *Every failed block:* thorough but slow;
   - *None:* blocks only.
3. **Script mode:**
   - **Download round 1 script** → run it → **Load log…**.
   - When the program says there are blocks to refine: **Next round script** → run it → **Load log…**. Repeat until it reports that mapping is finished.
4. **Live mode:** **Start mapping** runs all rounds automatically.
5. The result is the table of **valid ranges**. The summary also lists the error codes, e.g. "E02 (Illegal data address) ×28".

<!-- help:disc-guess -->
### 4. Sampling and type guessing

Several samples are read from the valid registers and their data types are estimated.

- **Live mode:** set the **number of samples** and the **sample interval**, then **Start sampling**.
- **Script mode**, two options:
  - **Download logging script:** run it with a *continuous* Loop (Loop Continuously and Log Errors to File ticked), stop with **End** after a few minutes and load the error log.
  - **Text Capture:** create the ModScan documents listed (Device Id, Point Type, Address, Length), set the display to *Decimal*, start *Setup → Text Capture*, then load the file(s). If the file contains no addresses, choose the **start address of the columns**.
- **The table of suggestions:**
  - *float32 (ABCD/CDAB):* floating point value;
  - *uint32 counter:* steadily increasing value;
  - *signed:* negative number;
  - *0/1 status:* switch or status flag;
  - *×0.1 scaling?:* e.g. temperature in tenths of a degree;
  - *constant:* parameter or setting.

  **Confidence** (high / medium / low) shows how sure the guess is. At least 3–10 samples are needed to recognise counters and changing values.
- Tick the useful rows and click **Add selected to register map**. Points get names like `N22 40129`; rename them on the register map.

> Type guessing is a suggestion. Always check it against the device documentation.

---

<!-- help:map -->
## 3. Data collection script generator

List the points to read or write here. From top to bottom the tab contains the **factory device templates**, the **register map** editor, then the **test script**, **Text Capture plan** and **logging script** generated from the map. Measurements are evaluated against the map as well.

<!-- help:map-templates -->
### Factory device templates

For known devices the registers do not have to be entered by hand: a template loads the most important addresses with one click.

1. **Device:** choose it from the list (e.g. *Huawei – SUN2000MA inverter (SmartLogger)*). The source document and important notes (addressing, word order) are shown below.
2. **Node:** the address of the device on the bus. Through a SmartLogger this is the logical address of the inverter set in the SmartLogger.
3. **Name prefix / suffix** (optional): added in front of or after the names of the loaded points (e.g. `SL1_Active power`, `Active power_B`). This keeps the points of two identical devices (e.g. two SmartLoggers) apart, and the log is matched to the right device. The *Points of the template* preview already shows the final names.
4. **Groups:** tick the register groups you need (e.g. *Identification*, *Main measurements and status*, *AC grid*, *Energy*). The number of points is shown in brackets.
5. **Replace:** when ticked the template replaces the current map; otherwise the points are added. Only a point with the same name and address is skipped, so the same template can be added several times with another node or prefix.
6. **Load onto the register map.** The points can then be edited freely in the table.

Notes:

- Addresses are converted to the address entry mode set on the *Project data* tab; the scale (e.g. 0.001) and the unit come from the "gain" of the vendor document.
- Text registers (e.g. *Model*, *SN*, *Firmware version*) have the **str** type: they appear as text in the measurement table and the report, never on charts.
- Identifiers, alarm bit fields and time stamps are left off the charts by default. Values without a unit (e.g. power factor, device status, error code) get a chart of their own.
- The **Huawei SUN2000MA** template contains the identification data No.1–10 and the main measurements No.146–155 (active and reactive power, power factor, frequency, efficiency, internal temperature, insulation resistance, status, error code, startup time), plus AC, DC, energy and alarm registers. As a check, No.1 *Model* returns readable text (e.g. "SUN2000-…"); if not, the addresses are shifted.
- The points of a template can be reviewed before loading under **Points of the template**.

**Custom templates:**

- **Save map as custom template…:** saves the current register map under a name among the templates (in the browser, independent of the project).
- **Export template (.json)** / **Import template…:** a template can be saved to a file and loaded on another computer, e.g. to hand over the registers of a new device to a colleague.
- **Delete custom template:** only shown for custom templates.

### Buttons

- **+ Add row:** new point; copies the settings of the previous row and fills in the next address.
- **Import CSV…:** load points from a table (e.g. a CSV saved from Excel). Both `;` and `,` work, and Hungarian and English headers are recognised (*Name, Address, FC, Type, Scale, Unit, Expected, Tolerance, Description* etc.). Only the address column is required.
- **Export CSV:** saves the map in a format Excel can open.
- **Demo data:** loads sample points to try things out.
- **Clear all.**

<!-- help:map-columns -->
### Columns

| Column | Meaning |
|---|---|
| Name | name of the point. Written to the script without accents; must be unique, because the log is matched by name. |
| Node | slave address (1–247) |
| FC | function code: 01 Coil, 02 Input Status, 03 Holding Register, 04 Input Register; write: 05, 06, 15, 16 |
| Address | in the format chosen on the Project data tab |
| ModScan addr. | calculated value (e.g. 40100…40101) for checking |
| Type | bool (bit function codes only), int16, uint16, int32, uint32, float32, float64, str (text, two characters per register) |
| Qty | number of consecutive values (number of bits for bit types, number of registers for text) |
| Word ord. | ABCD or CDAB for 32/64-bit types; "default" = the setting on the Project data tab |
| Scale, Offset | engineering value = raw × scale + offset (e.g. 0.1 → tenths of a degree) |
| Unit | e.g. °C, %, kWh |
| Expected / write | for reads the expected value, for writes the value to write, **in engineering units**. Separate several values with `;` (e.g. `0;0;1;0`). A decimal comma is accepted. |
| Tolerance, Tol. type | allowed deviation, absolute or in % |
| Check | ModScan control code (see below) |
| Description | free text |
| ↑ ↓ ⧉ ✕ | move, duplicate (to the next address) or delete the row |

<!-- help:map-controls -->
### Control codes

| Code | Meaning |
|---|---|
| **Auto** (recommended) | the program chooses. *T* if ModScan can check the value exactly, *%n* for a percentage tolerance on a 16-bit register, otherwise *D*, and this program does the check from the measured data. Hover over the field to see the chosen code. |
| T | verify data: exact match |
| % | tolerance in percent (FC3/4, 16-bit values only) |
| D | only checks the length of the answer |
| R | expect no response |
| 1, 2, 4, 6 | expect the given exception code |
| C | send a bad CRC (tests the device's error handling) |

Red (error) and yellow (warning) messages below the table point out problems, e.g. invalid address, request too long, FC06 for a 32-bit value, missing value to write or duplicate name.

### Scripts and poll plan

The ModScan scripts are generated below the register map, on the same tab. All three are built from the current table and are updated automatically while you edit.

<!-- help:gen-script -->
### ModScan test script

- The script generated from the register map is shown here. The **File name** can be changed.
- **Download script** / **Copy to clipboard**.
- The steps to run it are listed under *Running the script in ModScan* (see the [Discovery scripts tab](#running-a-script-in-modscan)).
- For a test report Count = 1 is recommended, so every step runs exactly once.

<!-- help:gen-capture -->
### Continuous polling (Text Capture)

The table lists how many ModScan documents to open and with which settings (Device Id, Point Type, Address, Length). **Download instructions (.txt)** saves the same to a file.

1. **Connection → Connect**.
2. For each block: **File → New**, then set Device Id, Point Type, Address and Length.
3. **Setup → Display Options → Decimal** (or Hex). 32/64-bit values are decoded by this program.
4. **Setup → Text Capture**: file name. Stop with **Capture Off**.
5. Load the file(s) on tab 4 (Data collection script evaluator).

<!-- help:gen-logging -->
### Data logging script (for charts)

ModScan scripts only log errors, so a normal script cannot be charted. The logging script sends every request with code **"R" (expect no response)**. Because the device does answer, ModScan logs every answer as an "error", together with its data and a time stamp.

1. **Download logging script**.
2. **Connection → Connect**, **Setup → Extended → Run Script**, **Loop**.
3. Tick **Log Errors to File?** (file name) and **Loop Continuously?**. Set **Delay between Steps** to the desired sample interval divided by the number of steps.
4. Stop collecting with **End**.
5. Load the log on tab 4 (Data collection script evaluator) under **Continuous measurement**.

A request without an answer appears as a gap in the chart. On TCP ModScan drops the connection after a time-out and logging stops. The log file grows quickly (about 12 lines per step); the tab shows an estimate.

---

## 4. Data collection script evaluator

<!-- help:eval-log -->
### Script run result (log)

1. **Load log…**: choose the ModScan error log (the *Log Errors to File* file). An empty file is valid too: it means every step passed.
2. **Log content (per step):** every step that appears in the log. Works without a register map as well.

   | Column | Content |
   |---|---|
   | Name, Node, FC, ModScan addr., Length | data of the step |
   | Entries | how many times it appears (several with a continuous Loop) |
   | Last, Reason | time of the last error and the reason printed by ModScan |
   | Received answer / error | *No response (timeout)*, *Exception 02 – Illegal data address*, or *Received: …* (the data received) |

   **Create points from the log** turns the steps of the log into register map points.
3. **Per-point evaluation** (when there is a register map):
   - Steps are matched by name, or by node/FC/address.
   - *Automatic:* PASS (not in the log) or FAIL (in the log).
   - *Received answer / error:* the received data with the point's type, scale and unit (e.g. "Received: 25 °C").
   - *Manual result:* override it (PASS / FAIL / NO EXPECTATION). The *Comment* also goes into the report.
4. Warnings:
   - The program tells you when the log entries do not belong to the current script.
   - When you load the log of a logging script here, it tells you to load it under *Continuous measurement* instead.

<!-- help:eval-capture -->
### Continuous measurement (Text Capture / logging script)

1. **Load capture file…**: one or more files at once (Ctrl+click). Possible inputs:
   - a ModScan **Text Capture** file;
   - the **error log of the logging script**, converted to measurement data automatically; the date comes from the file's modification time;
   - a CSV or delimited table.
2. **Value format:** *Automatic* is usually right. If ModScan displayed *Float* or *Double*, choose that, because then one value covers 2 or 4 registers.
3. **Mapping:**
   - *By address:* for ModScan files (default);
   - *Columns = block addresses:* for tables without addresses, starting from the selected **Block**;
   - *Header = point name:* when the table header contains the point names.

   The **Node** filter is needed when the same addresses of several devices were measured.
4. **Messages:**
   - detected format and number of records;
   - **number of communication errors** (e.g. "Device NOT CONNECTED");
   - duration;
   - how many points have data.
5. **Statistics:** sample count, min, max, average and last value per point, and the result from the expected value and tolerance (the evaluation mode is set on the Project data tab).
6. **Charts:**
   - one chart per unit; bits are shown separately as step lines;
   - switch curves on and off in the *Chart* column;
   - hover over a chart to see the time and the values;
   - the line breaks where measuring paused.
7. **Generate demo capture** is for trying things out (assumed format, not usable as a real measurement).

---

<!-- help:report -->
## 5. Report / PDF export

1. Choose the content of the report:
   - Discovery;
   - Register map;
   - Script results;
   - Measurement statistics;
   - Charts.
2. **Refresh preview** shows the A4 pages:
   - cover page: project data, summary, notes, signature lines;
   - the selected chapters.

   The footer contains the project name and number and the page number.
3. **Print / PDF:**
   - in the print dialog set *Destination* to **Save as PDF**;
   - under *More settings* untick **Headers and footers** (the program prints its own footer) and tick **Background graphics**;
   - **Save**.

In automatic mode the date is the time the report was generated.

---

<!-- help:workflows -->
## 6. Typical workflows

### A) Acceptance test of a known device with a report

1. **Project data:** project data; address entry mode according to the vendor documentation.
2. **Data collection script generator:** add the points (or a factory template) (or import a CSV) with expected values and tolerances.
3. **Data collection script generator → ModScan test script:** download the script and run it in ModScan (Count = 1, Log Errors to File).
4. **Data collection script evaluator:** load the error log; add manual results and comments where needed.
5. If a trend is needed too: Text Capture or the logging script, then load it under *Continuous measurement*.
6. **Report / PDF export:** save the PDF.

### B) Unknown device on the bus

1. **Discovery scripts → Device scan:** find the node (and, in live mode, the serial setting).
2. **Identification:** vendor and model (FC43 / FC17).
3. **Register mapping:** determine the valid address ranges.
4. **Sampling and type guessing:** add the useful registers to the register map.
5. **Data collection script generator:** rename the points and set scales and units from the documentation.
6. Continue with workflow A).

### C) Trending (charts)

1. **Data collection script generator:** the points to measure.
2. **Data collection script generator:** the Text Capture plan or the logging script at the bottom of the tab.
3. Collect in ModScan for as long as needed.
4. **Data collection script evaluator → Continuous measurement:** load the file(s) and choose the curves.
5. **Report / PDF export:** measurement statistics and charts.

---

<!-- help:faq -->
## 7. Troubleshooting and FAQ

**After loading the log I see no results for the points.**
The register map points do not match the steps of the log (the log comes from another script). The *Log content* table shows the log anyway. **Create points from the log** builds points from it.

**Every value is "one address off".**
Change the **address entry mode** on the *Project data* tab (1-based or 0-based).

**A 32-bit value is meaningless (e.g. 1.2e-38 or a huge number).**
The word order is wrong: set the point to *CDAB* (or *ABCD*).

**Every step takes 5 seconds.**
The device does not answer and ModScan waits for its time-out. Check the node and the serial settings, or lower the time-out (*Connection → Connect → Protocol Selections*).

**On TCP the script stops.**
ModScan drops the TCP connection after a time-out. Only poll addresses that answer, or use RTU.

**I cannot select a port in live mode.**
Use Chrome or Edge, and close ModScan (or disconnect it) so that the COM port is free.

**E02 or E01 is shown for a device. Is that an error?**
Not during discovery. An exception means the device exists and answers; there is just no data at that address or for that function code.

**The error log is empty.**
If the script ran to the end, every step passed. Load the empty file and every step is marked as passed.

**My data is gone.**
The browser's automatic save is separate for every computer and browser. Always save important projects with **Save project**.
