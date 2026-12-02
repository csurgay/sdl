// SDL panel: a player's console for the example 16-rock-paper-scissors
//   JOIN to Server,  MOVE1(rock) to Server / MOVE2(...),  QUIT to Server
//   the Server answers JOINED(n), DRAW, WINNER(n), SCORE(w1, w2) to env
// Everything shown is read from the simulation's signals, so two consoles (player 1 and 2,
// in two browsers or on two machines) and the MSC viewer always agree.
"use strict";

const MOVES=["rock","paper","scissors"];
let me=+(new URLSearchParams(location.search).get("player"))===2?2:1;
const G={ server:"", joined:0, moves:{1:null,2:null}, last:null, w:{1:0,2:0}, draws:0, round:0, final:null };
function clear() { Object.assign(G,{server:"",joined:0,moves:{1:null,2:null},last:null,w:{1:0,2:0},draws:0,round:0,final:null}); }

Panel.start("SDL – rock paper scissors",{name:"RPS player "+me});
const win=Panel.window("Rock paper scissors",720,560);

/* ---------- pictures ---------- */
function drawRock(x,y,w,h) {
	const r=Math.min(w,h)*0.38, cx=x+w/2, cy=y+h/2;
	ctx.save(); ctx.beginPath();
	for (let k=0;k<=12;k++) { const a=k/12*Math.PI*2, rr=r*(0.86+0.14*Math.sin(k*2.7)); ctx[k?"lineTo":"moveTo"](cx+rr*Math.cos(a),cy+rr*0.85*Math.sin(a)); }
	ctx.closePath(); ctx.fillStyle="#9aa0a8"; ctx.fill(); ctx.strokeStyle="#4d535b"; ctx.lineWidth=2; ctx.stroke();
	ctx.beginPath(); ctx.arc(cx-r*0.3,cy-r*0.25,r*0.18,0,Math.PI*2); ctx.fillStyle="#c3c8ce"; ctx.fill();
	ctx.restore();
}
function drawPaper(x,y,w,h) {
	const s=Math.min(w,h)*0.8, px=x+(w-s*0.75)/2, py=y+(h-s)/2;
	ctx.save(); ctx.translate(px+s*0.375,py+s/2); ctx.rotate(-0.12); ctx.translate(-s*0.375,-s/2);
	ctx.fillStyle="#ffffff"; ctx.strokeStyle="#4d535b"; ctx.lineWidth=2;
	ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(s*0.55,0); ctx.lineTo(s*0.75,s*0.2); ctx.lineTo(s*0.75,s); ctx.lineTo(0,s); ctx.closePath(); ctx.fill(); ctx.stroke();
	ctx.beginPath(); ctx.moveTo(s*0.55,0); ctx.lineTo(s*0.55,s*0.2); ctx.lineTo(s*0.75,s*0.2); ctx.stroke();
	ctx.strokeStyle="#9fb6d6"; ctx.lineWidth=1.5;
	for (let k=0;k<5;k++) { ctx.beginPath(); ctx.moveTo(s*0.1,s*(0.35+k*0.12)); ctx.lineTo(s*0.65,s*(0.35+k*0.12)); ctx.stroke(); }
	ctx.restore();
}
function drawScissors(x,y,w,h) {
	const s=Math.min(w,h), cx=x+w/2, cy=y+h/2;
	ctx.save(); ctx.translate(cx,cy); ctx.lineCap="round";
	[-1,1].forEach(d=>{
		ctx.save(); ctx.rotate(d*0.35);
		ctx.strokeStyle="#5b6470"; ctx.lineWidth=s*0.07;
		ctx.beginPath(); ctx.moveTo(0,s*0.05); ctx.lineTo(0,-s*0.42); ctx.stroke();
		ctx.strokeStyle="#c0392b"; ctx.lineWidth=s*0.05;
		ctx.beginPath(); ctx.arc(0,s*0.22,s*0.12,0,Math.PI*2); ctx.stroke();
		ctx.restore();
	});
	ctx.beginPath(); ctx.arc(0,0,s*0.03,0,Math.PI*2); ctx.fillStyle="#1d2126"; ctx.fill();
	ctx.restore();
}
const PICS={rock:drawRock,paper:drawPaper,scissors:drawScissors};

/* ---------- reading the simulation ---------- */
function moveName(v) {
	const n=Panel.synonymOf(v);
	if (n) return n;
	return typeof v==="number" && MOVES[v] ? MOVES[v] : String(v);
}
Panel.onReset(clear);
Panel.onEvent(ev=>{
	if (ev.type==="state" && /^server/i.test(ev.pid)) G.server=ev.to;
	if (ev.type==="stop" && /^server/i.test(ev.pid)) G.server="";
	if (ev.type!=="signal") return;
	const a=ev.args||[];
	if (ev.from==="env" && /^MOVE[12]$/i.test(ev.name)) {
		const p=+ev.name.slice(4);
		G.moves[p]=moveName(a[0]);
	}
	else if (ev.to==="env") {
		const n=ev.name.toUpperCase();
		if (n==="JOINED") {
			G.joined=a[0];
			if (a[0]===1) { G.final=null; G.last=null; }
			if (a[0]===2) { G.w={1:0,2:0}; G.draws=0; G.round=0; G.moves={1:null,2:null}; G.last=null; G.final=null; }
		}
		else if (n==="WINNER" || n==="DRAW") {
			G.round++;
			const win=n==="DRAW"?0:a[0];
			if (win) G.w[win]++; else G.draws++;
			G.last={win,m:{1:G.moves[1],2:G.moves[2]}};
			G.moves={1:null,2:null};
		}
		else if (n==="SCORE") { G.final={1:a[0],2:a[1]}; G.joined=0; G.moves={1:null,2:null}; }
	}
});

/* ---------- actions ---------- */
function play(m) {
	const v=Panel.synonym(m)!==undefined ? m : String(MOVES.indexOf(m));
	Panel.send("MOVE"+me+"("+v+") to Server");
}
const inGame=()=>G.server==="Ready" || G.server==="Half";
const canPlay=()=>Panel.connected() && inGame() && !G.moves[me];
function setMe(p) {
	me=p; Panel.bus.name="RPS player "+me; Panel.bus.send({t:"here"});
	const q=new URLSearchParams(location.search); q.set("player",p); history.replaceState(null,"","?"+q.toString());
	invalidate();
}

/* ---------- the window ---------- */
let x=8;
const btn=(cap,fn,opts)=>{ const b=win.push(new Button(cap,x,30,0,26,fn,opts)); x+=b.w+6; return b; };
const status=Panel.statusLabel(win,8,6,600);
btn("Player 1",()=>setMe(1),{toggled:()=>me===1,tooltip:"This console plays as player 1 (MOVE1)"});
btn("Player 2",()=>setMe(2),{toggled:()=>me===2,tooltip:"This console plays as player 2 (MOVE2)"});
x+=10;
btn("Join",()=>Panel.send("JOIN to Server"),{enabled:()=>Panel.connected() && !inGame(),tooltip:"JOIN to Server"});
btn("Quit",()=>Panel.send("QUIT to Server"),{enabled:()=>Panel.connected() && inGame(),tooltip:"QUIT to Server – the game ends for both"});
x+=10;
btn("Another player…",()=>Panel.openPanel("rps.html","player="+(3-me)),{tooltip:"Open the other player's console in a new window"});

const headline=win.push(new BigText(()=>{
	if (!Panel.connected()) return "Waiting for the simulator…";
	if (G.server==="Empty" || !G.server) return G.final ? "Game over" : "Press Join";
	if (G.server==="OneIn") return "Waiting for a second player";
	if (G.moves[me]) return "Waiting for player "+(3-me)+"…";
	return "Your move, player "+me+"!";
},8,66,600,44,{size:26,color:()=>canPlay()?"#1f4f8a":"#3a4048"}));

const tiles=MOVES.map(m=>win.push(new PictureButton(m,0,0,160,170,PICS[m],()=>play(m),{enabled:canPlay,toggled:()=>G.moves[me]===m,tooltip:"MOVE"+me+"("+m+") to Server"})));

const result=win.push(new BigText(()=>{
	if (G.final) { const mine=G.final[me], other=G.final[3-me]; return "Final score: you "+mine+" : "+other+" player "+(3-me)+(mine>other?"  – you won the game!":mine<other?"  – you lost the game":"  – a tie"); }
	if (!G.last) return "";
	const L=G.last, mine=L.m[me], other=L.m[3-me];
	if (!L.win) return "Draw – both "+mine;
	return (L.win===me?"You won! ":"You lost: ")+(L.win===me?mine+" beats "+other:other+" beats "+mine);
},0,0,600,36,{size:20,color:()=>G.final?"#1d2126":!G.last?"#1d2126":!G.last.win?"#6a3d9a":G.last.win===me?"#2c6e2c":"#c01818"}));

// the last round: the two moves side by side
class LastRound extends Area {
	paint() {
		const L=G.last; if (!L || G.final) return;
		const s=Math.min(70,this.h-18), cx=this.ax+this.w/2;
		[[me,"you"],[3-me,"player "+(3-me)]].forEach(([p,label],k)=>{
			const x=k?cx+30:cx-30-s, m=L.m[p];
			if (PICS[m]) PICS[m](x,this.ay,s,s);
			else c.fitText(String(m),x+s/2,this.ay+s/2,s,"center",THEME.text,THEME.fontBold);
			c.fitText(label,x+s/2,this.ay+s+10,s+40,"center",THEME.textDim,THEME.fontSmall);
		});
		c.fitText("vs",cx,this.ay+s/2,30,"center",THEME.textDim,THEME.fontBold);
	}
}
const last=win.push(new LastRound(0,0,300,90));
const score=win.push(new Label(()=>G.final?"":"Round "+G.round+"   ·   you "+G.w[me]+"   ·   player "+(3-me)+" "+G.w[3-me]+"   ·   draws "+G.draws,0,0,400,22,{align:"center",font:THEME.fontBold}));

win.onLayout=()=>{
	const ca=win.clientArea, W=ca.w-16;
	status.w=W; headline.w=W;
	const tw=Math.max(90,Math.min(200,Math.floor((W-24)/3))), th=Math.round(tw*1.05);
	const x0=8+Math.round((W-(3*tw+24))/2);
	tiles.forEach((t,k)=>{ t.x=x0+k*(tw+12); t.y=120; t.w=tw; t.h=th; });
	let y=120+th+14;
	score.x=8; score.y=y; score.w=W; y+=28;
	result.x=8; result.y=y; result.w=W; y+=42;
	last.x=8; last.y=y; last.w=W; last.h=Math.max(40,Math.min(100,ca.h-y-6));
	invalidate();
};
win.onLayout();
Panel.onSystem(s=>{ win.title="Rock paper scissors – "+(s.project||"SDL")+"   (room "+Panel.bus.room+")"; });
