const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const script=html.match(/<script id="motion-script">([\s\S]*?)<\/script>/)[1];
function setup(reduce=false, supported=true){
 const animations=[], events={};
 function element(id){
   const set=new Set();
   const el={id,classList:{add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k)}};
   if(supported)el.animate=(frames,options)=>{const a={frames,options,el,cancelled:false,onfinish:null,cancel(){this.cancelled=true},finish(){if(this.onfinish)this.onfinish()}};animations.push(a);return a};
   return el;
 }
 const modal=element('test'),panel=element('panel'),grid=element('calendarGrid'),title=element('monthYear');
 modal.querySelector=()=>panel;
 const elements={test:modal,calendarGrid:grid,monthYear:title};
 const media={matches:reduce,addEventListener(k,f){events[k]=f}};
 const win={matchMedia:()=>media};
 const doc={getElementById:id=>elements[id],querySelectorAll:s=>s==='.modal.active'?(modal.classList.contains('active')?[modal]:[]):s==='.modal.closing'?(modal.classList.contains('closing')?[modal]:[]):[modal,panel,grid,title],querySelector:s=>s==='.modal.closing'&&modal.classList.contains('closing')?modal:null};
 vm.runInNewContext(script,{window:win,document:doc});
 return {m:win.ShiftMotion,modal,panel,grid,title,animations,media,events};
}
test('open/close and rapid reopen cancel stale animation and consume Back',()=>{
 const t=setup();t.m.open('test');assert.equal(t.modal.classList.contains('active'),true);assert.equal(t.animations.length,2);
 t.m.close('test');assert.equal(t.animations[0].cancelled,true);assert.equal(t.modal.classList.contains('closing'),true);assert.equal(t.m.closeTop(),true);
 const stale=t.animations[3];t.m.open('test');stale.finish();assert.equal(t.modal.classList.contains('active'),true);assert.equal(t.modal.classList.contains('closing'),false);
 t.m.closeTop();t.animations.at(-1).finish();assert.equal(t.modal.classList.contains('closing'),false);assert.equal(t.m.closeTop(),false);
});
test('reduced motion and unsupported animation use immediate UI',()=>{
 for(const t of [setup(true),setup(false,false)]){t.m.open('test');assert.equal(t.modal.classList.contains('active'),true);t.m.close('test');assert.equal(t.modal.classList.contains('closing'),false);assert.equal(t.animations.length,0);}
});
test('month direction and repeated navigation cancel previous motion',()=>{
 const t=setup();t.m.month(1);assert.equal(t.animations[0].frames[0].transform,'translateX(22px)');t.m.month(-1);assert.equal(t.animations[0].cancelled,true);assert.equal(t.animations[2].frames[0].transform,'translateX(-22px)');
});
test('system reduced-motion change clears pending close',()=>{const t=setup();t.m.open('test');t.m.close('test');t.media.matches=true;t.events.change();assert.equal(t.modal.classList.contains('closing'),false);});
