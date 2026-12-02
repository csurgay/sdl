// SDL Design Tool - link to external panels (other tabs, other browsers, other machines)
//
// The simulator joins a room on the message bus (js/bus.js) and
//  * publishes every simulation event (create, signal – internal ones too, with sender and
//    receiver –, state, stop, timeout, error, reset …), the model (system) and what the
//    environment can send now (accepts),
//  * answers a newcomer's hello with the whole story so far (sync),
//  * takes the panels' signals (send) as signals from the environment, and starts Run.
// Panels: panels/*.html – they use the same bus. The hub (node tools/hub.js) is needed only
// for other browsers and other machines; tabs of the same browser talk directly.
"use strict";

const SimLink = {
	bus:null,
	win:null,
	runOnPanel:true,
	hooked:false,
	acceptTimer:null,
	room:"sdl",
	hub:null,             // null = the page's own server
	sent:0, received:0,
	PANELS:[
		["MSC viewer","msc.html","Message Sequence Chart of the running simulation, in its own browser window"],
		["Env console","console.html","Buttons for the signals the environment can send now, and the signals it gets"],
		["Rock paper scissors","rps.html","A player's console for the example 16-rock-paper-scissors"],
		["Guessing game","guess.html","A player's console for the example 01-guessing-game"],
	],

	connected() { return !!this.bus && !this.bus.closed; },
	start() {
		this.hook();
		if (!this.bus) {
			const q=new URLSearchParams(location.search);
			if (q.get("room")) this.room=q.get("room");
			this.bus=new SdlBus({room:this.room,hub:this.hub===null?undefined:this.hub,role:"sim",name:Model.project.name||"SDL"});
			this.hub=this.bus.hub;
			this.bus.on(m=>this.onMessage(m));
		}
		if (this.bus.closed || this.bus.wsState==="off" && !this.bus.bc) this.bus.open();
		this.publishSystem();
		invalidate();
	},
	stop() { if (this.bus) this.bus.close(); invalidate(); },
	reconnect() {
		this.hook();
		if (!this.bus) { this.start(); return; }
		this.bus.name=Model.project.name||"SDL";
		this.bus.reopen(this.room,this.hub);
		this.publishSystem();
	},
	// the simulator's events go out on the bus
	hook() {
		if (this.hooked || !SimCtl.sim) return;
		this.hooked=true;
		SimCtl.sim.on(ev=>{
			if (!this.connected()) return;
			if (ev.type==="exec" || ev.type==="decision") return;      // too many, nobody needs them outside
			this.bus.send({t:"ev",ev:this.clean(ev)});
			this.sent++;
			if (ev.type==="reset") this.publishSystem();
			this.scheduleAccepts();
		});
		Model.listeners.push(what=>{ if (what==="load" && this.connected()) { this.bus.name=Model.project.name||"SDL"; this.publishSystem(); } });
	},
	clean(ev) { return JSON.parse(JSON.stringify(ev,(k,v)=>v===undefined?null:v)); },
	system() {
		const s=SimCtl.sim;
		let internal=new Set();
		try { internal=RandomSim.internalNames(); } catch(e) {}
		const envSignals=new Set();
		const processes=Model.project.processes.map(p=>{
			const inputs=new Set();
			p.states.forEach(st=>st.inputs.forEach(e=>{
				if (e.type!=="input") return;
				try { s.signalsOf(e).forEach(sg=>{ if (sg.name!=="*") { inputs.add(sg.name); if (!internal.has(sg.name.toUpperCase())) envSignals.add(sg.name); } }); } catch(err) {}
			}));
			return {name:p.name,init:p.init,max:Model.maxOf(p),states:p.states.map(st=>st.name),inputs:[...inputs]};
		});
		return {project:Model.project.name||"",processes,synonyms:Object.assign({},s.synonyms||{}),envSignals:[...envSignals],now:s.now};
	},
	publishSystem() { if (this.connected()) { this.bus.send({t:"system",system:this.system()}); this.scheduleAccepts(); } },
	accepts() {
		try {
			return RandomSim.candidates().map(c=>({pid:c.inst.pid,proc:c.inst.proc.name,name:c.sig.name,params:c.sig.params}));
		} catch(e) { return []; }
	},
	scheduleAccepts() {
		if (this.acceptTimer) return;
		this.acceptTimer=setTimeout(()=>{ this.acceptTimer=null; if (this.connected()) this.bus.send({t:"accepts",list:this.accepts(),now:SimCtl.sim.now}); },120);
	},
	onMessage(m) {
		if (m.t==="hello" && m.role!=="sim") {
			const trace=SimCtl.sim.trace.filter(ev=>ev.type!=="exec" && ev.type!=="decision").slice(-5000).map(ev=>this.clean(ev));
			this.bus.send({t:"sync",to:m.from,system:this.system(),trace,accepts:this.accepts()});
		}
		else if (m.t==="send") this.remoteSend(m);
		invalidate();
	},
	remoteSend(m) {
		const text=String(m.text||"").trim();
		if (!text) return;
		this.received++;
		SimCtl.activate();
		try {
			SimCtl.sim.envSend(text);
			SimCtl.addLog("panel "+(m.name||"?")+": "+text,"#7a3d00");
		}
		catch(e) {
			SimCtl.addLog("panel "+(m.name||"?")+": "+text+" – "+e.message,"#c01818");
			this.bus.send({t:"senderror",to:m.from,text,error:e.message});
			invalidate();
			return;
		}
		if (this.runOnPanel && !SimCtl.running && !(RandomSim.on && !RandomSim.suspended)) SimCtl.run();
		invalidate();
	},
	panelUrl(file) {
		const q=new URLSearchParams();
		q.set("room",this.room);
		if (this.bus && this.bus.hub!==SdlBus.defaultHub()) q.set("hub",this.bus.hub);
		return "panels/"+file+"?"+q.toString();
	},
	openPanel(file) {
		if (!this.connected()) this.start();
		const w=window.open(this.panelUrl(file),"_blank","popup,width=900,height=700");
		if (!w) WM.message("Panels","The browser blocked the new window. Open it by hand:\n"+new URL(this.panelUrl(file),location.href).href);
	},
	openWindow() {
		if (this.win && this.win.father) { this.win.show(); this.win.activate(); return; }
		const W=420, H=ddhead+300;
		const w=new Window("Panels (link)",new Rect(0,0,W,H),CLOSABLE,NOTRESIZABLE,{closeAction:"destroy"});
		let y=8;
		w.push(new Label("Room:",8,y,46,22,{font:THEME.fontBold}));
		const room=w.push(new TextField(this.room,56,y,120,22,{onChange:v=>{ this.room=v.trim()||"sdl"; if (this.connected()) this.reconnect(); }}));
		w.push(new Label("Hub:",186,y,34,22,{font:THEME.fontBold}));
		const hub=w.push(new TextField(this.hub===null?SdlBus.defaultHub():this.hub,220,y,W-228,22,{placeholder:"ws://host:8088/bus   (empty: this browser only)",onChange:v=>{ this.hub=v.trim(); if (this.connected()) this.reconnect(); }}));
		y+=30;
		let x=8;
		const b=(cap,fn,opts={})=>{ const bt=w.push(new Button(cap,x,y,0,24,fn,opts)); x+=bt.w+4; return bt; };
		b("Connect",()=>{ this.room=room.value.trim()||"sdl"; this.hub=hub.value.trim(); this.connected()?this.reconnect():this.start(); },{enabled:()=>!this.connected(),tooltip:"Join the room: the panels in it get the simulation"});
		b("Disconnect",()=>this.stop(),{enabled:()=>this.connected()});
		b("Run on panel signals",()=>{ this.runOnPanel=!this.runOnPanel; },{toggled:()=>this.runOnPanel,tooltip:"A signal from a panel starts Run (if it is paused)"});
		y+=30;
		w.push(new Label(()=>this.connected()?this.bus.statusText():"not connected",8,y,W-16,18,{font:THEME.fontSmall,color:"#3a4048"}));
		y+=18;
		w.push(new Label(()=>this.connected()?"events sent: "+this.sent+"   ·   signals from panels: "+this.received:"",8,y,W-16,18,{font:THEME.fontSmall,color:THEME.textDim}));
		y+=22;
		w.push(new Label("Open a panel in a new browser window:",8,y,W-16,18,{font:THEME.fontBold}));
		y+=22; x=8;
		this.PANELS.forEach(([cap,file,tip])=>{ if (x+c.measure(cap)+24>W-8) { x=8; y+=28; } b(cap,()=>this.openPanel(file),{tooltip:tip}); });
		y+=30;
		w.push(new Label("Connected:",8,y,W-16,18,{font:THEME.fontBold}));
		y+=18;
		const list=w.push(new Label(()=>{
			if (!this.connected()) return "";
			const ps=this.bus.peerList();
			return ps.length ? ps.map(p=>p.name+(p.role&&p.role!=="panel"?" ("+p.role+")":"")).join(",  ") : "nobody yet";
		},8,y,W-16,18,{font:THEME.fontSmall}));
		y+=22;
		w.push(new Label("Other browsers or machines: run  node tools/hub.js  and open the tool from it.",8,y,W-16,18,{font:THEME.fontSmall,color:THEME.textDim}));
		y+=26;
		w.onClose=()=>{ this.win=null; return true; };
		const ca=WM.root.clientArea;
		ca.push(w);
		w.setSize(W,y+ddhead+4);
		w.moveTo(Math.round((ca.w-w.w)/2),Math.max(8,ca.h-w.h-12));
		w.activate();
		this.win=w;
		if (!this.connected()) this.start();
	},
};
