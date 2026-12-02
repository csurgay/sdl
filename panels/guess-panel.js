// SDL panel: a player's console for the guessing game (examples 01 and 07)
//   CALL to MA (CALLIN in example 07) – MA creates a GAME for the player
//   GAMEn: PROMPT to the player – the console takes that game
//   GUESS(m) to GAMEn – WINNER / LOSER from GAMEn
// Several consoles may play at the same time (other browsers, other machines): each one
// claims the game whose PROMPT it takes, so two consoles never take the same game.
"use strict";

Panel.start("SDL – guessing game",{name:"Guessing player"});
const win=Panel.window("Guessing game",640,520);

const P={ waiting:false, game:null, prompted:false, guessed:null, result:null, won:0, lost:0, history:[] };
const prompts=[];                 // GAME pids that sent a PROMPT and have no result yet
const claimed=new Map();          // GAME pid -> clientId of the console that took it
const ended=new Set();            // games with a result

function callSignal() {
	// the signal MA waits for: CALL (example 01) or CALLIN (example 07)
	const ma=Panel.system && Panel.system.processes.find(p=>/^ma$/i.test(p.name));
	const s=ma && ma.inputs.find(i=>/^call/i.test(i));
	return (s||"CALL")+" to "+(ma?ma.name:"MA");
}
function callIn() {
	if (!Panel.send(callSignal())) return;
	P.waiting=true; P.game=null; P.prompted=false; P.guessed=null; P.result=null;
	setTimeout(takeGame,0);
	invalidate();
}
// take the first prompt nobody has taken
function takeGame() {
	if (!P.waiting || P.game) return;
	const g=prompts.find(g=>!claimed.has(g) && !ended.has(g));
	if (!g) return;
	claimed.set(g,Panel.bus.clientId);
	Panel.bus.send({t:"claim",game:g});
	P.game=g; P.waiting=false; P.prompted=true;
	invalidate();
}
// two consoles took the same game at the same time: the smaller id keeps it
Panel.bus.on(m=>{
	if (m.t!=="claim") return;
	const holder=claimed.get(m.game);
	if (!holder || m.from<holder) {
		claimed.set(m.game,m.from);
		if (P.game===m.game && m.from!==Panel.bus.clientId) { P.game=null; P.prompted=false; P.waiting=true; setTimeout(takeGame,0); }
	}
	invalidate();
});
function guess(m) {
	if (!P.game || P.guessed!==null) return;
	if (Panel.send("GUESS("+m+") to "+P.game)) { P.guessed=m; invalidate(); }
}

Panel.onReset(()=>{ prompts.length=0; claimed.clear(); ended.clear(); Object.assign(P,{waiting:false,game:null,prompted:false,guessed:null,result:null}); });
Panel.signals({to:"env"},(ev)=>{
	const n=ev.name.toUpperCase();
	if (n==="PROMPT") { if (!prompts.includes(ev.from)) prompts.push(ev.from); takeGame(); }
	else if (n==="WINNER" || n==="LOSER") {
		ended.add(ev.from);
		const i=prompts.indexOf(ev.from); if (i>=0) prompts.splice(i,1);
		if (ev.from===P.game) {
			P.result=n; if (n==="WINNER") P.won++; else P.lost++;
			P.history.push({game:P.game,guess:P.guessed,result:n});
		}
	}
});
Panel.onEvent(ev=>{ if (ev.type==="stop" && ev.pid===P.game && !P.result) { P.result="STOPPED"; } });

/* ---------- the window ---------- */
const status=Panel.statusLabel(win,8,6,600);
const call=win.push(new Button("Call in",8,30,120,30,()=>callIn(),{enabled:()=>Panel.connected() && !P.waiting && (!P.game || !!P.result),tooltip:"Call the game master: a new game for you"}));
const head=win.push(new BigText(()=>{
	if (!Panel.connected()) return "Waiting for the simulator…";
	if (P.waiting) return "Calling… waiting for a game";
	if (!P.game) return "Press Call in";
	if (P.result==="WINNER") return "You won! ("+P.guessed+")";
	if (P.result==="LOSER") return P.guessed===null?"Too late – you lost":"Wrong guess ("+P.guessed+") – you lost";
	if (P.result) return P.game+" stopped";
	if (P.guessed!==null) return "You guessed "+P.guessed+"…";
	return P.game+": guess a number!";
},8,70,600,50,{size:26,color:()=>P.result==="WINNER"?"#2c6e2c":P.result?"#c01818":P.game&&P.guessed===null?"#1f4f8a":"#3a4048"}));

// number buttons 1..10 and a field for any value
const canGuess=()=>Panel.connected() && !!P.game && P.guessed===null && !P.result;
const keys=[];
for (let k=1;k<=10;k++) keys.push(win.push(new PictureButton(String(k),0,0,56,56,()=>{},()=>guess(k),{enabled:canGuess,tooltip:"GUESS("+k+")"})));
keys.forEach((b,k)=>{ b.drawPic=(x,y,w,h)=>c.fitText(String(k+1),x+w/2,y+h/2+1,w,"center","#1f4f8a","bold 22px Arial, Helvetica, sans-serif"); b.caption=""; });
const other=win.push(new Label("Other:",0,0,50,24,{font:THEME.fontBold}));
const field=win.push(new TextField("",0,0,90,24,{placeholder:"number",onEnter:v=>{ const t=v.trim(); if (t) guess(t); field.value=""; }}));
const score=win.push(new Label(()=>"Won "+P.won+"   ·   lost "+P.lost,0,0,300,22,{font:THEME.fontBold,align:"center"}));
const hist=win.push(new ListView(0,0,300,100,{items:()=>P.history.map(h=>({text:h.game+":  guess "+h.guess+"  →  "+h.result,color:h.result==="WINNER"?"#2c6e2c":"#c01818"})),stickBottom:true}));

win.onLayout=()=>{
	const ca=win.clientArea, W=ca.w-16;
	status.w=W; head.w=W;
	const bw=Math.max(40,Math.min(64,Math.floor((W-9*8)/10)));
	const x0=8+Math.round((W-(10*bw+9*8))/2);
	keys.forEach((b,k)=>{ b.x=x0+k*(bw+8); b.y=132; b.w=bw; b.h=bw; });
	let y=132+bw+12;
	other.x=x0; other.y=y; field.x=x0+52; field.y=y;
	y+=36;
	score.x=8; score.y=y; score.w=W; y+=28;
	hist.x=8; hist.y=y; hist.w=W; hist.h=Math.max(40,ca.h-y-8);
	invalidate();
};
win.onLayout();
Panel.onSystem(s=>{ win.title="Guessing game – "+(s.project||"SDL")+"   (room "+Panel.bus.room+")"; });
Panel.onSync(()=>takeGame());
