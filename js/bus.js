// SDL Design Tool - message bus between the simulator and external panels
//
// Two transports at the same time, every message has an id, duplicates are dropped:
//  * WebSocket to the hub (node tools/hub.js): other browsers, other machines
//  * BroadcastChannel: other tabs/windows of the same browser, needs no hub
// A message is a JSON object {t:type, from:clientId, role, name, id, ...}.
// Messages (see the manual, chapter "Panels"):
//   hello {role,name}          a client arrived            here {role,name}   answer to hello
//   bye                        a client leaves
//   system {project,processes,synonyms}   the model, from the simulator
//   sync {to, system, trace}   the whole story so far, for the client 'to'
//   ev {ev}                    one simulation event (create, signal, state, stop, timeout, ...)
//   accepts {list}             what the environment can send now: [{pid,name,params}]
//   send {text}                a panel sends a signal from the environment: "GUESS(5) to GAME1"
//   senderror {to,text,error}  the simulator could not send it
"use strict";

class SdlBus {
	// opts: {room, hub (ws url, "" = none, undefined = the page's own server), role, name}
	constructor(opts={}) {
		const q=new URLSearchParams(location.search);
		this.room=opts.room||q.get("room")||"sdl";
		this.role=opts.role||"panel";
		this.name=opts.name||this.role;
		this.hub=opts.hub!==undefined ? opts.hub : (q.get("hub")!==null ? q.get("hub") : SdlBus.defaultHub());
		this.clientId=Math.random().toString(36).slice(2,10);
		this.n=0;
		this.seen=new Set(); this.seenOrder=[];
		this.handlers=[];
		this.ws=null; this.wsState="off";    // off | connecting | open | closed
		this.bc=null;
		this.peers=new Map();                // clientId -> {role,name,last}
		this.retry=1000; this.retryTimer=null;
		this.closed=false;
	}
	static defaultHub() {
		if (location.protocol!=="http:" && location.protocol!=="https:") return "";
		return (location.protocol==="https:"?"wss://":"ws://")+location.host+"/bus";
	}
	open() {
		this.closed=false;
		try {
			this.bc=new BroadcastChannel("sdl-bus:"+this.room);
			this.bc.onmessage=(e)=>this.receive(e.data);
		} catch(e) { this.bc=null; }
		this.connectWs();
		this.send({t:"hello"});
		window.addEventListener("beforeunload",()=>this.close());
		return this;
	}
	connectWs() {
		clearTimeout(this.retryTimer);
		if (this.closed || !this.hub) { this.wsState="off"; return; }
		let ws;
		try { ws=new WebSocket(this.hub+(this.hub.includes("?")?"&":"?")+"room="+encodeURIComponent(this.room)); }
		catch(e) { this.wsState="closed"; this.scheduleRetry(); return; }
		this.ws=ws; this.wsState="connecting"; this.changed();
		ws.onopen=()=>{ this.wsState="open"; this.retry=1000; this.changed(); this.send({t:"hello"}); };
		ws.onmessage=(e)=>{ let m; try { m=JSON.parse(e.data); } catch(err) { return; } this.receive(m); };
		ws.onclose=()=>{ if (this.ws!==ws) return; this.ws=null; this.wsState="closed"; this.changed(); this.scheduleRetry(); };
		ws.onerror=()=>{};
	}
	scheduleRetry() {
		if (this.closed || !this.hub) return;
		this.retryTimer=setTimeout(()=>this.connectWs(),this.retry);
		this.retry=Math.min(this.retry*2,15000);
	}
	close() {
		if (this.closed) return;
		this.send({t:"bye"});
		this.closed=true;
		clearTimeout(this.retryTimer);
		if (this.ws) { const w=this.ws; this.ws=null; try { w.close(); } catch(e) {} }
		if (this.bc) { try { this.bc.close(); } catch(e) {} this.bc=null; }
		this.wsState="off";
		this.peers.clear();
		this.changed();
	}
	// reconnect with other settings
	reopen(room,hub) {
		this.close();
		this.room=room; this.hub=hub;
		this.open();
	}
	send(msg) {
		if (this.closed) return;
		const m=Object.assign({},msg,{from:this.clientId,role:this.role,name:this.name,id:this.clientId+":"+(this.n++)});
		if (this.bc) { try { this.bc.postMessage(m); } catch(e) {} }
		if (this.ws && this.wsState==="open") { try { this.ws.send(JSON.stringify(m)); } catch(e) {} }
	}
	receive(m) {
		if (!m || typeof m!=="object" || m.from===this.clientId) return;
		if (m.id) {
			if (this.seen.has(m.id)) return;
			this.seen.add(m.id); this.seenOrder.push(m.id);
			if (this.seenOrder.length>4000) this.seen.delete(this.seenOrder.shift());
		}
		if (m.t==="hello" || m.t==="here") {
			this.peers.set(m.from,{role:m.role,name:m.name,last:Date.now()});
			if (m.t==="hello" && !this.closed) this.send({t:"here",to:m.from});
			this.changed();
		}
		else if (m.t==="bye") { this.peers.delete(m.from); this.changed(); }
		else if (m.from && this.peers.has(m.from)) this.peers.get(m.from).last=Date.now();
		else if (m.from && m.role) { this.peers.set(m.from,{role:m.role,name:m.name,last:Date.now()}); this.changed(); }
		if (m.to && m.to!==this.clientId) return;          // addressed to somebody else
		this.handlers.forEach(h=>{ try { h(m); } catch(e) { console.error(e); } });
	}
	on(h) { this.handlers.push(h); return this; }
	changed() { if (typeof invalidate==="function") invalidate(); if (this.onChange) this.onChange(); }
	statusText() {
		const ws=!this.hub?"no hub":this.wsState==="open"?"hub connected":this.wsState==="connecting"?"connecting to the hub…":"hub not reachable";
		return "room '"+this.room+"' · "+ws+(this.bc?" · this browser":"")+" · "+this.peers.size+" other(s)";
	}
	peerList() { return [...this.peers.values()]; }
}
