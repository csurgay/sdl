*[Magyar változat](MANUAL.hu.md)*

# SDL-88 Design Tool – User manual

## 1. Overview

The SDL-88 Design Tool is an editor and simulator for **SDL process diagrams** (ITU-T Z.100). It runs in the browser, on a canvas window system of its own.

* **Editor:** draw the processes of a system with the standard SDL symbols; the diagram is laid out automatically.
* **Simulator:** run the system step by step; every process instance has its own window, signals fly from window to window.
* **Message Sequence Chart:** the simulation is recorded as an MSC that can be exported.
* **SDL Theory:** a short introduction to SDL with live diagrams (Help menu, F1).

The tool is opened through **index.html**. Use a web server (for example `python -m http.server` in the folder, VS Code Live Server, or the web site): the examples are read from a folder, and a browser cannot read a folder from a file opened directly from disk (file://).

---
## 2. The screen and the windows

The workspace has a menu bar and the following windows:

| Window | What it is for |
|---|---|
| **Symbols** | the palette of SDL symbols, drag them onto a diagram |
| **Project** | the processes of the system, with their initial number of instances |
| **Process … – editor** | one editor window for every process |
| **Simulator** | controls of the simulation, the environment (env) and the log |
| **Message Sequence Chart** | the MSC of the running simulation |
| **process instance windows** | open during the simulation, one for every instance |

Working with the windows:

* **move:** drag the title bar
* **resize:** drag the grip in the bottom right corner
* **collapse / expand:** the small triangle in the title bar, or double click on the title bar
* **close:** the × in the title bar (closed windows can be shown again from the **Window** menu)
* the window you click comes to the front and becomes active (blue title bar); the keyboard works on the active window
* **Window / Default arrangement:** puts every window back to its place
* **Window / Tile editors**, **Tile process instances**, **Collapse all instances**
* **Window / Debug: mouse x,y:** the small coordinate window of the original 2019 version

---
## 3. Project and processes

A **project** (an SDL system) consists of **processes**. Every process has:

* a **name** (letters, digits and _),
* a **DCL** box with its variables,
* a **start transition**,
* **states**, and in every state **inputs** (and saves) with their transitions,
* the **number of instances**, written as in SDL: `PROCESS GAME (0, 10)`
  * the first number is the **initial** number: how many instances exist when the simulation starts. 0 means: instances are only made by a **Create** symbol of another process (like GAME in the Guessing Game).
  * the second number, after the comma, is the **maximum** number of instances living at the same time. Without it there is no maximum. When the maximum is reached, a Create makes no new instance (see 5.7).

The **Project** window lists the processes as `NAME (initial, maximum)`; the process frame of the diagram shows the same.

* double click on a process: opens its editor
* **New** button: new process; **Open**: editor of the selected process
* right click or the **…** button: rename, **Instances (initial, max)…**, delete the process, rename the project. In the instances dialog write `1` (one instance, no maximum) or `0, 10` (none at the start, at most 10).

The same is in the **Process** menu (New process, Edit …, Rename …, Instances of … (initial, max)).

---
## 4. Drawing a process

The diagram is laid out automatically: you never place symbols by hand, you only say *where in the transition* a symbol goes. A process diagram shows:

* the **DCL** box and the **Start** symbol with the start transition,
* every **state** with its inputs side by side, every input with its transition below it,
* a **decision** continues straight down with its first branch, the other branches go to the right.

### 4.1 Inserting symbols

* **Drag a symbol from the Symbols window onto a symbol of the diagram:** it is inserted *after* that symbol. The symbol under the mouse is highlighted while dragging.
* **Or select a symbol in the diagram, then click a symbol in the Symbols window.**
* **Or right click a symbol:** Insert task / output / decision / create / timer.

Where the different symbols can go:

| Symbol | Drop it on |
|---|---|
| **Task, Output, Decision, Create, Timer** | any symbol of a transition (start, input, task, …, or the terminator: then it goes before it) |
| **Input, Save** | a state (new input of that state) or an input (new input next to it) |
| **State** | the background: new state; a terminator: it becomes a *nextstate* |
| **Stop** (circle with ×) | a terminator: the transition ends with stop |

A new symbol opens its text for editing at once.

### 4.2 Editing

* **double click** or **F2** (or Enter): edit the text of the selected symbol. Enter finishes, Shift+Enter is a new line (in tasks and outputs), Esc cancels.
* **Del:** delete the selected symbol. Deleting a decision keeps its first branch. Del on a nextstate turns it into stop.
* **right click** on a symbol: the menu of that symbol, for example
  * state: Add input, Add save, Edit text (rename), Delete
  * decision: Add branch
  * terminator: Nextstate / Stop, Go to state …
  * branch label (true / false / …): edit it, Delete branch (if there are more than two)
* **right click on the background:** New state, Fit to window, Zoom 100%
* **Edit / Undo (Ctrl+Z)** and **Redo (Ctrl+Y)** undo every change, also deletions.

Good to know:

* Renaming a state renames every nextstate that points to it.
* Writing the name of a state that does not exist into a nextstate creates that state.
* `-` as nextstate means: stay in the same state.

### 4.3 Moving around

* **mouse wheel:** scroll up and down; **Shift+wheel:** left and right
* **Ctrl+wheel:** zoom at the mouse
* **drag the background:** pan
* **0:** fit to window, **+ / -:** zoom

---
## 5. The text in the symbols

Names of variables, signals, states and processes are **case-insensitive** (`n` and `N` are the same). In tasks and outputs Shift+Enter makes a new line, it only matters for the look.

### 5.1 DCL – variables

The DCL box at the top of the start column declares the variables of the process. Every variable starts with 0 unless it gets an initial value:

```
n, m
credit := 100, name := 'abc'
```

Variables that get a value in a task or as an input parameter are created automatically, but reading a variable that was never declared and never set is an error.

A line starting with **synonym** declares **named constants** (SDL-88 SYNONYM) instead of variables:

```
m1, m2
synonym rock = 0, paper = 1, scissors = 2
```

* a synonym belongs to the **whole system**: every process sees it, and so does the environment, so you can type `MOVE1(rock) to Server` in the env line (rock is evaluated as a name, its value 0 is sent)
* it cannot be changed (an assignment, `++`, an input parameter with its name is a runtime error), and it cannot be a variable name in another process
* the same synonym may be declared in more processes, but only with the same value
* `'rock'` in quotes is a string, not the synonym

### 5.2 Task

Statements separated by `;` or a new line:

```
n := 0
n := n + 1;  m := n * 2
n++
n--
set(now + 5, T)
reset(T)
print('n is', n)
```

* `x := expression` (or `x = expression`): assignment
* `x++`, `x--`: increment, decrement
* `set(time, T)`, `reset(T)`: timers, see chapter 7
* a function call alone, for example `print(...)`

### 5.3 Output

```
PROMPT to player
INIT(sender, n) to offspring
MSG(count) to Receiver
WINNER to player; LOG(1) to env
```

* `SIGNAL(arguments) to receiver` – the arguments are expressions, they are evaluated when the signal is sent
* **the receiver is obligatory**, and it must give **exactly one** living receiver: a pid or the name of a process with exactly one living instance (see 7.1). Otherwise the simulation stops with a runtime error.
* several signals in one output symbol: separated by `;`

### 5.4 Input

```
CALL
INIT(player, n)
GUESS(m)
A, B
*
```

* `SIGNAL(param1, param2)`: the values of the signal are stored in these variables
* `A, B`: the same transition for several signals
* `*`: every signal that has no other input and is not saved in this state

### 5.5 Save

```
GUESS
PRODUCED, ACK
*
```

The listed signals are **kept in the queue** while the process is in this state; they are taken later, in another state. `*` saves everything that has no input here.

### 5.6 Decision

The question is an expression; a `?` at the end is allowed and ignored:

```
n = m ?
random(1, 6) ?
```

The **branch labels** (click them to edit) say which value goes where:

| Branch label | Taken when the value … |
|---|---|
| `true` / `false` (or yes / no, igen / nem) | is true / false |
| `3`, `'abc'`, `(5)` | equals it |
| `> 5`, `<= 2`, `/= 0`, `!= 0` | satisfies the comparison |
| `else` | no other branch matched |

Right click a decision: **Add branch**. If no branch matches, the simulation stops with an error.

### 5.7 Create

The name of a process: `GAME`. A new instance of it is created; in the creator `offspring` becomes the new instance, in the new one `parent` is the creator.

If the process already has its **maximum** number of living instances, no instance is created and `offspring` becomes `null` (as in SDL). A decision `offspring = null ?` can handle this; sending to `offspring` would be a runtime error.

### 5.8 Terminators

* **nextstate** (the state symbol at the end of a transition): the name of a state, or `-` for the same state
* **stop** (circle with ×): the instance terminates; sending to it later is a runtime error

---
## 6. Expressions

### 6.1 Values and operators

* **numbers:** `0`, `42`, `3.5`; **strings:** `'abc'` or `"abc"`; **booleans:** `true`, `false`; the empty pid: `null`
* **arithmetic:** `+  -  *  /`, `mod` (or `%`) and `rem`
  * `/` of two integers is an integer division: `7 / 2` is 3
  * `mod` is never negative: `-1 mod 5` is 4; `rem` keeps the sign: `-1 rem 5` is -1
  * `+` joins strings: `'Fork' + 2` is `'Fork2'`
* **comparison:** `=` or `==`, `/=` or `!=` or `<>`, `<`, `>`, `<=`, `>=` (strings are compared case-insensitively)
* **logic:** `and` (`&&`), `or`, `not` (`!`)
* **parentheses** as usual

### 6.2 Types

Types are not declared: a variable takes the type of the value it gets. The usual built-in types are used:

| Type | Values |
|---|---|
| **Integer** | `0`, `-3`, `42` |
| **Real** | `3.5`, `7 / 2.0` |
| **Boolean** | `true`, `false` |
| **Character** | a string of one character: `'a'` |
| **Charstring** | `'abc'`, `"abc"` |
| **PId** | `self`, `sender`, `GAME1`, `env`, … and `null` (no instance) |

The simulation time (`now`) and the timer delays are numbers.

### 6.3 Special names

| Name | Value |
|---|---|
| `self` | the pid of this instance |
| `sender` | the pid of the sender of the last consumed signal (`null` before the first one) |
| `parent` | the instance that created this one (`null` for the initial instances) |
| `offspring` | the instance created last by this one (`null` before the first create, or when the create was refused) |
| `now` | the current simulation time |
| `env` | the environment |

### 6.4 Functions

| Function | Result |
|---|---|
| `random(a, b)` | a random **integer** from a to b, both included |
| `random(n)` | a random integer from 1 to n |
| `abs(x)` | absolute value |
| `min(a, b, …)`, `max(a, b, …)` | smallest, largest |
| `floor(x)`, `round(x)` | rounding down, to the nearest |
| `print(…)` or `log(…)` | writes its arguments into the simulation log |

### 6.5 Using random

Every evaluation of `random` draws a new number, so the same model can behave differently in every run.

* a dice in a task: `dice := random(1, 6)`
* a random delay: `set(now + random(2, 4), T)` – the timer expires 2, 3 or 4 time units later
* a random choice in a decision: question `random(1, 2) ?` with branches `1` and `2`, or `random(1, 10) <= 3 ?` with branches `true` (30%) and `false` (70%)
* a random target: `PING to 'Server' + random(1, 3)` sends to Server1, Server2 or Server3

Random behaviour is good for showing races, but a simulation that did *not* show a problem (for example a deadlock) does not prove that the problem cannot happen – see the Dining Philosophers example.

---
## 7. Signals, receivers and time

### 7.1 Receivers – where a signal goes

Every signal has **exactly one receiver**, given after `to`. There are no channels or signal routes: the receiver is named directly, by pid or by process name.

The receiver after `to` can be

* `self`, `sender`, `parent`, `offspring`, `env`
* a variable holding a pid (for example `player`, that got `sender` earlier)
* the name of an instance: `GAME1`, `Villa3`
* the name of a process: `Server` – allowed only if it has **exactly one** living instance
* any expression giving one of these: `'Villa' + (en mod n + 1)`

Instances are named after their process with a running number: MA1, GAME1, GAME2, …

Runtime errors (the simulation stops and shows the output symbol in red):

* the output has no `to …`
* the receiver is `null` (for example `parent` of an initial instance, or `offspring` after a refused create)
* the receiver instance has already stopped
* the process named has no living instance, or more than one (then send to a pid instead, e.g. `offspring`, `sender` or a variable)
* the name is not a process, an instance or env

### 7.2 Timers

* `set(now + 5, T)` in a task: timer T expires at time now+5. Setting a running timer again restarts it.
* `reset(T)`: stops timer T (and removes an expired T that is still in the queue).
* When a timer expires, the signal **T** arrives in the instance's own queue (sender = self). Write an input `T` to handle it.

### 7.3 Time

Time is discrete and starts at 0. **It only advances when nothing else can happen:** while any instance can execute or consume a signal, `now` does not change. Then the time jumps to the next timer expiry. Sending a signal takes no time.

---
## 8. Simulation

### 8.1 Controls (Simulator window)

| Button | Key | Effect |
|---|---|---|
| **Reset** | F9 | back to the start: the initial instances, empty queues, time 0 |
| **Step** | F10 | one symbol |
| **Transition** | Shift+F10 | a whole transition |
| **Run / Pause** | F8 | steps continuously |
| **Slower / Faster** | | the delay between steps while running |

The status line shows the time, the number of steps and the state of the simulation (paused, running, idle, ERROR, DEADLOCK?).

### 8.2 The environment (env)

The system gets signals from outside through the **env:** line:

```
CALL to MA
GUESS(3) to GAME1
PRODUCED to Sender
```

* type the signal and press **Enter** (or **Send**); the line stays open for the next one
* the receiver is obligatory here, too, with the same rules (chapter 7.1)
* **▾** next to Send: the signals sent before, and suggestions for the signals the instances accept now
* the green line **accepts now →** shows which instance accepts which signal in its current state
* signals sent to `env` appear in the log (env ← …)

The instance windows appear when you first press Step / Run or send a signal.

### 8.3 Process instance windows

One window for every instance (`GAME1 : GAME`):

* the top shows the **state**, `sender`, `parent`, `offspring`, the **variables** and the **queue** (purple items are expired timers)
* the diagram highlights the **current state** (green) and the **symbol being executed** (yellow)
* a stopped instance is marked as stopped; an error is shown in red on the symbol that caused it
* **Simulation / Signal animation:** every signal flies as a small envelope from the sender's output symbol to the receiver's queue

### 8.4 What happens in one step

* An instance in a state takes the **first signal of its queue that is not saved**:
  * if the state has an input for it, the transition starts (the parameters get the values, `sender` is set),
  * otherwise the signal is **discarded** (implicit consumption, it appears in the log).
* A transition is executed symbol by symbol up to its terminator; other instances only continue after it.
* The instances take turns (round robin).
* If nothing can happen, the time advances to the next timer. If there is no timer either, the system waits for the environment (idle).

### 8.5 The log and its messages

| Message | Meaning |
|---|---|
| env → / env ← | a signal from / to the environment |
| X created Y | Create |
| discarded … in state … | the state had no input for the signal (and did not save it) |
| create … refused | the process already had its maximum number of instances; offspring = null |
| timer … expired | a timer signal arrived |
| ERROR … | the simulation stopped, e.g. undefined variable, no decision branch, no or more than one receiver, stopped or null receiver |
| DEADLOCK? … | nothing can move, only saved signals wait in the queues |

After an error correct the model and press **Reset**.

### 8.6 Random simulation

**Simulation / Random simulation** lets the environment play at random – good for testing a model without typing signals, and for finding errors and deadlocks.

* The simulation runs step by step (with the Run delay). Whenever the system has nothing to do by itself – no transition is running and no queue holds a signal that could be consumed – the environment sends **one signal chosen at random** from the signals that can be consumed now: the inputs of the current states of the living instances (the **accepts now →** line).
* By default only the **signals of the environment** are used: the ones that no process sends to another process and that are not timers (`GUESS`, `CALL`, `COIN(v)`, …). With **All signals** pressed the environment may also send internal signals (e.g. `ACK`), which is a rough test of how robust the processes are.
* **Parameters** get values written in the receiving process: mostly the answers of a decision that tests the parameter (`mine ?` → `'rock'`, `'paper'`, `'scissors'`), otherwise one of its numbers or 'strings' (e.g. `10`, `50`, `100`), a value sent before, or a random number between the smallest and the largest such number (1..10 if there is none). The synonyms of the receiver are sent by name (`MOVE1(rock)`).
* If timers are pending, it decides at random whether to send a signal or to let the time pass to the next timer, so signals also arrive before a timeout.
* It **stops** on an **ERROR**, a **DEADLOCK**, or when nothing can be sent and nothing can happen (e.g. every instance stopped). The model stays as it is, so you can look at the instance windows and the MSC. **Resume** then starts again from Reset.

The small **Random simulation** window: **Suspend**, **Resume**, **Slower**, **Faster**, **All signals**, **Quit** (or close the window); its status line shows the steps, the number of signals sent and the delay, and the last signal sent. **Window / Tile process instances** puts it in the left column under the Simulator.

A random run that found no error does not prove that there is none (chapter 6, Dining Philosophers).

---
## 9. Message Sequence Chart

The MSC window draws the simulation as it goes: a lifeline for env and for every instance, arrows for the signals with their values, dashed arrows for Create, × for Stop, states on the lifelines, and lines for the time steps.

* **States:** show / hide the states on the lifelines
* **Follow:** scroll with the simulation (scrolling up switches it off)
* **Export…** (also in the File menu): saves the MSC as text for **sequencediagram.org**
* drag or scroll the chart to look around

---
## 10. Panels – the simulation in other windows, browsers and machines

A **panel** is a separate web page with its own windows and controls that joins a running simulation: it sees every event (internal signals too, with sender and receiver), and it can send signals as the environment. Panels may run in another tab, in another browser, or on another machine over the network, so several things can be followed at the same time.

### 10.1 Connecting

1. **Simulation / Panels (link)…** opens the *Panels (link)* window and joins the **room** (default `sdl`). Panels in the same room belong to this simulation.
2. **Open a panel** with its button: it opens in a new browser window, in the same room.
3. A signal from a panel goes to the simulation like one typed in the env line (the log shows `panel <name>: …`), and with **Run on panel signals** pressed it starts Run.

**Tabs of the same browser** talk directly, nothing else is needed. **Other browsers or machines** need the **hub**, a small server in the repository (Node.js, no packages):

```
node tools/hub.js            (port 8088;  node tools/hub.js 9000  for another one)
```

Open the tool from the hub (`http://localhost:8088/`, or `http://<the machine's address>:8088/` from another machine), and the panels from the *Panels (link)* window or from `http://…:8088/panels/`. The pages find the hub by themselves (it serves them); another hub can be given in the *Hub* field or with `?hub=ws://host:port/bus` in the address, the room with `?room=name`. The tool opened with `?room=name` joins the room at once. Behind an https server (reverse proxy) the pages use `wss://`.

### 10.2 The panels

| Panel | |
|---|---|
| **MSC viewer** (`panels/msc.html`) | the Message Sequence Chart of the running simulation in its own window: every signal with sender and receiver, create, state changes, timeouts, stop; a viewer opened later gets the whole story so far |
| **Env console** (`panels/console.html`) | works with **any** system: a button for each signal the environment can send now (a signal with parameters fills the line below), a line for any signal, and the signals the environment sends and gets |
| **Rock paper scissors** (`panels/rps.html?player=1`) | a player's console for example 16: Player 1 / Player 2, Join, Quit, the three moves as big buttons, the result of the round with both moves, the score, the final score; **Another player…** opens the other console |
| **Guessing game** (`panels/guess.html`) | a player's console for examples 01 and 07: Call in, the prompt of the game, the number buttons, the result, won/lost; several consoles can play at the same time, each takes its own game |

### 10.3 Writing a panel

A panel is an HTML page with a canvas, the window system of the tool (`js/windows.js`, `js/mouse.js`, `js/expr.js`), the bus (`js/bus.js`) and `panels/panel.js`. A minimal one, a lamp for example 08 (light switch):

```
Panel.start("Lamp",{name:"lamp"});
const win=Panel.window("Lamp",300,260);
let on=false;
Panel.onReset(()=>{ on=false; });
Panel.signals({to:"env"},ev=>{ if (ev.name==="LIGHT_ON") on=true; if (ev.name==="LIGHT_OFF") on=false; });
win.push(new BigText(()=>on?"ON":"off",8,40,280,60,{size:40}));
win.push(new Button("Push",8,110,0,30,()=>Panel.send("PUSH to Lamp")));
```

`Panel.onEvent(ev => …)` gets every event, `Panel.signals({name, from, to}, …)` the signals (the filter may use regular expressions), `Panel.send(text)` sends from the environment, `Panel.system` describes the model (processes, their inputs, synonyms), `Panel.accepts` lists what the environment can send now. The events of the past arrive again when a panel connects, so the panel's state is best computed from the events only.

### 10.4 The messages

Every message is a JSON object `{t, from, role, name, id, …}`; the hub passes each one to every other client in the room, BroadcastChannel does the same inside one browser.

| t | from | content |
|---|---|---|
| `hello`, `here`, `bye` | everybody | a client comes, answers, leaves |
| `system` | simulator | `system: {project, processes: [{name, init, max, states, inputs}], synonyms, envSignals}` |
| `sync` | simulator | to a newcomer: `system`, `trace` (the events so far), `accepts` |
| `ev` | simulator | `ev`: one event – `create {pid, proc, parent}`, `signal {from, to, name, args}`, `consume`, `discard`, `state {pid, from, to}`, `stop`, `timeout`, `set`, `time`, `log`, `error`, `reset`; each with `time` and `seq` |
| `accepts` | simulator | `list: [{pid, proc, name, params}]` – the environment's signals that can be consumed now |
| `send` | panel | `text: "GUESS(5) to GAME1"` – a signal from the environment |
| `senderror` | simulator | `to, text, error` – it could not be sent |

Planned: processes of one system simulated in different browsers or machines – each simulator takes some processes, and a signal to a process of another simulator travels as a message.

---
## 11. Files and examples

* **File / Save (Ctrl+S):** downloads the project as `Name.sdl.json`
* **File / Open… (Ctrl+O):** opens a `.sdl.json` file
* **File / New project:** an empty project
* The current project is also kept in the browser: after closing and opening the tool it is still there.

### 11.1 The examples folder

Every `*.sdl.json` file in the **examples/** folder appears in the File menu as *Example: name* (ordered by file name, the menu shows the name of the project).

* **Add an example:** File / Save, copy the file into `examples/`, then run `node tools/examples-index.js` (it writes `examples/index.json`, the list that the tool reads). With a web server that shows folder listings, **File / Reload examples** finds a new file even without this.
* **Hide an example** (for example during an exam): take the file out of the folder. A file listed in index.json but missing is simply left out of the menu. The tool keeps the last project in the browser: start a **New project** before the exam if that was one of the hidden examples.

Examples that come with the tool:

| File | What it shows |
|---|---|
| 01-guessing-game | create, offspring / parent / sender, decision, stop |
| 02-ping-pong | save, sending to a process by name |
| 03-handshake | the simplest client–server exchange |
| 04-semaphore | timers (set / reset), decision with mod |
| 05-dining-philosophers-deadlock | a self-signal loop, pid expressions, save, random times, deadlock |
| 06-dining-philosophers-fixed | the same with the classic fix |
| 07-GuessingGame_Losers_atGuess_30sec | a game timer (30 time units), asking the parent for data (REQ / RESP), counting the losers |
| 08-light-switch | the simplest state machine: two states, one input, a reply to the sender |
| 09-vending-machine | variables, a signal with a parameter, nested decisions |
| 10-watchdog-timer | a timer: set, restart, reset, and the timeout signal |
| 11-traffic-light | a cycle driven by a timer, save (a button press waits for green) |
| 12-counter-server | one server and several clients, replying to sender, stop |
| 13-ball-game | create, offspring / parent, pids in variables, deciding on a pid, maximum instances |
| 14-pacman-blinky | the Pac-Man ghost of the FSM examples: internal timers instead of external events, a variable and a decision instead of guards |
| 15-pacman-blinky-states | the same with separate states instead of the variable (compare with 14) |
| 16-rock-paper-scissors | one Server lets two players in (`JOIN` → `JOINED(1)`, `JOINED(2)`) and judges rounds until a `QUIT` (→ `SCORE`); moves: `MOVE1(rock)` / `MOVE2(paper)` … – rock, paper, scissors are **synonyms** (0, 1, 2); player 2's move is **saved** until player 1's arrives; the winner: `(m1 - m2 + 3) mod 3` |

---
## 12. Keyboard

| Key | Effect |
|---|---|
| F1 | SDL Theory |
| Shift+F1 | this manual |
| Ctrl+Z / Ctrl+Y | undo / redo |
| Ctrl+S / Ctrl+O | save / open |
| F2 or Enter | edit the selected symbol |
| Del | delete the selected symbol |
| 0, +, - | fit to window, zoom in, zoom out (in a diagram) |
| F9 / F10 / Shift+F10 / F8 | reset / step / transition / run–pause |
| Esc | close a menu, cancel editing |
| PgUp, PgDn, Home, End | scroll the theory and the manual |

---
## 13. Not supported (yet)

Join / label connectors, procedures, formal parameters (FPAR), continuous signals, enabling conditions, signal and data type declarations, and the exhaustive deadlock search (state space exploration).

System and block diagrams with channels and signal routes are left out on purpose: every signal names its single receiver directly (chapter 7.1).
