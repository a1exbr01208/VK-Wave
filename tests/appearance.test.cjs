const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const script=html.match(/<script id="appearance-script">([\s\S]*?)<\/script>/)[1];
function setup(initial={}, system=false) {
 const storage=new Map(Object.entries(initial)), root={dataset:{}}, events={}, buttons=[];
 for(const theme of ['glass','standard','samsung','iphone','aurora','graphite'])buttons.push({dataset:{choice:theme},setAttribute(k,v){this[k]=v}});
 for(const mode of ['system','light','dark'])buttons.push({dataset:{colorMode:mode},setAttribute(k,v){this[k]=v}});
 const media={matches:system,addEventListener(k,f){events[k]=f}};
 const win={matchMedia:()=>media};
 const ctx={window:win,document:{documentElement:root,querySelectorAll:s=>buttons.filter(x=>s==='[data-choice]'?x.dataset.choice:x.dataset.colorMode)},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},getComputedStyle:()=>({getPropertyValue:()=> '#111111'})};
 vm.runInNewContext(script,ctx);
 return {win,root,storage,media,events,buttons};
}
test('default follows system and switches on OS change',()=>{const t=setup({},true);assert.equal(t.root.dataset.theme,'samsung');assert.equal(t.root.dataset.mode,'dark');t.media.matches=false;t.events.change();assert.equal(t.root.dataset.mode,'light');t.win.setSystemDark(true);assert.equal(t.root.dataset.mode,'dark');});
test('all six skins, manual override and persistent selection',()=>{const t=setup();for(const n of ['glass','standard','samsung','iphone','aurora','graphite']){t.win.chooseTheme(n);assert.equal(t.root.dataset.theme,n);assert.match(html,new RegExp('data-theme="'+n+'"'));}t.win.chooseMode('dark');t.win.setSystemDark(false);assert.equal(t.root.dataset.mode,'dark');const r=setup(Object.fromEntries(t.storage));assert.equal(r.root.dataset.theme,'graphite');assert.equal(r.root.dataset.mode,'dark');r.win.chooseMode('system');assert.equal(r.root.dataset.mode,'light');});
test('invalid preferences safe and shift data untouched',()=>{const t=setup({'shiftcontrol.appearance.v1':'{"theme":"bad","mode":"bad"}',profiles:'original',shifts:'original',advances:'original'});t.win.chooseTheme('bad');t.win.chooseMode('bad');assert.equal(t.root.dataset.theme,'samsung');assert.equal(t.root.dataset.mode,'light');t.win.chooseTheme('glass');t.win.chooseMode('dark');for(const k of ['profiles','shifts','advances'])assert.equal(t.storage.get(k),'original');assert.equal(t.win.shiftTextColor('#fdd835'),'#111827');assert.equal(t.win.shiftTextColor('#1e1e1e'),'#ffffff');});
