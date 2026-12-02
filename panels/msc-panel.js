// SDL panel: Message Sequence Chart of the simulation running in another browser window
// Every signal (internal ones too, with sender and receiver), create, state, stop, timeout …
"use strict";

Panel.start("SDL – MSC viewer",{name:"MSC viewer"});
const win=Panel.window("Message Sequence Chart",800,600);
const view=win.push(new MscView(()=>Panel));
view.fill={l:0,t:30,r:0,b:0};
let x=6;
const btn=(cap,fn,opts)=>{ const b=win.push(new Button(cap,x,4,0,22,fn,opts)); x+=b.w+4; return b; };
btn("States",()=>{ view.showStates=!view.showStates; invalidate(); },{toggled:()=>view.showStates,tooltip:"Show state changes on the lifelines"});
btn("Follow",()=>{ view.follow=true; invalidate(); },{toggled:()=>view.follow,tooltip:"Scroll with the simulation"});
btn("Narrower",()=>{ view.COLW=Math.max(70,view.COLW-16); invalidate(); });
btn("Wider",()=>{ view.COLW=Math.min(260,view.COLW+16); invalidate(); });
const status=Panel.statusLabel(win,x+8,6,400);
win.onLayout=()=>{
	const ca=win.clientArea;
	view.set(0,30,ca.w,Math.max(0,ca.h-30));
	status.w=Math.max(100,ca.w-status.x-6);
};
win.onLayout();
Panel.onSystem(s=>{ win.title="Message Sequence Chart – "+(s.project||"SDL")+"   (room "+Panel.bus.room+")"; });
// the chart is built from Panel.trace in every frame
Panel.onEvent(()=>invalidate());
