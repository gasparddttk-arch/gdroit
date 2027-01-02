const { chromium } = require('playwright'); const http=require('http'),path=require('path'),fs=require('fs');
const root=__dirname;const T={'.html':'text/html','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8197);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1240,height:920},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('LOG',m.text()));
 await p.goto('http://localhost:8197/');await p.waitForTimeout(700);await p.screenshot({path:'m1.png'});
 const ph=p.locator('.tel');
 await p.click('.barre [data-v=boutique]');await p.waitForTimeout(400);await ph.screenshot({path:'m2.png'});
 await p.click('[data-achat=vipere]');await p.waitForTimeout(300);await p.click('.barre [data-v=jardin]');await p.waitForTimeout(300);await p.click('[data-inv=vipere]');await p.waitForTimeout(800);await ph.screenshot({path:'m3.png'});
 await p.evaluate(()=>{const k=__maq.E.jardin.findIndex(x=>x[0]==='wagonnet');document.querySelector(`#scene [data-k="${k}"] .touche`).focus()});await p.keyboard.press("Enter");await p.waitForTimeout(2900);await ph.screenshot({path:'m4.png'});await p.keyboard.press('Escape');
 await p.click('.barre [data-v=visites]');await p.waitForTimeout(400);await ph.screenshot({path:'m5.png'});await p.click('[data-ami="0"]');await p.waitForTimeout(400);await ph.screenshot({path:'m6.png'});
 await p.click('[data-e="0"]');await p.waitForTimeout(3300);await ph.screenshot({path:'m7.png'});await p.click('#voir');await p.waitForTimeout(900);await ph.screenshot({path:'m8.png'});
 // glisser
 const r=await p.evaluate(()=>{const k=__maq.E.jardin.findIndex(x=>x[0]==='rosiers');const e=document.querySelector(`#scene [data-k="${k}"] .touche`).getBoundingClientRect();return[e.x+e.width/2,e.y+e.height/2,JSON.stringify(__maq.E.jardin[k])]});
 await p.mouse.move(r[0],r[1]);await p.mouse.down();await p.mouse.move(r[0]+20,r[1]+30,{steps:5});await p.mouse.move(r[0]+31,r[1]+47,{steps:5});await p.waitForTimeout(150);await ph.screenshot({path:'m9.png'});await p.mouse.up();await p.waitForTimeout(500);console.log('glisser',r[2],await p.evaluate(()=>JSON.stringify(__maq.E.jardin.find(x=>x[0]==='rosiers'))));
 const m=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});await m.goto('http://localhost:8197/');await m.waitForTimeout(600);await m.screenshot({path:'m10.png'});console.log('largeur',await m.evaluate(()=>document.documentElement.scrollWidth));
 await b.close();srv.close()})();
