import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { liveView } from '../src/services/matchV2.js';
import { offsetLatLng } from '../src/services/geomath.js';
const require=createRequire(import.meta.url);
const tg=require(process.env.TARGARYEN_PATH || 'targaryen');
const rules=JSON.parse(readFileSync(new URL('../firebase/database.rules.json',import.meta.url)));
const now=1700000000000, key='a'.repeat(64), wrong='b'.repeat(64);
const center={lat:17.41,lng:78.41};
const gps={...center,fixAt:now-100,ts:now,acc:3};
const fresh={name:'Runner',ready:false,alive:true,health:100};
const runner={...fresh,online:true,...gps,role:'civilian'};
const host={...runner,name:'Host',role:'haunter'};
const room=(opts={})=>({
  games:{G:{
    meta:{name:'Round',version:2,host:'h',status:'playing',pub:false,duration:30,startedAt:now-5000,...opts.meta},
    config:{center},players:{h:{...host,...opts.attacker},c:{...runner,...opts.target},other:runner},
    ...opts.game,
  }},
  roomAccess:{G:{key}},
  tagHolds:{G:{h:{target:'c',since:now-3100,...opts.hold}}},
});
const db=(state,uid)=>tg.database(rules,state,now).as(uid ? {uid} : null).with({now});
const read=(state,u,path)=>db(state,u).read('/'+path,{now}).allowed;
const patch=(state,u,values)=>db(state,u).update('/',values,{now}).allowed;
const write=(state,u,path,value)=>db(state,u).write('/'+path,value,{now}).allowed;
const waiting=()=>room({meta:{status:'waiting'}});
const entry={'games/G/players/j':fresh,'roomAccess/G/proof/j':key,'users/j/activeGameId':'G'};
const tag={'games/G/players/c/health':0,'games/G/players/c/alive':false,'games/G/players/c/by':'h','tagHolds/G/h':null};
const hit=opts=>patch(room(opts),'h',tag);
const shield={powerups:{effects:{c:{energyShield:{type:'energyShield',team:'civilian',at:now-500,endsAt:now+59500}}}}};

test('V2 private entry requires the matching proof and player in one update',()=>{
  assert(patch(waiting(),'j',entry));
  assert(!patch(waiting(),'j',{...entry,'roomAccess/G/proof/j':wrong}));
  assert(!write(waiting(),'j','games/G/players/j',fresh));
  assert(!write(waiting(),'j','roomAccess/G/proof/j',key));
  assert(!patch(waiting(),'other',entry));
  assert(!patch(room(),'j',entry));
  assert(!patch(waiting(),null,entry));
  const old=waiting(); old.roomAccess.G.proof={j:key};
  assert(!write(old,'j','games/G/players/j',fresh));
});
test('V2 room credentials and verification data are outside member reads',()=>{
  for(const who of [null,'j','c','h']){
    for(const p of ['roomAccess','roomAccess/G','roomAccess/G/key','roomAccess/G/proof/c'])
      assert(!read(waiting(),who,p),p);
    assert(!write(waiting(),who,'roomAccess/G/key',wrong));
    assert(!write(waiting(),who,'games/G/passHash',key));
  }
  assert(read(waiting(),'c','games/G'));
  assert(!read(waiting(),'j','games/G/config/center'));
  assert(!read(room({game:{passHash:key}}),'c','games/G'));
  assert(!read(room({meta:{center}}),'j','games/G/meta'));
});
test('V2 public joins stay open without passwords and cannot inject roles or GPS',()=>{
  const state=room({meta:{pub:true,status:'waiting'}});
  assert(write(state,'j','games/G/players/j',fresh));
  for(const edit of [{role:'haunter'},{health:0},{by:'h'},{lat:0},{alive:false},{extra:1}])
    assert(!write(state,'j','games/G/players/j',{...fresh,...edit}));
  assert(write(state,'c','games/G/players/c/ready',true));
  assert(!write(state,'c','games/G/players/c/role','haunter'));
  assert(!write(state,'c','games/G/players/c/health',20));
  assert(!write(state,'c','games/G/meta/center',center));
});
test('V2 server timestamps bind a three-second hold to a live target',()=>{
  const start={target:'c',since:now};
  assert(write(room(),'h','tagHolds/G/h',start));
  assert(!write(room(),'h','tagHolds/G/h',{...start,since:now-3000}));
  assert(!write(room(),'c','tagHolds/G/h',start));
  assert(!write(room(),'other','tagHolds/G/other',start));
  assert(!write(room(),'h','tagHolds/G/h',{target:'h',since:now}));
  assert(!write(room({target:{alive:false}}),'h','tagHolds/G/h',start));
  assert(!write(room({target:{lat:20}}),'h','tagHolds/G/h',start));
});
test('V2 a tag changes only the three elimination fields and consumes the hold',()=>{
  assert(hit());
  const db0=db(room(),'h');
  const res=db0.update('/',tag,{now});
  assert.deepEqual(res.newDatabase.root.$value().games.G.players.c,{...runner,health:0,alive:false,by:'h'});
  assert(!res.newDatabase.root.$value().tagHolds?.G?.h);
  for(const k of Object.keys(tag)){
    const incomplete={...tag};delete incomplete[k];
    assert(!patch(room(),'h',incomplete),k);
  }
  for(const k of ['name','avatar','role','lat','acc','other','ready','online']){
    assert(!patch(room(),'h',{...tag,['games/G/players/c/'+k]:1}),k);
  }
  assert(!write(room(),'h','games/G/players/c',{...runner,health:0,alive:false,by:'h'}));
  assert(!patch(room(),'other',tag));
  assert(!patch(room(),null,tag));
});
test('V2 early, expired, redirected, cancelled and repeated tags fail',()=>{
  assert(!hit({hold:{since:now-2999}}));
  assert(hit({hold:{since:now-3000}}));
  assert(!hit({hold:{since:now-6501}}));
  assert(!hit({hold:{target:'other'}}));
  assert(!patch({...room(),tagHolds:{}},'h',tag));
  assert(!hit({target:{by:'h',health:0,alive:false}}));
  for(const status of ['waiting','ended','cancelled'])assert(!hit({meta:{status}}));
});
test('V2 both roles and both GPS readings are rechecked when completing a tag',()=>{
  for(const side of ['attacker','target']){
    for(const change of [{alive:false},{online:false},{role:side==='attacker'?'civilian':'haunter'},
      {acc:5.01},{acc:-1},{fixAt:now-3001},{fixAt:now+500},{lat:18},{lng:80}])
      assert(!hit({[side]:change}),side+' '+JSON.stringify(change));
  }
  assert(hit({attacker:{acc:5},target:{acc:5}}));
});
test('V2 range guard includes 10 metres and rejects clearly out-of-range tags',()=>{
  for(const point of [center,{lat:0,lng:0},{lat:-48,lng:-2},{lat:65,lng:179.99998}]){
    for(const bearing of [0,45,90,180,270]){
      assert(hit({attacker:point,target:offsetLatLng(point,bearing,10)}),'10m '+bearing);
      assert(!hit({attacker:point,target:offsetLatLng(point,bearing,10.1)}),'10.1m '+bearing);
    }
  }
});
test('V2 shield absorbs a valid hold and prevents same-hit elimination',()=>{
  const state=room({game:shield});
  const absorb={'games/G/powerups/effects/c/energyShield':null,'tagHolds/G/h':null};
  assert(!patch(state,'h',tag));
  assert(!patch(state,'h',{...tag,...absorb}));
  assert(!write(state,'h','games/G/powerups/effects/c/energyShield',null));
  assert(!patch(room({game:shield,hold:{since:now-2000}}),'h',absorb));
  assert(patch(state,'h',absorb));
});
test('V2 ended and cancelled matches share only the member’s own result fields and safe metadata',()=>{
  for(const status of ['ended','cancelled']){
    const state=room({meta:{status},game:shield});
    for(const who of ['c','h','j',null]){
      for(const path of ['','/players','/players/c','/players/c/lat','/config/center','/powerups','/powerups/effects'])
        assert(!read(state,who,'games/G'+path),path);
    }
    assert(read(state,'c','games/G/players/c/role'));
    assert(read(state,'c','games/G/players/c/alive'));
    assert(!read(state,'h','games/G/players/c/role'));
    assert(!write(state,'h','games/G/meta/status','playing'));
    assert(!write(state,'h','games/G/meta',null));
  }
});
test('V2 private map centre is available in memory without adding it to discovery data',()=>{
  const g=room().games.G;
  assert.deepEqual(liveView(g).meta.center,center);
  assert.equal(g.meta.center,undefined);
  assert.equal(liveView({...g,config:null}).meta.center,undefined);
  assert.equal(liveView(null),null);
});
