// SDL panels - the common part of the external panels (panels/*.html)
//
// A panel is a canvas page with the same window system as the tool. It joins the room of the
// simulator on the bus (../js/bus.js), gets the whole story so far (sync) and then every event,
// and sends signals as the environment:  Panel.send("GUESS(5) to GAME1").
//
//   Panel.start("Title", {name:"guess"})      canvas, window manager, bus
//   Panel.onEvent(ev => ...)                  every simulation event (also the ones of the sync, replayed)
//   Panel.onReset(() => ...)                  the simulation was reset (or a sync starts again from the beginning)
//   Panel.signals(filter, fn)                 signal events only: filter {name, from, to} (strings or regexps)
//   Panel.window(title, w, h)                 a window that fills the page (maximized)
//   Panel.statusLabel(win, x, y, w)           the connection line
"use strict";

const Panel = {
	bus:null,
	trace:[],
	system:null,
	accepts:[],
	simName:"",
	evHandlers:[], resetHandlers:[], syncHandlers:[], errHandlers:[], systemHandlers:[],
	lastError:"",

	start(title,opts={}) {
		initCanvas("mycanvas");
		installInput();
		this.workspace=WM.init(title);
		this.bus=new SdlBus({role:"panel",name:opts.name||title});
		this.bus.on(m=>this.onMessage(m));
		this.bus.open();
		document.title=title;
		return this.workspace;
	},
	onMessage(m) {
		switch (m.t) {
			case "sync":
				this.simName=m.name||"";
				this.setSystem(m.system);
				this.trace=[];
				this.resetHandlers.forEach(h=>h());
				(m.trace||[]).forEach(ev=>this.event(ev,true));
				this.accepts=m.accepts||[];
				this.syncHandlers.forEach(h=>h());
				break;
			case "ev": this.event(m.ev,false); break;
			case "system": this.simName=m.name||""; this.setSystem(m.system); break;
			case "accepts": this.accepts=m.list||[]; break;
			case "senderror": this.lastError=m.text+" – "+m.error; this.errHandlers.forEach(h=>h(m)); break;
			case "here": if (m.role==="sim" && !this.system) this.bus.send({t:"hello"}); break;   // a simulator came: ask for the story
		}
		invalidate();
	},
	setSystem(s) { if (!s) return; this.system=s; this.systemHandlers.forEach(h=>h(s)); },
	event(ev,replay) {
		if (!ev) return;
		if (ev.type==="reset") { this.trace=[]; this.resetHandlers.forEach(h=>h()); }
		this.trace.push(ev);
		if (this.trace.length>20000) this.trace.splice(0,5000);
		this.evHandlers.forEach(h=>h(ev,replay));
	},
	onEvent(h) { this.evHandlers.push(h); },
	onReset(h) { this.resetHandlers.push(h); },
	onSync(h) { this.syncHandlers.push(h); },
	onSystem(h) { this.systemHandlers.push(h); },
	onError(h) { this.errHandlers.push(h); },
	match(f,v) { return f===undefined || f===null || (f instanceof RegExp ? f.test(v||"") : String(f).toLowerCase()===String(v||"").toLowerCase()); },
	signals(filter,h) {
		this.onEvent((ev,replay)=>{
			if (ev.type!=="signal") return;
			if (!this.match(filter.name,ev.name) || !this.match(filter.from,ev.from) || !this.match(filter.to,ev.to)) return;
			h(ev,replay);
		});
	},
	send(text) {
		this.lastError="";
		if (!this.connected()) { this.lastError="no simulator in the room '"+this.bus.room+"'"; invalidate(); return false; }
		this.bus.send({t:"send",text});
		return true;
	},
	connected() { return this.bus && this.bus.peerList().some(p=>p.role==="sim"); },
	// the value of a synonym by name, and the name of a value (the first synonym with it)
	synonym(name) { const s=this.system&&this.system.synonyms; return s ? s[String(name).toLowerCase()] : undefined; },
	synonymOf(v) {
		const s=this.system&&this.system.synonyms; if (!s) return null;
		for (const k of Object.keys(s)) if (s[k]===v) return k;
		return null;
	},
	acceptsSignal(name) { return !!(this.system && this.system.processes.some(p=>p.inputs.some(i=>i.toUpperCase()===name.toUpperCase()))); },
	statusText() {
		const sim=this.bus.peerList().find(p=>p.role==="sim");
		return (sim ? "simulator: "+sim.name : "no simulator yet – in the tool: Simulation / Panels (link)…")+"   ·   "+this.bus.statusText();
	},
	statusLabel(win,x,y,w) {
		return win.push(new Label(()=>this.lastError ? "⚠ "+this.lastError : this.statusText(),x,y,w,18,{font:THEME.fontSmall,color:"#3a4048"}));
	},
	window(title,w,h,opts={}) {
		const win=new Window(title,new Rect(10,10,w,h),NOTCLOSABLE,RESIZABLE,{minW:opts.minW||200,minH:opts.minH||120});
		this.workspace.clientArea.push(win);
		if (opts.maximize!==false) win.toggleMaximize();
		win.activate();
		return win;
	},
	// open another panel (same room, same hub) in a new browser window
	openPanel(file,extra="") {
		const q=new URLSearchParams(location.search);
		const url=file+"?"+q.toString()+(extra?"&"+extra:"");
		window.open(url,"_blank","popup,width=720,height=640");
	},
};

// a big button with a picture drawn by a function: draw(x, y, w, h)
class PictureButton extends Area {
	constructor(caption,px,py,pw,ph,draw,callback,opts={}) {
		super(px,py,pw,ph);
		this.caption=caption; this.drawPic=draw; this.callback=callback;
		this.enabled=opts.enabled||null; this.toggled=opts.toggled||null; this.tooltip=opts.tooltip||null;
		this.cursor="pointer"; this.pressed=false;
	}
	isEnabled() { return this.enabled ? this.enabled() : true; }
	paint() {
		const en=this.isEnabled();
		let bg="#ffffff";
		if (this.toggled && this.toggled()) bg="#dce6f3";
		if (en && this.isHover()) bg="#eef4fb";
		if (this.pressed) bg="#c3d3e8";
		c.roundRect(this.ax+0.5,this.ay+0.5,this.w-1,this.h-1,10,bg,en?"#3b6ea5":"#b8bec6");
		ctx.save(); if (!en) ctx.globalAlpha=0.35;
		const capH=this.caption?32:0;
		this.drawPic(this.ax+10,this.ay+8,this.w-20,this.h-16-capH);
		ctx.restore();
		if (this.caption) c.fitText(this.caption,this.ax+this.w/2,this.ay+this.h-16,this.w-8,"center",en?THEME.text:THEME.textDim,THEME.fontBold);
	}
	processEvent(pevt) {
		if (pevt.type===e_down && pevt.button===0 && this.isEnabled()) {
			this.pressed=true; invalidate();
			WM.setCapture({ move:()=>{}, up:(e)=>{ this.pressed=false; invalidate(); if (this.contains(e.x,e.y) && this.callback) this.callback(); } });
			return true;
		}
		return pevt.type===e_down || pevt.type===e_up;
	}
}

// big text, e.g. the result of a round
class BigText extends Area {
	constructor(text,px,py,pw,ph,opts={}) {
		super(px,py,pw,ph);
		this.text=text; this.color=opts.color||THEME.text; this.size=opts.size||28; this.bg=opts.bg||null;
	}
	paint() {
		const t=typeof this.text==="function"?this.text():this.text;
		const col=typeof this.color==="function"?this.color():this.color;
		if (this.bg) c.roundRect(this.ax,this.ay,this.w,this.h,8,typeof this.bg==="function"?this.bg():this.bg,null);
		c.fitText(t,this.ax+this.w/2,this.ay+this.h/2+1,this.w-8,"center",col,"bold "+this.size+"px Arial, Helvetica, sans-serif");
	}
}
