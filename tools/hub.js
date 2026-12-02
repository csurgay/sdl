#!/usr/bin/env node
// SDL Design Tool - hub: a tiny web server + WebSocket message hub, no dependencies.
//
//   node tools/hub.js [port]          (default 8088, or the PORT environment variable)
//
// * serves the files of the repository:  http://<host>:8088/  (the tool),  /panels/…  (the panels)
// * WebSocket at  ws://<host>:8088/bus?room=<name> : every message a client sends is passed on
//   to every other client in the same room (the simulator and its panels use one room).
// The browsers may run on other machines too: open http://<this machine's address>:8088/ there.
// Behind an https reverse proxy the pages use wss:// automatically.
"use strict";
const http=require("http"), fs=require("fs"), path=require("path"), crypto=require("crypto"), os=require("os");

const ROOT=path.resolve(__dirname,"..");
const PORT=+(process.argv[2]||process.env.PORT||8088);
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",
	".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",
	".md":"text/plain; charset=utf-8",".txt":"text/plain; charset=utf-8"};

/* ---------------- static files ---------------- */
const server=http.createServer((req,res)=>{
	let p;
	try { p=decodeURIComponent(new URL(req.url,"http://x").pathname); } catch(e) { res.writeHead(400); res.end(); return; }
	if (p==="/hub/status") {
		const rooms={}; for (const [r,set] of ROOMS) rooms[r]=[...set].map(cl=>cl.who||"?");
		res.writeHead(200,{"Content-Type":MIME[".json"]}); res.end(JSON.stringify({rooms})); return;
	}
	if (p.endsWith("/")) p+="index.html";
	const f=path.join(ROOT,p);
	if (!f.startsWith(ROOT+path.sep) && f!==ROOT) { res.writeHead(403); res.end(); return; }
	fs.readFile(f,(err,data)=>{
		if (err) { res.writeHead(404,{"Content-Type":"text/plain"}); res.end("not found: "+p); return; }
		res.writeHead(200,{"Content-Type":MIME[path.extname(f).toLowerCase()]||"application/octet-stream","Cache-Control":"no-cache"});
		res.end(data);
	});
});

/* ---------------- WebSocket (RFC 6455, text frames) ---------------- */
const ROOMS=new Map();     // room -> Set of clients
server.on("upgrade",(req,sock)=>{
	const u=new URL(req.url,"http://x");
	const key=req.headers["sec-websocket-key"];
	if (u.pathname!=="/bus" || !key) { sock.destroy(); return; }
	const accept=crypto.createHash("sha1").update(key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
	sock.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+accept+"\r\n\r\n");
	sock.setNoDelay(true);
	const room=(u.searchParams.get("room")||"default").slice(0,64);
	const cl={sock,room,buf:Buffer.alloc(0),frags:[],who:null,alive:true};
	if (!ROOMS.has(room)) ROOMS.set(room,new Set());
	ROOMS.get(room).add(cl);
	log("+ "+room+" ("+ROOMS.get(room).size+" in the room) "+req.socket.remoteAddress);
	sock.on("data",d=>{ cl.buf=Buffer.concat([cl.buf,d]); readFrames(cl); });
	const gone=()=>{
		const set=ROOMS.get(room); if (!set || !set.has(cl)) return;
		set.delete(cl); if (!set.size) ROOMS.delete(room);
		log("- "+room+" "+(cl.who||"")+" ("+(set.size)+" left)");
		// the others learn that it is gone
		if (cl.who) broadcast(cl,JSON.stringify({t:"bye",from:cl.id,name:cl.who,hub:true}));
	};
	sock.on("close",gone); sock.on("end",gone); sock.on("error",gone);
});
function readFrames(cl) {
	for (;;) {
		const b=cl.buf;
		if (b.length<2) return;
		const fin=(b[0]&0x80)!==0, op=b[0]&0x0f, masked=(b[1]&0x80)!==0;
		let len=b[1]&0x7f, off=2;
		if (len===126) { if (b.length<4) return; len=b.readUInt16BE(2); off=4; }
		else if (len===127) { if (b.length<10) return; len=Number(b.readBigUInt64BE(2)); off=10; }
		if (len>4*1024*1024) { cl.sock.destroy(); return; }
		const mlen=masked?4:0;
		if (b.length<off+mlen+len) return;
		let data=b.subarray(off+mlen,off+mlen+len);
		if (masked) { const m=b.subarray(off,off+4); data=Buffer.from(data); for (let i=0;i<data.length;i++) data[i]^=m[i&3]; }
		cl.buf=b.subarray(off+mlen+len);
		if (op===8) { try { cl.sock.end(frame(Buffer.alloc(0),8)); } catch(e) {} return; }
		if (op===9) { send(cl,data,10); continue; }
		if (op===10) continue;
		if (op===1 || op===2 || op===0) {
			cl.frags.push(data);
			if (!fin) continue;
			const text=Buffer.concat(cl.frags).toString("utf8"); cl.frags=[];
			onMessage(cl,text);
		}
	}
}
function frame(data,op=1) {
	const n=data.length;
	let h;
	if (n<126) { h=Buffer.alloc(2); h[1]=n; }
	else if (n<65536) { h=Buffer.alloc(4); h[1]=126; h.writeUInt16BE(n,2); }
	else { h=Buffer.alloc(10); h[1]=127; h.writeBigUInt64BE(BigInt(n),2); }
	h[0]=0x80|op;
	return Buffer.concat([h,data]);
}
function send(cl,data,op=1) { try { cl.sock.write(frame(Buffer.isBuffer(data)?data:Buffer.from(data,"utf8"),op)); } catch(e) {} }
function broadcast(from,text) {
	const set=ROOMS.get(from.room); if (!set) return;
	for (const cl of set) if (cl!==from) send(cl,text);
}
function onMessage(cl,text) {
	// remember who it is (for the status page and the bye message); everything else is passed on as it is
	if (!cl.who) { try { const m=JSON.parse(text); if (m.t==="hello") { cl.who=(m.role||"")+":"+(m.name||""); cl.id=m.from; } } catch(e) {} }
	broadcast(cl,text);
}
function log(s) { console.log(new Date().toISOString().slice(11,19)+"  "+s); }

server.listen(PORT,()=>{
	console.log("SDL hub on port "+PORT+" – serving "+ROOT);
	const addrs=["localhost"];
	Object.values(os.networkInterfaces()).flat().forEach(a=>{ if (a && a.family==="IPv4" && !a.internal) addrs.push(a.address); });
	addrs.forEach(a=>console.log("   http://"+a+":"+PORT+"/            the SDL tool"));
	console.log("   panels: Simulation / Panels (link)… in the tool, or http://localhost:"+PORT+"/panels/");
});
