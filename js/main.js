// SDL Design Tool - main: workspace, menus, startup
// 2019-2026 Peter Csurgay
"use strict";

initCanvas("mycanvas");
installInput();
var workspace=WM.init("SDL-88 Design Tool – Workspace – 2019-2026 Peter Csurgay");
var sdlLogo=new Image();
sdlLogo.src="images.png";

/* ---------------- windows ---------------- */
var shapeBar=new ShapeBar(8,8);
workspace.push(shapeBar);
var projectWindow=new ProjectWindow(new Rect(8,shapeBar.h+16,130,220));
workspace.push(projectWindow);
var simWindow=new SimWindow(new Rect(800,8,440,330));
workspace.push(simWindow);
var mscWindow=new MscWindow(new Rect(800,346,440,380));
workspace.push(mscWindow);

// the 2019 debug window: mouse x,y
var xyWindow=new Window("x,y",new Rect(300,300,120,60),CLOSABLE,NOTRESIZABLE);
xyWindow.push(new Label(()=>WM.mouse.x+", "+WM.mouse.y,8,8,100,20,{font:THEME.fontMono}));
xyWindow.visible=false;
workspace.push(xyWindow);
WM.allEvents.push(()=>{ if (xyWindow.visible) invalidate(); });

/* ---------------- menus ---------------- */
var mainmenu=new MenuBar();
workspace.addMenu(mainmenu);

var filemenu=mainmenu.addMenu("File");
// built every time the menu opens: the examples come from the examples/ folder
filemenu.build=(m)=>{
	m.add("New project",()=>WM.confirm("New project","Discard the current project and start a new one?",()=>{
		loadProject({format:"sdl-tool/1",name:"Untitled",processes:[]});
		const p=Model.edit("newproc",()=>Model.newProcess("Process"));
		Editors.open(p);
	}));
	m.add("Open…",()=>openFile(),{key:"Ctrl+O"});
	m.add("Save",()=>saveFile(),{key:"Ctrl+S"});
	m.add("-");
	if (!Examples.loaded) m.add("Examples: loading…",null,{enabled:()=>false});
	else if (!Examples.list.length) m.add("Examples: "+Examples.error,null,{enabled:()=>false});
	else Examples.list.forEach(ex=>m.add("Example: "+ex.name,()=>{
		try { loadProject(Examples.make(ex)); } catch(e) { WM.message("Example",ex.file+":\n"+e.message); }
	}));
	m.add("Reload examples",()=>{ Examples.loaded=false; Examples.load().then(()=>invalidate()); });
	m.add("-");
	m.add("Export MSC (sequencediagram.org)…",()=>exportMsc());
};

var editmenu=mainmenu.addMenu("Edit");
editmenu.add("Undo",()=>Model.undo(),{key:"Ctrl+Z",enabled:()=>Model.undoStack.length>0});
editmenu.add("Redo",()=>Model.redo(),{key:"Ctrl+Y",enabled:()=>Model.redoStack.length>0});
editmenu.add("-");
editmenu.add("Edit text",()=>{ const v=WM.lastView, it=v&&v.selectedItem(); if (it) v.editItem(it); },{key:"F2",enabled:()=>!!(WM.lastView&&WM.lastView.selectedItem())});
editmenu.add("Delete",()=>{ const v=WM.lastView, it=v&&v.selectedItem(); if (it) v.deleteItem(it); },{key:"Del",enabled:()=>!!(WM.lastView&&WM.lastView.selectedItem())});
editmenu.add("New state",()=>{ if (WM.lastView) WM.lastView.applySymbol("state",null); },{enabled:()=>!!WM.lastView});

var processmenu=mainmenu.addMenu("Process");
processmenu.build=(m)=>{
	m.add("New process…",()=>newProcessDialog());
	m.add("-");
	Model.project.processes.forEach(p=>m.add("Edit "+p.name,()=>Editors.open(p)));
	const cur=WM.lastView && WM.lastView.proc();
	if (cur) {
		m.add("-");
		m.add("Rename "+cur.name+"…",()=>renameProcessDialog(cur));
		m.add("Instances of "+cur.name+" (initial, max)…",()=>initDialog(cur));
	}
};

var simmenu=mainmenu.addMenu("Simulation");
simmenu.add("Reset",()=>SimCtl.reset(),{key:"F9"});
simmenu.add("Step",()=>SimCtl.step(),{key:"F10"});
simmenu.add("Step transition",()=>SimCtl.stepTransition(),{key:"Shift+F10"});
simmenu.add("Run / Pause",()=>SimCtl.run(),{key:"F8",checked:()=>SimCtl.running});
simmenu.add("Slower",()=>SimCtl.slower());
simmenu.add("Faster",()=>SimCtl.faster());
simmenu.add("Random simulation",()=>RandomSim.start(),{checked:()=>RandomSim.on});
simmenu.add("Panels (link)…",()=>SimLink.openWindow(),{checked:()=>SimLink.connected()});
simmenu.add("-");
simmenu.add("Send signal from env…",()=>{ simWindow.show(); simWindow.envField.edit(); });
simmenu.add("Signal animation",()=>{ SimAnim.enabled=!SimAnim.enabled; },{checked:()=>SimAnim.enabled});

var windowmenu=mainmenu.addMenu("Window");
windowmenu.build=(m)=>{
	m.add("Default arrangement",()=>arrangeDefault());
	m.add("Tile editors",()=>tileEditors());
	m.add("Tile process instances",()=>tileInstances(),{enabled:()=>SimCtl.windows.size>0});
	m.add("Collapse all instances",()=>SimCtl.windows.forEach(w=>{ if (!w.collapsed) w.toggleCollapse(); }));
	m.add("-");
	WM.windows().filter(w=>w!==xyWindow && !(w instanceof InstanceWindow)).forEach(w=>{
		const t=typeof w.title==="function"?w.title():w.title;
		m.add(t,()=>w.show(),{checked:()=>w.visible});
	});
	if (SimCtl.windows.size) {
		m.add("-");
		SimCtl.windows.forEach(w=>m.add(w.title(),()=>w.show(),{checked:()=>w.visible}));
	}
	m.add("-");
	m.add("Debug: mouse x,y",()=>{ if (xyWindow.visible) xyWindow.close(); else xyWindow.show(); },{checked:()=>xyWindow.visible});
};

var helpmenu=mainmenu.addMenu("Help");
helpmenu.add("SDL Theory (English)…",()=>showTheory("en"),{key:"F1",checked:()=>!!(theoryWindow&&theoryWindow.visible&&theoryWindow.view.lang==="en")});
helpmenu.add("SDL elmélet (magyar)…",()=>showTheory("hu"),{checked:()=>!!(theoryWindow&&theoryWindow.visible&&theoryWindow.view.lang==="hu")});
helpmenu.add("-");
helpmenu.add("User manual (English)…",()=>showManual("en"),{key:"Shift+F1",checked:()=>!!(manualWindow&&manualWindow.visible&&manualWindow.view.lang==="en")});
helpmenu.add("Használati útmutató (magyar)…",()=>showManual("hu"),{checked:()=>!!(manualWindow&&manualWindow.visible&&manualWindow.view.lang==="hu")});
helpmenu.add("-");
helpmenu.add("About…",()=>WM.message("About","SDL-88 Design Tool\nEditor and simulator for SDL process diagrams.\nPure canvas window system.\n\n2019-2026 Peter Csurgay"));

/* ---------------- keys ---------------- */
WM.addKey("z",()=>Model.undo(),true);
WM.addKey("y",()=>Model.redo(),true);
WM.addKey("z",()=>Model.redo(),true,true);
WM.addKey("s",()=>saveFile(),true);
WM.addKey("o",()=>openFile(),true);
WM.addKey("F8",()=>SimCtl.run());
WM.addKey("F1",()=>showTheory());
WM.addKey("F1",()=>showManual(),false,true);
WM.addKey("F9",()=>SimCtl.reset());
WM.addKey("F10",()=>SimCtl.step());
WM.addKey("F10",()=>SimCtl.stepTransition(),false,true);

/* ---------------- files ---------------- */
function loadProject(p) {
	if (RandomSim.on) RandomSim.quit();
	Editors.all().forEach(w=>w.close());
	Model.load(p);
	Model.project.processes.forEach(pr=>Editors.open(pr));
	arrangeDefault();
}
function saveFile() {
	WM.commitEdit();
	download((Model.project.name||"project").replace(/\W+/g,"_")+".sdl.json",Model.toJSON());
}
function openFile() {
	const inp=document.createElement("input");
	inp.type="file"; inp.accept=".json,.sdl,application/json";
	inp.onchange=()=>{
		const f=inp.files[0]; if (!f) return;
		f.text().then(t=>{
			try { loadProject(Model.fromJSON(t)); }
			catch(e) { WM.message("Open","Cannot open "+f.name+":\n"+e.message); }
		});
	};
	inp.click();
}

/* ---------------- window arrangement ---------------- */
// put the side columns to the edges of the current workspace (after the browser window was resized)
function dockSideColumns() {
	const ca=workspace.clientArea, W=ca.w, H=ca.h;
	if (shapeBar.visible) shapeBar.moveTo(8,8);
	if (projectWindow.visible && !projectWindow.collapsed) {
		projectWindow.moveTo(8,shapeBar.visible?shapeBar.h+16:8);
		projectWindow.setSize(130,Math.max(150,H-projectWindow.y-8));
	}
	const right=[simWindow,mscWindow].filter(w=>w.visible);
	if (!right.length) return 0;
	const R=Math.max(360,Math.min(Math.max(simWindow.w,mscWindow.w),Math.round(W*0.4)));
	let y=8;
	right.forEach((w,i)=>{
		const last=i===right.length-1;
		const h=last ? H-y-8 : Math.min(w.collapsed?ddhead:w.h,Math.round(H*0.6));
		w.moveTo(W-R-8,y);
		if (!w.collapsed) w.setSize(R,Math.max(w.minH,h)); else w.w=R;
		y+=w.h+8;
	});
	return R;
}
// try every columns x rows grid: the one whose smallest window side is the largest wins
// (equal: the larger area) - so windows go side by side AND under each other as needed
function bestGrid(n,AW,AH,gap=8) {
	let best=null;
	for (let cols=1;cols<=n;cols++) {
		const rows=Math.ceil(n/cols);
		if ((rows-1)*cols>=n) continue;                       // would leave a whole row empty
		const cw=(AW-(cols-1)*gap)/cols, ch=(AH-(rows-1)*gap)/rows;
		const score=Math.min(cw,ch), area=cw*ch;
		if (!best || score>best.score+0.5 || (Math.abs(score-best.score)<=0.5 && area>best.area)) best={cols,rows,score,area};
	}
	return best;
}
// editing layout: Symbols + Project on the left, Simulator + MSC on the right, editors tiled between
function tileEditors() {
	[shapeBar,projectWindow,simWindow,mscWindow].forEach(w=>{ if (!w.visible) w.visible=true; if (w.collapsed) w.toggleCollapse(); });
	const R=Math.max(360,Math.min(480,Math.round(workspace.clientArea.w*0.3)));
	simWindow.w=R; mscWindow.w=R;                              // the usual width of the right column
	tileWindows(Editors.all());
	[mscWindow,simWindow,projectWindow,shapeBar].forEach(w=>w.father.bringFwd(w));   // above the instance windows
}
// simulation layout: only what is needed - the Simulator (and the Project list) in a left column,
// whose width is chosen so that the process instance windows are as large as possible
function tileInstances() {
	WM.commitEdit();
	const list=[...SimCtl.windows.values()].filter(w=>w.visible);
	if (!list.length) return;
	shapeBar.visible=false; mscWindow.visible=false;
	Editors.all().forEach(w=>{ w.visible=false; });          // Tile editors brings them back
	const ca=workspace.clientArea, W=ca.w, H=ca.h;
	const rnd=RandomSim.win && RandomSim.win.father ? RandomSim.win : null;
	const minL=Math.max(simWindow.minW,rnd?rnd.w:0);
	let L=minL, bestScore=-1;
	for (let w=minL; w<=Math.max(minL,Math.min(560,Math.round(W*0.4))); w+=10) {
		const sc=bestGrid(list.length,W-w-24,H-16).score;
		if (sc>bestScore+1) { bestScore=sc; L=w; }
		else if (sc>=bestScore-1) L=w;                // (almost) the same for the instances: a wider Simulator
	}
	const projH=projectWindow.visible ? Math.min(180,Math.max(projectWindow.minH,32+Model.project.processes.length*18+40)) : 0;
	if (simWindow.collapsed) simWindow.toggleCollapse();
	simWindow.visible=true;
	const rndH=rnd ? rnd.h+8 : 0;
	simWindow.moveTo(8,8); simWindow.setSize(L,H-16-(projH?projH+8:0)-rndH);
	if (rnd) { rnd.visible=true; rnd.moveTo(8,8+simWindow.h+8); rnd.setSize(L,rnd.h); }
	if (projH) { if (projectWindow.collapsed) projectWindow.toggleCollapse(); projectWindow.moveTo(8,H-8-projH); projectWindow.setSize(L,projH); }
	tileWindows(list,L+16,8,W-8,H-8);
	if (projH) projectWindow.activate();
	simWindow.activate();
	if (rnd) rnd.activate();
}
function tileWindows(list,x0,y0,x1,y1) {
	const ca=workspace.clientArea;
	if (x0===undefined) {
		// everything between the palette column and the simulator column, in the current window size
		const R=dockSideColumns();
		x0=(shapeBar.visible||projectWindow.visible)?148:8; y0=8; y1=ca.h-8;
		x1=R ? ca.w-R-16 : ca.w-8;
	}
	const n=list.length; if (!n) return;
	const gap=8, AW=x1-x0, AH=y1-y0;
	const best=bestGrid(n,AW,AH,gap);
	const {cols,rows}=best;
	const h=Math.floor((AH-(rows-1)*gap)/rows);
	list.forEach((win,i)=>{
		const r=Math.floor(i/cols), k=i%cols;
		// a last row that is not full is spread over the whole width
		const inRow=r===rows-1 ? n-r*cols : cols;
		const w=Math.floor((AW-(inRow-1)*gap)/inRow);
		win.visible=true;
		if (win.collapsed) win.toggleCollapse();
		win.moveTo(x0+k*(w+gap),y0+r*(h+gap));
		win.setSize(w,h);
		win.activate();
	});
	list.forEach(win=>{ if (win.view && win.view.fit) win.view.fit(); });
}
function arrangeDefault() {
	const ca=workspace.clientArea;
	const W=ca.w, H=ca.h;
	shapeBar.show(); shapeBar.moveTo(8,8);
	projectWindow.show(); projectWindow.moveTo(8,shapeBar.h+16);
	projectWindow.setSize(130,Math.max(150,H-shapeBar.h-24));
	const R=Math.max(360,Math.min(480,Math.round(W*0.3)));
	simWindow.show(); simWindow.moveTo(W-R-8,8); simWindow.setSize(R,Math.round(H*0.42));
	mscWindow.show(); mscWindow.moveTo(W-R-8,simWindow.h+16); mscWindow.setSize(R,H-simWindow.h-24);
	tileWindows(Editors.all(),148,8,W-R-16,H-8);
}

/* ---------------- start ---------------- */
Model.listeners.push((what)=>{
	if (["load","undo","redo","error"].includes(what)) { Editors.closeMissing(); if (SimCtl.sim) SimCtl.reset(); }
	invalidate();
});
(function start() {
	let p=null;
	try { const s=localStorage.getItem("sdl-tool-project"); if (s) p=Model.fromJSON(s); } catch(e) { p=null; }
	Model.load(p||{format:"sdl-tool/1",name:"Untitled",processes:[]});
	SimCtl.init();
	SimCtl.win=simWindow; SimCtl.msc=mscWindow;
	Model.project.processes.forEach(pr=>Editors.open(pr));
	arrangeDefault();
	SimCtl.reset();
	projectWindow.activate();
	// first start (nothing saved in the browser): open the first example of examples/
	// opened with ?room=… (e.g. from the hub): join the room of the panels at once
	if (new URLSearchParams(location.search).get("room")) SimLink.start();
	Examples.load().then(()=>{
		if (!p && !Model.project.processes.length && Examples.list.length) loadProject(Examples.make(Examples.list[0]));
		invalidate();
	});
})();
