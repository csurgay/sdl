// SDL Design Tool - random simulation
//
// The environment plays at random: whenever the system has nothing to do by itself
// (no running transition, no signal in a queue that could be consumed), it sends one
// signal chosen at random from the signals that can be consumed now – the inputs of
// the current states of the living instances. By default only the signals that come
// from the environment are used (no process sends them, they are not timers);
// "All signals" lets the environment send internal signals, too.
// Parameters get values written in the receiving process: mostly the answers of the
// decisions that test the parameter, or other numbers and 'strings' in its texts,
// or values sent before, or 1..10; synonyms of the receiver are sent by name.
// When timers are pending, sending and letting the time pass are chosen at random.
// An error, a deadlock or the end (nothing can be sent, nothing can happen) suspends it;
// Resume after such a stop starts again from Reset.
// A small control window: Suspend, Resume, Slower, Faster, All signals, Quit.
"use strict";

const RandomSim = {
	on:false,
	suspended:false,
	timer:null,
	steps:0,
	sent:0,
	allSignals:false,
	win:null,
	last:"",               // last signal sent, or why it stopped
	stopped:false,         // stopped by an error / deadlock / the end: Resume resets first
	values:new Map(),      // SIGNAL -> values sent before as parameters

	start() {
		if (this.on) { if (this.win) { this.win.show(); this.win.activate(); } return; }
		WM.commitEdit();
		SimCtl.pause();
		this.on=true; this.suspended=false; this.stopped=false;
		this.steps=0; this.sent=0; this.last="";
		if (SimCtl.sim.error) SimCtl.reset();
		SimCtl.activate();
		SimCtl.addLog("random simulation started"+(this.allSignals?" (all signals)":" (environment signals)"),THEME.textDim);
		this.openWindow();
		this.schedule();
		invalidate();
	},
	schedule() {
		clearTimeout(this.timer);
		if (this.on && !this.suspended) this.timer=setTimeout(()=>this.tick(),SimCtl.delay);
	},
	tick() {
		if (!this.on || this.suspended) return;
		const s=SimCtl.sim;
		SimCtl.activate();
		if (s.error) { this.stop("stopped: ERROR – Resume starts again from Reset"); return; }
		if (s.instances.some(i=>i.alive && i.pc) || this.consumable()) s.step();
		else {
			const cands=this.candidates();
			if (cands.length && (!s.timers.length || Math.random()<0.5)) this.send(cands[Math.floor(Math.random()*cands.length)]);
			else if (s.timers.length) s.step();          // the time passes: the next timer expires
			else {
				if (s.stuck()) { SimCtl.idleMessage(); this.stop("stopped: DEADLOCK – Resume starts again from Reset"); }
				else this.stop("stopped: no signal can be sent and nothing can happen – Resume starts again from Reset");
				return;
			}
		}
		if (s.error) { this.stop("stopped: ERROR – Resume starts again from Reset"); return; }
		this.steps++;
		invalidate();
		this.schedule();
	},
	// a waiting signal that the instance would consume (or discard) now, i.e. not saved
	consumable() {
		const s=SimCtl.sim;
		return s.instances.some(i=>{
			if (!i.alive || i.pc || !i.queue.length || !i.state) return false;
			const st=Model.findState(i.proc,i.state);
			if (!st) return true;
			const ins=new Set(), saves=new Set(); let star=false, saveAll=false;
			st.inputs.forEach(e=>s.signalsOf(e).forEach(sg=>{
				const n=sg.name.toUpperCase();
				if (e.type==="save") { if (n==="*") saveAll=true; else saves.add(n); }
				else if (n==="*") star=true; else ins.add(n);
			}));
			return i.queue.some(q=>{
				const n=q.name.toUpperCase();
				return ins.has(n) || star || !(saveAll || saves.has(n));
			});
		});
	},
	// names sent by processes to processes, and timer names: not for the environment
	internalNames() {
		const out=new Set();
		const walk=t=>{
			if (!t) return;
			(t.actions||[]).forEach(a=>{
				try {
					if (a.type==="output") Expr.parseOutput(a.text).forEach(o=>{
						if (!this.isEnv(o.to)) out.add(o.name.toUpperCase());
					});
					if (a.type==="task") Expr.parseStatements(a.text).forEach(st=>{ if (st.k==="set"||st.k==="reset") out.add(st.timer.toUpperCase()); });
				} catch(e) {}
				(a.branches||[]).forEach(b=>walk(b.trans));
			});
		};
		Model.project.processes.forEach(p=>{
			walk(p.start && p.start.trans);
			p.states.forEach(st=>st.inputs.forEach(e=>walk(e.trans)));
		});
		return out;
	},
	// the receiver written as  env  or  'env'
	isEnv(e) {
		return !!e && ((e.k==="id" && e.name.toLowerCase()==="env") || (e.k==="str" && String(e.v).toLowerCase()==="env"));
	},
	candidates() {
		const s=SimCtl.sim;
		const internal=this.allSignals ? new Set() : this.internalNames();
		const out=[];
		s.alive().filter(i=>!i.pc).forEach(i=>s.acceptedSignals(i).forEach(sg=>{
			if (sg.name==="*" || internal.has(sg.name.toUpperCase())) return;
			out.push({inst:i,sig:sg});
		}));
		return out;
	},
	// integers and strings that appear in the texts of a process
	literals(proc) {
		const nums=new Set(), strs=new Set();
		const add=t=>{
			t=String(t||"");
			(t.match(/'[^']*'/g)||[]).forEach(x=>{ const v=x.slice(1,-1); if (v.toLowerCase()!=="env") strs.add(v); });
			(t.replace(/'[^']*'/g,"").match(/\b\d+\b/g)||[]).forEach(x=>{ const v=+x; if (v<=1000) nums.add(v); });
		};
		const walk=t=>{
			if (!t) return;
			(t.actions||[]).forEach(a=>{ add(a.text); (a.branches||[]).forEach(b=>{ add(b.answer); walk(b.trans); }); });
		};
		add(proc.dcl);
		walk(proc.start && proc.start.trans);
		proc.states.forEach(st=>st.inputs.forEach(e=>walk(e.trans)));
		return {nums:[...nums],strs:[...strs]};
	},
	// the values the decisions that test the parameter compare it with:
	//   mine ?  'rock' / 'paper' / else      m1 = 'rock' and m2 = 'scissors' ?
	answers(proc,param) {
		const out=[];
		if (!param) return out;
		const re=new RegExp("\\b"+param.replace(/\W/g,"")+"\\b","i");
		const walk=t=>{
			if (!t) return;
			(t.actions||[]).forEach(a=>{
				if (a.type==="decision" && re.test(String(a.text).replace(/'[^']*'/g,""))) {
					// the values it is compared with:  m1 = 'rock' and ...
					(String(a.text).match(/'[^']*'/g)||[]).forEach(x=>out.push(x.slice(1,-1)));
				}
				if (a.type==="decision" && re.test(String(a.text).replace(/'[^']*'/g,""))) (a.branches||[]).forEach(b=>{
					const v=String(b.answer||"").trim();
					if (/^'[^']*'$/.test(v)) out.push(v.slice(1,-1));
					else if (/^-?\d+$/.test(v)) out.push(+v);
				});
				(a.branches||[]).forEach(b=>walk(b.trans));
			});
		};
		walk(proc.start && proc.start.trans);
		proc.states.forEach(st=>st.inputs.forEach(e=>walk(e.trans)));
		return [...new Set(out)];
	},
	value(sigName,proc,param) {
		const prev=this.values.get(sigName.toUpperCase())||[];
		const {nums,strs}=this.literals(proc);
		const pool=nums.concat(strs);
		const hot=this.answers(proc,param);
		const r=Math.random();
		// the synonyms (named constants) of the receiver, sent by name:  MOVE1(rock)
		let syns=[];
		try { syns=Expr.parseDcl(proc.dcl||"").filter(d=>d.syn).map(d=>d.name); } catch(e) {}
		if (syns.length && Math.random()<0.75) return {syn:syns[Math.floor(Math.random()*syns.length)]};
		if (hot.length && Math.random()<0.7) return hot[Math.floor(Math.random()*hot.length)];
		if (prev.length && r<0.25) return prev[Math.floor(Math.random()*prev.length)];
		if (pool.length && r<(strs.length?0.85:0.6)) return pool[Math.floor(Math.random()*pool.length)];
		let lo=1, hi=10;
		if (nums.length) { lo=Math.min(...nums); hi=Math.max(...nums); if (hi-lo<2) { lo=Math.min(lo,1); hi=Math.max(hi,10); } }
		return lo+Math.floor(Math.random()*(hi-lo+1));
	},
	send(c) {
		const args=c.sig.params.map(p=>this.value(c.sig.name,c.inst.proc,p));
		const key=c.sig.name.toUpperCase();
		const prev=this.values.get(key)||[];
		args.forEach(v=>{ if (typeof v!=="object" && !prev.includes(v)) prev.push(v); });
		if (prev.length>20) prev.splice(0,prev.length-20);
		this.values.set(key,prev);
		const text=c.sig.name+(args.length?"("+args.map(v=>typeof v==="object"?v.syn:typeof v==="string"?"'"+v+"'":String(v)).join(", ")+")":"")+" to "+c.inst.pid;
		SimCtl.envSend(text);
		this.sent++;
		this.last="sent: "+text;
	},
	stop(why) {
		this.suspended=true; this.stopped=true;
		clearTimeout(this.timer);
		this.last=why;
		SimCtl.addLog("random simulation "+why,"#a05a00",true);
		invalidate();
	},
	suspend() { this.suspended=true; clearTimeout(this.timer); invalidate(); },
	resume() {
		if (!this.on) return;
		if (this.stopped || SimCtl.sim.error) {
			SimCtl.reset();
			SimCtl.addLog("random simulation started again",THEME.textDim);
			this.steps=0; this.sent=0; this.last="";
		}
		this.stopped=false; this.suspended=false;
		this.schedule(); invalidate();
	},
	toggleAll() {
		this.allSignals=!this.allSignals;
		SimCtl.addLog("random simulation: "+(this.allSignals?"the environment may send every signal":"the environment sends only its own signals"),THEME.textDim);
		if (this.stopped && !SimCtl.sim.error) { this.stopped=false; if (!this.suspended) this.schedule(); }
		invalidate();
	},
	quit() {
		if (!this.on) return;
		this.on=false; this.suspended=false; this.stopped=false;
		clearTimeout(this.timer);
		SimCtl.addLog("random simulation finished after "+this.sent+" signal(s)",THEME.textDim);
		const w=this.win; this.win=null;
		if (w && w.father) { w.onClose=null; w.close(); }
		invalidate();
	},
	statusText() {
		return (this.suspended?(this.stopped?"stopped":"suspended"):"running")+"   ·   step "+this.steps+"   ·   "+this.sent+" signal(s) sent   ·   "+SimCtl.delay+" ms";
	},
	openWindow() {
		const W=330, H=ddhead+80;
		const w=new Window("Random simulation",new Rect(0,0,W,H),CLOSABLE,NOTRESIZABLE,{closeAction:"destroy"});
		let x=8;
		const b=(cap,fn,opts={})=>{ const bt=w.push(new Button(cap,x,8,0,24,fn,opts)); x+=bt.w+4; return bt; };
		b("Suspend",()=>this.suspend(),{enabled:()=>!this.suspended,tooltip:"Stop the random environment for now"});
		b("Resume",()=>this.resume(),{enabled:()=>this.suspended,tooltip:"Go on (after an error, a deadlock or the end: from Reset)"});
		b("Slower",()=>SimCtl.slower(),{tooltip:"Longer delay between the steps"});
		b("Faster",()=>SimCtl.faster(),{tooltip:"Shorter delay between the steps"});
		b("All signals",()=>this.toggleAll(),{toggled:()=>this.allSignals,tooltip:"Pressed: the environment may send internal signals too (not only the ones no process sends)"});
		b("Quit",()=>this.quit(),{tooltip:"End the random simulation (the simulation stays where it is)"});
		const lw=Math.max(W,x+8)-16;
		w.push(new Label(()=>this.statusText(),8,38,lw,18,{color:THEME.textDim,font:THEME.fontSmall}));
		w.push(new Label(()=>this.last,8,56,lw,18,{color:"#7a3d00",font:THEME.fontSmall}));
		w.onClose=()=>{ this.win=null; this.quit(); return true; };
		const ca=WM.root.clientArea;
		ca.push(w);
		w.setSize(Math.max(W,x+8),H);
		w.moveTo(Math.round((ca.w-w.w)/2),ca.h-w.h-12);
		w.activate();
		this.win=w;
	},
};
