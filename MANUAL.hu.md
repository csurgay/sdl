*[English version](MANUAL.md)*

# SDL-88 Design Tool – Használati útmutató

## 1. Áttekintés

Az SDL-88 Design Tool **SDL process diagramok** (ITU-T Z.100) szerkesztője és szimulátora. Böngészőben fut, saját, canvasra rajzolt ablakkezelővel.

* **Editor:** a rendszer processzeit a szabványos SDL szimbólumokkal rajzolod; a diagram elrendezése automatikus.
* **Szimulátor:** a rendszer lépésenként futtatható; minden processzpéldánynak saját ablaka van, a jelek ablakról ablakra repülnek.
* **Message Sequence Chart:** a szimuláció MSC-ként rögzül, és exportálható.
* **SDL elmélet:** rövid bevezetés az SDL-be élő diagramokkal (Help menü, F1).

A program az **index.html**-lel indul. Webszerveren keresztül nyisd meg (például `python -m http.server` a mappában, VS Code Live Server, vagy a weboldal): a példákat egy mappából olvassa, és egy közvetlenül a lemezről (file://) megnyitott oldal nem olvashat mappát.

---
## 2. A képernyő és az ablakok

A munkaterületen menüsor és a következő ablakok vannak:

| Ablak | Mire való |
|---|---|
| **Symbols** | az SDL szimbólumok palettája, innen húzod őket a diagramra |
| **Project** | a rendszer processzei, a kezdeti és a maximális példányszámukkal |
| **Process … – editor** | minden processznek egy szerkesztőablak |
| **Simulator** | a szimuláció vezérlése, a környezet (env) és a napló |
| **Message Sequence Chart** | a futó szimuláció MSC-je |
| **processzpéldány-ablakok** | szimuláció közben, minden példánynak egy |

Ablakkezelés:

* **mozgatás:** a címsor húzásával
* **átméretezés:** a jobb alsó sarok fogantyújával
* **összecsukás / kinyitás:** a címsor kis háromszögével, vagy dupla kattintással a címsorra
* **bezárás:** a címsor × gombjával (a bezárt ablakok a **Window** menüből újra megjeleníthetők)
* amelyik ablakra kattintasz, előre jön és aktív lesz (kék címsor); a billentyűzet az aktív ablakra hat
* **Window / Default arrangement:** minden ablakot visszatesz a helyére
* **Window / Tile editors**, **Tile process instances**, **Collapse all instances**
* **Window / Debug: mouse x,y:** az eredeti, 2019-es változat kis koordinátaablaka

---
## 3. Projekt és processzek

Egy **projekt** (SDL system) **processzekből** áll. Minden processznek van:

* **neve** (betűk, számjegyek és _),
* egy **DCL** doboza a változóival,
* egy **start átmenete**,
* **állapotai**, és minden állapotban **inputjai** (és save-jei) az átmeneteikkel,
* **példányszáma**, az SDL-ben megszokott módon: `PROCESS GAME (0, 10)`
  * az első szám a **kezdeti** példányszám: hány példánya létezik a szimuláció indulásakor. A 0 azt jelenti, hogy példányait csak egy másik processz **Create** szimbóluma hozza létre (mint a GAME a Guessing Game-ben).
  * a vessző utáni második szám az egyszerre élő példányok **maximális** száma. Ha nincs megadva, nincs felső korlát. Ha a maximum betelt, a Create nem hoz létre új példányt (lásd 5.7).

A **Project** ablak a processzeket `NÉV (kezdeti, maximum)` formában sorolja fel; a diagram processzkerete ugyanezt mutatja.

* dupla kattintás egy processzre: megnyitja a szerkesztőjét
* **New** gomb: új processz; **Open**: a kijelölt processz szerkesztője
* jobb kattintás vagy a **…** gomb: átnevezés, **Instances (initial, max)…**, processz törlése, a projekt átnevezése. A példányszám-ablakba `1`-et írj (egy példány, nincs maximum), vagy például `0, 10`-et (induláskor egy sem, legfeljebb 10).

Ugyanez megvan a **Process** menüben is (New process, Edit …, Rename …, Instances of … (initial, max)).

---
## 4. Processz rajzolása

A diagram elrendezése automatikus: a szimbólumokat sosem kézzel helyezed el, csak azt mondod meg, hogy *az átmenetben hová* kerüljön egy szimbólum. Egy process diagramon látható:

* a **DCL** doboz és a **Start** szimbólum a start átmenettel,
* minden **állapot** az inputjaival egymás mellett, minden input alatt az átmenete,
* a **decision** első ága egyenesen lefelé folytatódik, a többi ág jobbra megy.

### 4.1 Szimbólumok beszúrása

* **Húzz egy szimbólumot a Symbols ablakból a diagram egy szimbólumára:** az *után* szúródik be. Húzás közben a cél szimbólum kiemelődik.
* **Vagy jelölj ki egy szimbólumot a diagramon, aztán kattints a Symbols ablak egyik szimbólumára.**
* **Vagy jobb kattintás egy szimbólumon:** Insert task / output / decision / create / timer.

Melyik szimbólum hová kerülhet:

| Szimbólum | Mire ejtsd |
|---|---|
| **Task, Output, Decision, Create, Timer** | egy átmenet bármely szimbólumára (start, input, task, …, vagy a lezáróra: akkor elé kerül) |
| **Input, Save** | egy állapotra (az állapot új inputja) vagy egy inputra (új input mellé) |
| **State** | a háttérre: új állapot; egy lezáróra: *nextstate* lesz belőle |
| **Stop** (kör × jellel) | egy lezáróra: az átmenet stoppal ér véget |

Az új szimbólum szövege azonnal szerkeszthető.

### 4.2 Szerkesztés

* **dupla kattintás** vagy **F2** (vagy Enter): a kijelölt szimbólum szövegének szerkesztése. Az Enter befejezi, a Shift+Enter új sor (a többsoros szimbólumokban), az Esc elveti.
* **Del:** a kijelölt szimbólum törlése. Decision törlésekor az első ága megmarad. Nextstate-en a Del stopra cseréli.
* **jobb kattintás** egy szimbólumon: annak a szimbólumnak a menüje, például
  * állapot: Add input, Add save, Edit text (átnevezés), Delete
  * decision: Add branch
  * lezáró: Nextstate / Stop, Go to state …
  * ágcímke (true / false / …): szerkesztés, Delete branch (ha kettőnél több ág van)
* **jobb kattintás a háttéren:** New state, Fit to window, Zoom 100%
* **Edit / Undo (Ctrl+Z)** és **Redo (Ctrl+Y)** minden változtatást visszavon, a törlést is.

Jó tudni:

* Egy állapot átnevezése az összes rá mutató nextstate-et is átnevezi.
* Ha egy nextstate-be nem létező állapot nevét írod, az állapot létrejön.
* A `-` mint nextstate azt jelenti: marad ugyanabban az állapotban.

### 4.3 Mozgás a diagramon

* **görgő:** fel-le görgetés; **Shift+görgő:** balra-jobbra
* **Ctrl+görgő:** nagyítás az egér helyén
* **a háttér húzása:** mozgatás
* **0:** ablakhoz igazítás, **+ / -:** nagyítás, kicsinyítés

---
## 5. A szimbólumok szövege

A változók, jelek, állapotok és processzek neve **nem kis-nagybetű érzékeny** (`n` és `N` ugyanaz). A többsoros szimbólumokban a Shift+Enter új sort kezd, ez csak a megjelenést befolyásolja.

### 5.1 DCL – változók

A start oszlop tetején lévő DCL doboz a processz változóit deklarálja. Minden változó 0-ról indul, hacsak nem kap kezdőértéket:

```
n, m
credit := 100, name := 'abc'
```

Azok a változók, amelyek egy taskban vagy input paraméterként kapnak értéket, maguktól létrejönnek; de olyan változót olvasni, amelyet sosem deklaráltál és sosem kapott értéket, hiba.

A **synonym** kezdetű sor változók helyett **nevesített konstansokat** deklarál (SDL-88 SYNONYM):

```
m1, m2
synonym rock = 0, paper = 1, scissors = 2
```

* a synonym az **egész rendszeré**: minden processz látja, és a környezet is, így az env sorba beírható `MOVE1(rock) to Server` (a rock névként értékelődik ki, a 0 értéke megy el)
* nem változtatható (értékadás, `++`, vagy ilyen nevű input paraméter runtime hiba), és más processzben sem lehet ilyen nevű változó
* ugyanaz a synonym több processzben is deklarálható, de csak ugyanazzal az értékkel
* az idézőjeles `'rock'` string, nem a synonym

### 5.2 Task

Utasítások `;`-vel vagy új sorral elválasztva:

```
n := 0
n := n + 1;  m := n * 2
n++
n--
set(now + 5, T)
reset(T)
print('n is', n)
```

* `x := kifejezés` (vagy `x = kifejezés`): értékadás
* `x++`, `x--`: növelés, csökkentés
* `set(idő, T)`, `reset(T)`: timerek, lásd a 7. fejezetet
* egy önálló függvényhívás, például `print(...)`

### 5.3 Output

```
PROMPT to player
INIT(sender, n) to offspring
MSG(count) to Receiver
WINNER to player; LOG(1) to env
```

* `JEL(argumentumok) to címzett` – az argumentumok kifejezések, a küldés pillanatában értékelődnek ki
* **a címzett kötelező**, és **pontosan egy** élő fogadót kell adnia: egy pid-et, vagy egy olyan processz nevét, amelynek pontosan egy élő példánya van (lásd 7.1). Különben a szimuláció futási hibával megáll.
* egy output szimbólumban több jel: `;`-vel elválasztva

### 5.4 Input

```
CALL
INIT(player, n)
GUESS(m)
A, B
*
```

* `JEL(param1, param2)`: a jel értékei ezekbe a változókba kerülnek
* `A, B`: ugyanaz az átmenet több jelre
* `*`: minden jel, amelyre nincs másik input, és nincs ebben az állapotban save-elve

### 5.5 Save

```
GUESS
PRODUCED, ACK
*
```

A felsorolt jelek **a sorban maradnak**, amíg a processz ebben az állapotban van; később, egy másik állapotban kerülnek sorra. A `*` mindent save-el, amire itt nincs input.

### 5.6 Decision

A kérdés egy kifejezés; a végén lévő `?` megengedett, a program figyelmen kívül hagyja:

```
n = m ?
random(1, 6) ?
```

Az **ágcímkék** (kattintással szerkeszthetők) mondják meg, melyik érték merre megy:

| Ágcímke | Akkor választja, ha az érték … |
|---|---|
| `true` / `false` (vagy yes / no, igen / nem) | igaz / hamis |
| `3`, `'abc'`, `(5)` | egyenlő vele |
| `> 5`, `<= 2`, `/= 0`, `!= 0` | teljesíti az összehasonlítást |
| `else` | egyik másik ág sem illeszkedett |

Jobb kattintás a decisionön: **Add branch**. Ha egyik ág sem illeszkedik, a szimuláció hibával megáll.

### 5.7 Create

Egy processz neve: `GAME`. Létrejön egy új példánya; a létrehozóban az `offspring` az új példány lesz, az újban a `parent` a létrehozó.

Ha a processznek már a **maximális** számú élő példánya van, nem jön létre új példány, és az `offspring` értéke `null` lesz (ahogy az SDL-ben). Ezt egy `offspring = null ?` decision kezelheti; ha ilyenkor az `offspring`-nek küldenél, az futási hiba.

### 5.8 Lezárók

* **nextstate** (az állapotszimbólum az átmenet végén): egy állapot neve, vagy `-` ugyanarra az állapotra
* **stop** (kör × jellel): a példány megszűnik; ha később valaki jelet küld neki, az futási hiba

---
## 6. Kifejezések

### 6.1 Értékek és műveletek

* **számok:** `0`, `42`, `3.5`; **szövegek:** `'abc'` vagy `"abc"`; **logikai értékek:** `true`, `false`; az üres pid: `null`
* **aritmetika:** `+  -  *  /`, `mod` (vagy `%`) és `rem`
  * két egész szám `/` osztása egész osztás: `7 / 2` értéke 3
  * a `mod` sosem negatív: `-1 mod 5` értéke 4; a `rem` megtartja az előjelet: `-1 rem 5` értéke -1
  * a `+` szövegeket fűz össze: `'Villa' + 2` értéke `'Villa2'`
* **összehasonlítás:** `=` vagy `==`, `/=` vagy `!=` vagy `<>`, `<`, `>`, `<=`, `>=` (a szövegek egyenlőségét kis-nagybetűtől függetlenül vizsgálja)
* **logika:** `and` (`&&`), `or`, `not` (`!`)
* **zárójelek** a szokásos módon

### 6.2 Típusok

A típusokat nem kell deklarálni: egy változó annak az értéknek a típusát veszi fel, amelyet kap. A szokásos beépített típusok használhatók:

| Típus | Értékek |
|---|---|
| **Integer** | `0`, `-3`, `42` |
| **Real** | `3.5`, `7 / 2.0` |
| **Boolean** | `true`, `false` |
| **Character** | egykarakteres szöveg: `'a'` |
| **Charstring** | `'abc'`, `"abc"` |
| **PId** | `self`, `sender`, `GAME1`, `env`, … és `null` (nincs példány) |

A szimulációs idő (`now`) és a timerek késleltetése szám.

### 6.3 Különleges nevek

| Név | Értéke |
|---|---|
| `self` | ennek a példánynak a pid-je |
| `sender` | az utoljára fogadott jel küldőjének pid-je (az első jel előtt `null`) |
| `parent` | a példány, amelyik ezt létrehozta (a kezdeti példányoknál `null`) |
| `offspring` | az ez által utoljára létrehozott példány (az első create előtt, vagy ha a create nem sikerült: `null`) |
| `now` | az aktuális szimulációs idő |
| `env` | a környezet |

### 6.4 Függvények

| Függvény | Eredmény |
|---|---|
| `random(a, b)` | véletlen **egész szám** a-tól b-ig, mindkét végpontot beleértve |
| `random(n)` | véletlen egész szám 1-től n-ig |
| `abs(x)` | abszolút érték |
| `min(a, b, …)`, `max(a, b, …)` | legkisebb, legnagyobb |
| `floor(x)`, `round(x)` | lefelé kerekítés, kerekítés a legközelebbire |
| `print(…)` vagy `log(…)` | kiírja az argumentumait a szimuláció naplójába |

### 6.5 A random használata

A `random` minden kiértékelésnél új számot sorsol, így ugyanaz a modell minden futásban másképp viselkedhet.

* dobókocka egy taskban: `dobas := random(1, 6)`
* véletlen késleltetés: `set(now + random(2, 4), T)` – a timer 2, 3 vagy 4 időegység múlva jár le
* véletlen választás egy decisionben: kérdés `random(1, 2) ?`, ágak `1` és `2`; vagy `random(1, 10) <= 3 ?`, ágak `true` (30%) és `false` (70%)
* véletlen címzett: `PING to 'Server' + random(1, 3)` a Server1, Server2 vagy Server3 példánynak küld

A véletlen viselkedés jó a versenyhelyzetek bemutatására, de ha egy szimuláció *nem* mutatott ki egy hibát (például holtpontot), az nem bizonyítja, hogy a hiba nem fordulhat elő – lásd a Dining Philosophers példát.

---
## 7. Jelek, címzettek és idő

### 7.1 Címzettek – hová megy a jel

Minden jelnek **pontosan egy címzettje** van, ezt a `to` után kell megadni. Csatornák és signal route-ok nincsenek: a címzettet közvetlenül nevezed meg, pid-del vagy processznévvel.

A `to` utáni címzett lehet

* `self`, `sender`, `parent`, `offspring`, `env`
* egy pid-et tartalmazó változó (például `player`, amely korábban a `sender` értékét kapta)
* egy példány neve: `GAME1`, `Villa3`
* egy processz neve: `Server` – csak akkor, ha **pontosan egy** élő példánya van
* bármely kifejezés, amelynek ezek egyike az értéke: `'Villa' + (en mod n + 1)`

A példányok neve a processzük neve és egy sorszám: MA1, GAME1, GAME2, …

Futási hibák (a szimuláció megáll, és pirossal mutatja az output szimbólumot):

* az outputban nincs `to …`
* a címzett `null` (például egy kezdeti példány `parent`-je, vagy az `offspring` egy elutasított create után)
* a címzett példány már leállt
* a megnevezett processznek nincs élő példánya, vagy egynél több van (ilyenkor pid-nek küldj, pl. `offspring`, `sender` vagy egy változó)
* a név nem processz, nem példány és nem env

### 7.2 Timerek

* `set(now + 5, T)` egy taskban: a T timer a now+5 időpontban jár le. Egy futó timer újraindítása előlről kezdi.
* `reset(T)`: leállítja a T timert (és eltávolítja a sorból a már lejárt, de még fel nem dolgozott T-t).
* Amikor egy timer lejár, a **T** jel a példány saját sorába érkezik (sender = self). A kezeléséhez írj egy `T` inputot.

### 7.3 Az idő

Az idő diszkrét, 0-ról indul. **Csak akkor halad, ha semmi más nem történhet:** amíg bármelyik példány végrehajthat valamit vagy fogadhat egy jelet, a `now` nem változik. Ezután az idő a következő timer lejártára ugrik. A jelküldés nem vesz igénybe időt.

---
## 8. Szimuláció

### 8.1 Vezérlés (Simulator ablak)

| Gomb | Billentyű | Hatás |
|---|---|---|
| **Reset** | F9 | vissza az elejére: kezdeti példányok, üres sorok, 0 idő |
| **Step** | F10 | egy szimbólum |
| **Transition** | Shift+F10 | egy teljes átmenet |
| **Run / Pause** | F8 | folyamatos léptetés |
| **Slower / Faster** | | a lépések közti késleltetés futás közben |

Az állapotsor mutatja az időt, a lépések számát és a szimuláció állapotát (paused, running, idle, ERROR, DEADLOCK?).

### 8.2 A környezet (env)

A rendszer kívülről az **env:** soron át kap jeleket:

```
CALL to MA
GUESS(3) to GAME1
PRODUCED to Sender
```

* írd be a jelet, és nyomj **Entert** (vagy **Send**); a sor nyitva marad a következőnek
* a címzett itt is kötelező, ugyanazokkal a szabályokkal (7.1 fejezet)
* a Send melletti **▾**: a korábban küldött jelek, és javaslatok azokra a jelekre, amelyeket a példányok most fogadnak
* a zöld **accepts now →** sor mutatja, melyik példány melyik jelet fogadja a jelenlegi állapotában
* az `env`-nek küldött jelek a naplóban jelennek meg (env ← …)

A példányablakok akkor jelennek meg, amikor először megnyomod a Step / Run gombot, vagy küldesz egy jelet.

### 8.3 Processzpéldány-ablakok

Minden példánynak saját ablaka van (`GAME1 : GAME`):

* felül az **állapot**, a `sender`, a `parent`, az `offspring`, a **változók** és a **sor** látható (a lila elemek lejárt timerek)
* a diagram kiemeli az **aktuális állapotot** (zöld) és a **végrehajtás alatt álló szimbólumot** (sárga)
* a leállt példány „stopped” jelzést kap; hiba esetén a hibát okozó szimbólum piros
* **Simulation / Signal animation:** minden jel kis borítékként repül a küldő output szimbólumától a fogadó sorához

### 8.4 Mi történik egy lépésben

* Egy állapotban lévő példány a **sora első olyan jelét** veszi, amely nincs save-elve:
  * ha az állapotnak van rá inputja, elindul az átmenet (a paraméterek megkapják az értékeket, beállítódik a `sender`),
  * különben a jel **eldobódik** (implicit fogyasztás, megjelenik a naplóban).
* Egy átmenet szimbólumról szimbólumra fut a lezárójáig; a többi példány csak utána folytatja.
* A példányok sorban váltják egymást (round robin).
* Ha semmi sem történhet, az idő a következő timerig ugrik. Ha timer sincs, a rendszer a környezetre vár (idle).

### 8.5 A napló és üzenetei

| Üzenet | Jelentése |
|---|---|
| env → / env ← | jel a környezettől / a környezetnek |
| X created Y | Create |
| discarded … in state … | az állapotnak nem volt inputja a jelre (és nem is save-elte) |
| create … refused | a processznek már megvolt a maximális példányszáma; offspring = null |
| timer … expired | timer jel érkezett |
| ERROR … | a szimuláció megállt, pl. nem deklarált változó, nincs illeszkedő ág, nincs vagy több címzett, leállt vagy null címzett |
| DEADLOCK? … | semmi sem tud lépni, a sorokban csak save-elt jelek várnak |

Hiba után javítsd a modellt, és nyomd meg a **Reset**-et.

### 8.6 Véletlen szimuláció

**Simulation / Random simulation:** a környezet véletlenszerűen játszik – jó a modell kipróbálására jelek gépelése nélkül, és hibák, deadlockok keresésére.

* A szimuláció lépésenként fut (a Run késleltetésével). Amikor a rendszernek nincs magától dolga – nem fut tranzíció, és egyik sorban sincs feldolgozható jel –, a környezet **egy véletlenül választott jelet** küld azok közül, amelyeket most fogadni lehet: az élő példányok aktuális állapotának inputjai (az **accepts now →** sor).
* Alapból csak a **környezet jelei** szerepelnek: amelyeket egyik processz sem küld másik processznek, és nem időzítők (`GUESS`, `CALL`, `COIN(v)`, …). Az **All signals** gomb benyomva a környezet belső jeleket is küldhet (pl. `ACK`) – ez a processzek robusztusságának durva tesztje.
* A **paraméterek** a fogadó processzben leírt értékeket kapják: többnyire egy, a paramétert vizsgáló döntés válaszait (`mine ?` → `'rock'`, `'paper'`, `'scissors'`), különben a processz egyik számát vagy 'stringjét' (pl. `10`, `50`, `100`), egy korábban küldött értéket, vagy egy véletlen számot a legkisebb és a legnagyobb ilyen szám között (ha nincs ilyen, 1..10). A fogadó synonymjait név szerint küldi (`MOVE1(rock)`).
* Ha időzítő vár, véletlenszerűen dönt, hogy jelet küld, vagy hagyja telni az időt a következő időzítőig – így időtúllépés előtt is érkeznek jelek.
* **Megáll** **ERROR**, **DEADLOCK** esetén, vagy ha semmit sem lehet küldeni és semmi sem történhet (pl. minden példány leállt). A modell úgy marad, így megnézhetők a példányablakok és az MSC. A **Resume** ezután Resettől kezdi újra.

A kis **Random simulation** ablak: **Suspend** (felfüggesztés), **Resume** (folytatás), **Slower**, **Faster**, **All signals**, **Quit** (vagy az ablak bezárása); az állapotsor mutatja a lépéseket, a küldött jelek számát, a késleltetést és az utoljára küldött jelet. A **Window / Tile process instances** a bal oszlopba, a Simulator alá teszi.

Ha egy véletlen futás nem talált hibát, az nem bizonyítja, hogy nincs (6. fejezet, Dining Philosophers).

---
## 9. Message Sequence Chart

Az MSC ablak menet közben rajzolja a szimulációt: életvonal az env-nek és minden példánynak, nyilak a jelekhez az értékeikkel, szaggatott nyíl a Create-hez, × a Stophoz, állapotok az életvonalakon, és vonalak az időlépésekhez.

* **States:** az állapotok mutatása / elrejtése az életvonalakon
* **Follow:** görgetés a szimulációval (felfelé görgetéskor kikapcsol)
* **Export…** (a File menüben is): az MSC-t szövegként menti a **sequencediagram.org** számára
* a diagram húzással vagy görgetéssel mozgatható

---
## 10. Panelek – a szimuláció más ablakokban, böngészőkben, gépeken

A **panel** egy külön weboldal saját ablakokkal és vezérlőkkel, amely egy futó szimulációhoz csatlakozik: lát minden eseményt (a belső jeleket is, küldővel és fogadóval), és jeleket küldhet a környezet nevében. Panel futhat másik fülön, másik böngészőben vagy hálózaton át másik gépen, így egyszerre több minden is követhető.

### 10.1 Csatlakozás

1. **Simulation / Panels (link)…** megnyitja a *Panels (link)* ablakot, és belép a **szobába** (room, alapból `sdl`). Az ugyanabban a szobában lévő panelek ehhez a szimulációhoz tartoznak.
2. A panelt a **gombjával** lehet megnyitni: új böngészőablakban nyílik, ugyanabban a szobában.
3. A panel jele úgy megy a szimulációba, mintha az env sorba írták volna (a naplóban `panel <név>: …`), és ha a **Run on panel signals** be van nyomva, elindítja a Run-t.

**Ugyanannak a böngészőnek a fülei** közvetlenül beszélnek egymással, más nem kell. **Más böngészőhöz vagy géphez** kell a **hub**, egy kis szerver a repóban (Node.js, csomagok nélkül):

```
node tools/hub.js            (8088-as port;  node tools/hub.js 9000  másikhoz)
```

A toolt a hubról kell megnyitni (`http://localhost:8088/`, más gépről `http://<a gép címe>:8088/`), a paneleket a *Panels (link)* ablakból vagy a `http://…:8088/panels/` oldalról. Az oldalak maguktól megtalálják a hubot (az szolgálja ki őket); másik hub a *Hub* mezőben vagy a címben `?hub=ws://host:port/bus`-szal adható meg, a szoba `?room=név`-vel. A `?room=név`-vel megnyitott tool azonnal belép a szobába. https szerver (reverse proxy) mögött az oldalak `wss://`-t használnak.

### 10.2 A panelek

| Panel | |
|---|---|
| **MSC viewer** (`panels/msc.html`) | a futó szimuláció Message Sequence Chartja saját ablakban: minden jel küldővel és fogadóval, create, állapotváltások, timeoutok, stop; a később megnyitott néző is megkapja az addigi teljes történetet |
| **Env console** (`panels/console.html`) | **bármilyen** rendszerrel működik: gomb minden jelhez, amelyet a környezet most küldhet (a paraméteres jel kitölti az alatta lévő sort), egy sor bármilyen jelhez, és a környezet által küldött és kapott jelek |
| **Rock paper scissors** (`panels/rps.html?player=1`) | játékoskonzol a 16-os példához: Player 1 / Player 2, Join, Quit, a három lépés nagy gombokként, a kör eredménye mindkét lépéssel, az állás, a végeredmény; az **Another player…** megnyitja a másik konzolt |
| **Guessing game** (`panels/guess.html`) | játékoskonzol a 01-es és 07-es példához: Call in, a játék felszólítása (PROMPT), számgombok, az eredmény, nyert/vesztett; egyszerre több konzol is játszhat, mindegyik a saját játékát veszi át |

### 10.3 Saját panel írása

A panel egy HTML oldal canvasszal, a tool ablakozójával (`js/windows.js`, `js/mouse.js`, `js/expr.js`), a busszal (`js/bus.js`) és a `panels/panel.js`-szel. Egy minimális példa, lámpa a 08-as példához (light switch):

```
Panel.start("Lamp",{name:"lamp"});
const win=Panel.window("Lamp",300,260);
let on=false;
Panel.onReset(()=>{ on=false; });
Panel.signals({to:"env"},ev=>{ if (ev.name==="LIGHT_ON") on=true; if (ev.name==="LIGHT_OFF") on=false; });
win.push(new BigText(()=>on?"ON":"off",8,40,280,60,{size:40}));
win.push(new Button("Push",8,110,0,30,()=>Panel.send("PUSH to Lamp")));
```

A `Panel.onEvent(ev => …)` minden eseményt megkap, a `Panel.signals({name, from, to}, …)` a jeleket (a szűrő reguláris kifejezés is lehet), a `Panel.send(szöveg)` a környezet nevében küld, a `Panel.system` leírja a modellt (processzek, inputjaik, synonymok), a `Panel.accepts` felsorolja, mit küldhet most a környezet. Csatlakozáskor a múltbeli események újra megérkeznek, ezért a panel állapotát legjobb csak az eseményekből számolni.

### 10.4 Az üzenetek

Minden üzenet egy JSON objektum `{t, from, role, name, id, …}`; a hub mindegyiket továbbadja a szoba összes többi kliensének, egy böngészőn belül a BroadcastChannel ugyanezt teszi.

| t | ki küldi | tartalom |
|---|---|---|
| `hello`, `here`, `bye` | mindenki | egy kliens jön, válaszol, elmegy |
| `system` | szimulátor | `system: {project, processes: [{name, init, max, states, inputs}], synonyms, envSignals}` |
| `sync` | szimulátor | egy újonnan jöttnek: `system`, `trace` (az eddigi események), `accepts` |
| `ev` | szimulátor | `ev`: egy esemény – `create {pid, proc, parent}`, `signal {from, to, name, args}`, `consume`, `discard`, `state {pid, from, to}`, `stop`, `timeout`, `set`, `time`, `log`, `error`, `reset`; mindegyik `time`-mal és `seq`-kel |
| `accepts` | szimulátor | `list: [{pid, proc, name, params}]` – a környezet most fogadható jelei |
| `send` | panel | `text: "GUESS(5) to GAME1"` – jel a környezettől |
| `senderror` | szimulátor | `to, text, error` – nem sikerült elküldeni |

Tervezett: egy rendszer processzei különböző böngészőkben vagy gépeken szimulálva – minden szimulátor átvesz néhány processzt, és a másik szimulátor processzének szóló jel üzenetként utazik.

---
## 11. Fájlok és példák

* **File / Save (Ctrl+S):** letölti a projektet `Név.sdl.json` néven
* **File / Open… (Ctrl+O):** megnyit egy `.sdl.json` fájlt
* **File / New project:** üres projekt
* Az aktuális projektet a böngésző is megőrzi: a program bezárása és újranyitása után is megvan.

### 11.1 Az examples mappa

Az **examples/** mappa minden `*.sdl.json` fájlja megjelenik a File menüben *Example: név* formában (fájlnév szerint rendezve, a menü a projekt nevét mutatja).

* **Példa hozzáadása:** File / Save, a fájlt másold az `examples/` mappába, aztán futtasd a `node tools/examples-index.js` parancsot (ez írja az `examples/index.json`-t, a listát, amit a program olvas). Mappalistát mutató webszerveren a **File / Reload examples** enélkül is megtalálja az új fájlt.
* **Példa elrejtése** (például vizsgán): vedd ki a fájlt a mappából. Az index.json-ban szereplő, de hiányzó fájl egyszerűen kimarad a menüből. A program a böngészőben megőrzi az utolsó projektet: vizsga előtt nyiss **New project**-et, ha az az egyik elrejtett példa volt.

A programmal együtt érkező példák:

| Fájl | Mit mutat be |
|---|---|
| 01-guessing-game | create, offspring / parent / sender, decision, stop |
| 02-ping-pong | save, küldés processznévvel |
| 03-handshake | a legegyszerűbb kliens–szerver üzenetváltás |
| 04-semaphore | timerek (set / reset), decision mod-dal |
| 05-dining-philosophers-deadlock | önmagának küldött jeles ciklus, pid kifejezések, save, véletlen idők, holtpont |
| 06-dining-philosophers-fixed | ugyanez a klasszikus javítással |
| 07-GuessingGame_Losers_atGuess_30sec | játékidő timerrel (30 időegység), adat lekérése a parent-től (REQ / RESP), a vesztesek számlálása |
| 08-light-switch | a legegyszerűbb állapotgép: két állapot, egy input, válasz a küldőnek |
| 09-vending-machine | változók, paraméteres jel, egymásba ágyazott decisionök |
| 10-watchdog-timer | timer: indítás, újraindítás, leállítás és a lejárati jel |
| 11-traffic-light | timer által hajtott ciklus, save (a gombnyomás kivárja a zöldet) |
| 12-counter-server | egy szerver és több kliens, válasz a sendernek, stop |
| 13-ball-game | create, offspring / parent, pid-ek változóban, döntés pid alapján, maximális példányszám |
| 14-pacman-blinky | az FSM példák Pac-Man szelleme: külső események helyett saját timerek, guardok helyett változó és decision |
| 15-pacman-blinky-states | ugyanez külön állapotokkal a változó helyett (hasonlítsd össze a 14-essel) |
| 16-rock-paper-scissors | egy Server beenged két játékost (`JOIN` → `JOINED(1)`, `JOINED(2)`), és kiértékeli a köröket egy `QUIT`-ig (→ `SCORE`); lépések: `MOVE1(rock)` / `MOVE2(paper)` … – a rock, paper, scissors **synonymok** (0, 1, 2); a 2. játékos lépését **save** tartja vissza, amíg az 1.-é meg nem jön; a győztes: `(m1 - m2 + 3) mod 3` |

---
## 12. Billentyűk

| Billentyű | Hatás |
|---|---|
| F1 | SDL elmélet |
| Shift+F1 | ez az útmutató |
| Ctrl+Z / Ctrl+Y | visszavonás / újra |
| Ctrl+S / Ctrl+O | mentés / megnyitás |
| F2 vagy Enter | a kijelölt szimbólum szerkesztése |
| Del | a kijelölt szimbólum törlése |
| 0, +, - | ablakhoz igazítás, nagyítás, kicsinyítés (diagramban) |
| F9 / F10 / Shift+F10 / F8 | reset / lépés / átmenet / futtatás–szünet |
| Esc | menü bezárása, szerkesztés elvetése |
| PgUp, PgDn, Home, End | az elmélet és az útmutató görgetése |

---
## 13. (Még) nem támogatott

Join / label connectorok, procedure-ök, formális paraméterek (FPAR), continuous signal-ok, enabling condition-ök, jel- és adattípus-deklarációk, és a teljes holtpontkeresés (állapottér-bejárás).

A csatornás és signal route-os system és block diagramokat szándékosan hagytuk ki: minden jel közvetlenül megnevezi az egyetlen címzettjét (7.1 fejezet).
