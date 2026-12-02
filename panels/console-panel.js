// SDL panel: environment console – works with any SDL system, nothing to program
//  * a button for every signal the environment can send now (the inputs of the current states,
//    only the environment's own signals); a signal with parameters fills the line below
//  * a line for any signal:  NAME(args) to PROCESS
//  * the signals the environment gets and sends
"use strict";

Panel.start("SDL – environment console",{name:"Env console"});
const win=Panel.window("Environment console",760,560);
const status=Panel.statusLabel(win,8,6,600);
win.push(new Label("Can send now:",8,30,120,20,{font:THEME.fontBold}));
const box=win.push(new Area(8,52,600,60));          // the signal buttons
win.push(new Label("Signal:",8,0,60,22,{font:THEME.fontBold}));
const line=win.push(new TextField("",70,0,400,22,{placeholder:"NAME(args) to Process   – Enter sends",keepAfterEnter:true,onEnter:v=>sendLine(v)}));
const sendBtn=win.push(new Button("Send",0,0,60,22,()=>sendLine(line.value)));
const logLabel=win.push(new Label("Signals of the environment:",8,0,300,20,{font:THEME.fontBold}));
const log=[];
const list=win.push(new ListView(8,0,600,200,{items:()=>log,stickBottom:true,font:THEME.fontMono}));
const labels=win.clientArea.children.filter(ch=>ch instanceof Label);

function sendLine(v) {
	v=String(v||"").trim(); if (!v) return;
	if (Panel.send(v)) line.value="";
	invalidate();
}
function addLog(text,color) { log.push({text,color}); if (log.length>1000) log.splice(0,200); }

let shown="";
function rebuild() {
	const list=Panel.accepts||[];
	const key=JSON.stringify(list);
	if (key===shown && box.children.length) return;
	shown=key;
	box.children.slice().forEach(ch=>box.remove(ch));
	let x=0, y=0;
	if (!list.length) box.push(new Label(Panel.connected()?"nothing – the system is busy or waits for nobody outside":"(no simulator connected)",0,0,500,22,{color:THEME.textDim}));
	list.forEach(a=>{
		const cap=a.name+(a.params.length?"("+a.params.join(", ")+")":"")+"  → "+a.pid;
		const w=Math.ceil(c.measure(cap,THEME.font))+22;
		if (x>0 && x+w>box.w) { x=0; y+=28; }
		box.push(new Button(cap,x,y,w,24,()=>{
			if (a.params.length) { line.value=a.name+"("+a.params.map(()=>"").join(", ")+") to "+a.pid; line.edit(); }
			else Panel.send(a.name+" to "+a.pid);
		},{tooltip:a.params.length?"Fill in the parameters in the line below":"Send it"}));
		x+=w+6;
	});
	box.h=y+28;
	layout();
}
function layout() {
	const ca=win.clientArea, W=ca.w-16;
	status.w=W;
	if (box.w!==W) { box.w=W; shown=""; rebuild(); return; }
	let y=box.y+box.h+8;
	labels[2].y=y; line.y=y; line.w=Math.max(120,W-62-70+8); sendBtn.x=line.x+line.w+6; sendBtn.y=y;
	y+=32;
	logLabel.y=y; y+=22;
	list.y=y; list.w=W; list.h=Math.max(40,ca.h-y-8);
	invalidate();
}
win.onLayout=()=>layout();
layout();

Panel.onSystem(s=>{ win.title="Environment console – "+(s.project||"SDL")+"   (room "+Panel.bus.room+")"; });
Panel.onReset(()=>{ log.length=0; });
Panel.onEvent(ev=>{
	const t="["+Expr.toText(ev.time)+"] ";
	if (ev.type==="signal" && ev.to==="env") addLog(t+"env ← "+ev.name+argText(ev.args)+"   from "+ev.from,"#1f4f8a");
	else if (ev.type==="signal" && ev.from==="env") addLog(t+"env → "+ev.name+argText(ev.args)+"   to "+ev.to,"#7a3d00");
	else if (ev.type==="error") addLog(t+"ERROR"+(ev.pid?" in "+ev.pid:"")+": "+ev.text,"#c01818");
	else if (ev.type==="reset") addLog("simulation reset",THEME.textDim);
});
Panel.onError(m=>addLog("✗ "+m.text+" – "+m.error,"#c01818"));
function argText(a) { return a && a.length ? "("+a.map(v=>Expr.toText(v)).join(", ")+")" : ""; }
// the buttons follow what the simulator says can be sent
setInterval(rebuild,250);
rebuild();
