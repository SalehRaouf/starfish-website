import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=name=>readFileSync('client/'+name+'.js','utf8');
const app=src('app');
for(const ar of [false,true]){
 const ml=(a,b)=>ar?b:a;
 let timer,ms;
 const video={play(){this.playing=true;return Promise.resolve()},pause(){this.playing=false}};
 const controls={},slides=[0,1,2].map(i=>({querySelector:()=>i===1?video:null,contains:()=>false}));
 const dots=slides.map(()=>({setAttribute(k,v){this[k]=v},focus(){}}));
 const hero={isConnected:true,dataset:{delay:'7'},querySelectorAll:k=>k==='.marine-slide'?slides:dots,querySelector:()=>controls};
 const c=vm.createContext({structuredClone,console,ml,$:()=>hero,document:{addEventListener(){}},setTimeout(fn,n){timer=fn;ms=n;return 1},clearTimeout(){timer=null}});
 vm.runInContext('let slideVersion=0,slideTimer;'+app.slice(app.indexOf('function startSlides()'),app.indexOf('if(slides.length)show(0)'))+'if(slides.length)show(0)};startSlides()',c);
 const click=dataset=>controls.onclick({target:{closest:()=>({dataset})}});
 const active=()=>slides.findIndex(x=>!x.hidden);
 assert.equal(active(),0);assert.equal(ms,7000);
 click({shift:'-1'});assert.equal(active(),2);
 click({shift:'1'});assert.equal(active(),0);
 click({slide:'1'});assert.equal(active(),1);assert.equal(video.playing,true);assert.equal(video.muted,true);
 video.onplaying();assert.equal(timer,null);
 const old=video.onended;video.onended();assert.equal(active(),2);assert.equal(video.playing,false);assert.equal(dots[2]['aria-pressed'],'true');
 timer();assert.equal(active(),0);old();assert.equal(active(),0);
 controls.onkeydown({key:ar?'ArrowLeft':'ArrowRight',preventDefault(){}});assert.equal(active(),1);
 vm.runInContext(src('capacity'),c);vm.runInContext(src('resources-site'),c);
 const s=c.SFPool.demo(),date=s.bookings[0].date;
 c.SFInventory={request:async()=>s};
 const products=['coastal-cruise','sunset-bbq'].map(id=>({id,booking:'inquiry'}));
 const pool=c.SFTripPools;await pool.load(products,ml,String);
 const one=pool.markup('sunset-bbq'),both=pool.markup('coastal-cruise');
 assert.doesNotMatch(one,/data-opt-card|350|Choose your|اختر تجربتك/);
 assert.equal(both.match(/data-opt-card/g).length,2);assert.doesNotMatch(both,/Per item|Per person|لكل وحدة|1750|275/);
 const select={value:'example-1'},status={classList:{toggle(){}}},extra={dataset:{},querySelector(){return null},querySelectorAll:()=>[]};
 const box={querySelector:k=>k==='select'?select:k==='[data-optional]'?extra:k==='[role=status]'?status:{}};
 const form={querySelector:k=>k==='.sf-pool-choice'?box:{},elements:{}};
 const refresh=(id='sunset-bbq',time='16:00')=>pool.sync(form,id,{guests:1,time,date},0,String);
 for(const n of [5,4,1,0,10]){
  s.bookings=s.bookings.slice(0,1);
  const b=s.bookings[0];b.cancelled=n===10;b.qty=b.guests=b.uses[0].units=10-n;
  assert.equal(pool.left('sunset-bbq',date,'16:00'),n);
  assert.equal(refresh(),350);
  assert.equal(status.hidden,n>=5);
  assert.doesNotMatch(status.textContent,/\d/);
  if(n&&n<5)assert.match(status.textContent,/Limited seats available|مقاعد محدودة/);
 }
 s.resources[0].windows[0].qty=20;
 select.value='private';pool.pick('coastal-cruise','private');
 const plus={},minus={},counter={value:'1',parentElement:{querySelector:k=>k.includes('-1')?minus:plus}};
 extra.querySelector=()=>counter;
 assert.equal(refresh('coastal-cruise','09:00'),1750);
 assert.match(extra.innerHTML,/data-step="-1"/);assert.match(extra.innerHTML,/data-step="1"/);assert.equal(minus.disabled,true);
 counter.value='2';assert.equal(refresh('coastal-cruise','09:00'),3500);
 assert.equal(minus.disabled,false);
 select.value='example-0';pool.pick('coastal-cruise','example-0');extra.querySelector=()=>null;
 assert.equal(refresh('coastal-cruise','09:00'),275);assert.doesNotMatch(extra.innerHTML,/data-pool-units/);
}
console.log('Guest controls EN/AR passed · banner, video, options, 0/1/4/5/10 remaining, boat and guest totals')
