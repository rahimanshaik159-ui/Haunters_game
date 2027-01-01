import {useEffect,useRef,useState} from 'react';import {useParams,Link,useNavigate} from 'react-router-dom';
import {ref,onValue,update,set,remove,onDisconnect} from 'firebase/database';
import {doc,setDoc,increment} from 'firebase/firestore';
import {MapContainer,TileLayer,Circle,Polyline,useMap} from 'react-leaflet';
import AvatarMarker from '../components/AvatarMarker.jsx';
import {observeMatch,startRoom,leaveWaitingRoom,closeRoom} from '../services/matchV2.js';
import {useTagHold} from '../hooks/useTagHold.js';
import {db,fs} from '../services/firebase';import {useUser} from '../App.jsx';import {cfg} from '../config';
import {dist,bearing,dir,elapsed,zoneAt,nextShrink,fmt,route} from '../services/gameplay';
import Ad from '../components/Ad.jsx';
import {useGps} from '../hooks/useGps';import {usePowerUps} from '../hooks/usePowerUps';
import GpsStatus from '../components/GpsStatus.jsx';import PowerUpPanel from '../components/PowerUpPanel.jsx';import PowerUpMapLayers from '../components/PowerUpMapLayers.jsx';
import {serverNow} from '../services/powerupActions';
import {killCandidates} from '../services/killEligibility.js';
const G=cfg.game;
function Follow({p}){const m=useMap();useEffect(()=>{if(p)m.setView([p.lat,p.lng],m.getZoom());},[!!p]);return null;}
export default function Room(){
 const {id}=useParams(),u=useUser(),nv=useNavigate();const [g,setG]=useState(undefined);
 const [problem,setProblem]=useState('');
 useEffect(()=>{
   setG(undefined); setProblem('');
   return observeMatch(db,id,u.uid,setG,()=>{ setG(null);setProblem('This room is unavailable. Check your connection or rejoin.'); });
 },[id,u.uid]);
 const status=g?.meta?.status;
 const playing=status==='playing';
 const myState=g?.players?.[u.uid];
 const latest=useRef(g);latest.current=g;
 const isHost=g?.meta?.host===u.uid;
 // One host end check works in Play and Spectator. Closing also clears sensitive data.
 useEffect(()=>{
   if(!playing || !isHost)return;
   let pending=false,stopped=false;
   const timer=setInterval(async()=>{
     const current=latest.current;
     if(stopped || pending || current?.meta?.status!=='playing')return;
     const anyAlive=Object.values(current.players||{}).some(p=>p.role==='civilian' && p.alive);
     if(anyAlive && elapsed(current.meta,serverNow())<current.meta.duration*60)return;
     pending=true;
     try{await closeRoom(db,id,current,anyAlive?'civilians':'haunters');}
     catch{pending=false;if(!stopped)setProblem('Match close failed. Retrying…');}
   },1000);
   return()=>{stopped=true;clearInterval(timer);};
 },[playing,isHost,id]);
 useEffect(()=>{const me=g?.players?.[u.uid],status=g?.meta?.status;if(!me||!status)return;const activeRef=ref(db,`users/${u.uid}/activeGameId`);if(status==='waiting'||status==='playing')set(activeRef,id).catch(()=>{});else remove(activeRef).catch(()=>{});},[id,u.uid,g?.meta?.status,Boolean(g?.players?.[u.uid])]);
 useEffect(()=>{
   if(!myState?.alive || (status!=='waiting' && status!=='playing'))return;
   const r=ref(db,`games/${id}/players/${u.uid}/online`);
   let stopped=false;
   const stop=onValue(ref(db,'.info/connected'),snap=>{
     if(snap.val()!==true)return;
     onDisconnect(r).set(false).then(()=>{if(!stopped)return set(r,true);})
       .catch(()=>{if(!stopped)setProblem('Could not update player presence. Reconnect to try again.');});
   });
   return()=>{stopped=true;stop();void set(r,false).catch(()=>{});};
 },[id,u.uid,myState?.alive,status==='waiting'||playing]);
 useEffect(()=>{const isPlaying = g?.meta?.status==='playing'; try{ if(window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation==='function'){ window.HAUNTERS.setGameplayOrientation(isPlaying); } }catch{}; return ()=>{ try{ if(window.HAUNTERS && typeof window.HAUNTERS.setGameplayOrientation==='function'){ window.HAUNTERS.setGameplayOrientation(false); } }catch{}; };},[g?.meta?.status]);
 if(g===undefined)return <p className="c">Loading…</p>;
 if(!g||!g.meta)return <div className="c"><p>{problem||'Game not found or membership expired.'}</p><Link to="/dashboard" className="btn">Back</Link></div>;
 const me=g.players?.[u.uid];if(!me)return <div className="c"><p>You are not in this game.</p><Link to={'/join?code='+id} className="btn">Join</Link></div>;
 const s=g.meta.status;
 if(playing && !g.meta.center)return <div className="card">Map centre unavailable. Ask the host to recreate the room. <Link to="/dashboard">Back</Link></div>;
 return <>{problem&&<p role="alert">{problem}</p>}{s==='waiting'?<Wait id={id} g={g} u={u} nv={nv}/>:s==='playing'?(me.alive?<Play id={id} g={g} u={u}/>:<Spectator id={id} g={g} u={u}/>):<Over id={id} g={g} u={u}/>}</>;}
function Wait({id,g,u,nv}){const m=g.meta,ps=Object.entries(g.players||{}),host=m.host===u.uid,[msg,setMsg]=useState('');
 const link=`${cfg.siteUrl}${import.meta.env.BASE_URL.replace(/\/$/,'')}/join?code=${id}`;
 const start=async()=>{if(ps.length<2)return setMsg('Need at least 2 players.');if(m.haunters>=ps.length)return setMsg('Too many haunters for this player count.');
  const ids=ps.map(([k])=>k).sort(()=>Math.random()-.5);
  try{await startRoom(db,id,m,ids);}catch{setMsg('Could not start. Check the current player list and retry.');}
 };
 const cancel=async()=>{
   if(!window.confirm('Are you sure you want to cancel this game?'))return;
   try{await closeRoom(db,id,g,null);nv('/dashboard');}catch{setMsg('Could not cancel the game.');}
 };
 const leave=async()=>{
   try{await leaveWaitingRoom(db,id,u.uid);nv('/dashboard');}catch{setMsg('Could not leave. Refresh and retry.');}
 };
 return <><h1>{m.name}</h1><div className="card"><div className="gid">{id}</div><div className="c">
  <button className="btn sm" onClick={()=>navigator.clipboard.writeText(id)}>Copy ID</button>{' '}
  <button className="btn sm ghost" onClick={()=>navigator.share?navigator.share({title:'HAUNTERS',text:`Join my game: ${id}`,url:link}):navigator.clipboard.writeText(link)}>Share</button>
  <p style={{wordBreak:'break-all'}}>{link}</p></div></div>
  <div className="card"><p>Radius {m.radius} m · {m.duration} min · shrink every {m.shrinkMin} min · {m.haunters} haunter(s) · {m.pub?'Public':'Private'}</p>
  <h3>Players {ps.length}/{m.max}</h3>{ps.map(([k,p])=><div key={k}>{p.name}{k===m.host&&' 👑'} — {p.ready?<span className="ok">ready</span>:'not ready'}</div>)}</div>
  {msg&&<p className="err">{msg}</p>}
  {!host&&<button className="btn g" onClick={()=>update(ref(db,`games/${id}/players/${u.uid}`),{ready:!g.players[u.uid].ready})}>Toggle ready</button>}{' '}
  {host&&<><button className="btn g" onClick={start}>Start Game</button> <button className="btn ghost" onClick={cancel}>Cancel game</button></>}{' '}
  {!host&&<button className="btn ghost" onClick={leave}>Leave</button>}</>;}
  function Play({id,g,u}){const nv=useNavigate(),m=g.meta,me=g.players[u.uid],[err,setErr]=useState(''),[now,setNow]=useState(Date.now()),[rt,setRt]=useState(null);
  const graceR=useRef(false),lastRt=useRef(0),gR=useRef(g),lastDamageFix=useRef(0);const [targetId,setTargetId]=useState(null);
  gR.current=g;
  // GPS: single tracker + throttled ordered Firebase sync live in hooks/useGps (see services/geoTracker.js).
  const {pos,posR,gps,sync,online,retry}=useGps({gameId:id,uid:u.uid,onFix:v=>{
   if(me.role==='haunter'&&v.acc>G.killMaxAcc){
    setErr(`GPS accuracy is ±${Math.round(v.acc)} m. Kills require a fresh fix within ±${G.killMaxAcc} m; eliminations are paused.`);
   }else if(v.acc>G.maxAcc){
    setErr(`GPS accuracy is ±${Math.round(v.acc)} m. Your position is too approximate for safe gameplay updates.`);
   }else{
    setErr('');
   }
  }});
 useEffect(()=>{
  const t=setInterval(()=>{
   const n=serverNow();
   setNow(n);

   const gg=gR.current,mm=gg.meta,p=posR.current;
   const self=gg.players[u.uid];
   const sec=elapsed(mm,n);

   const freshSelf=p&&p.fixAt&&n-p.fixAt>=0&&n-p.fixAt<=G.locationMaxAgeMs;
   const accurateSelf=freshSelf&&p.acc<=G.maxAcc;
   if(p&&(!freshSelf||!accurateSelf)&&me.role==='haunter'&&(!err||err.startsWith('GPS accuracy')||err.startsWith('GPS fix'))){
    setErr(!freshSelf?'GPS fix is stale. Waiting for a fresh location update before allowing eliminations.':`GPS accuracy is ±${Math.round(p.acc)} m. Kills require a fresh fix within ±${G.killMaxAcc} m; eliminations are paused.`);
   }

   // Process each fresh GPS fix at most once for zone damage.
   if(self?.alive&&accurateSelf&&p.fixAt!==lastDamageFix.current){
    lastDamageFix.current=p.fixAt;
    const z=zoneAt(mm,sec);

    if(dist(p,mm.center)-Math.min(p.acc,G.maxAcc)>z&&!graceR.current){
     const h=Math.max(0,(self.health??100)-G.damage);
     update(ref(db,`games/${id}/players/${u.uid}`),
      h<=0?{health:0,alive:false}:{health:h}).catch(()=>setErr('Health update failed. Check your connection.'));
    }
   }


  },1000);

  return()=>clearInterval(t);
 },[id,u.uid]);
 const sec=elapsed(m,now),z=zoneAt(m,sec),zn=zoneAt(m,sec+nextShrink(m,sec)+1),civ=me.role==='civilian';
 const pu=usePowerUps({id,g,u,me,pos,posR,now,graceRef:graceR});
 const killNow=serverNow();
 const killOptions={range:G.killRange,maxAccuracy:G.killMaxAcc,maxAge:G.killLocationMaxAgeMs};
 const candidates=killCandidates(g.players,u.uid,{...pos,role:me.role,alive:me.alive},killNow,killOptions);
 const killStabilityR=useRef(new Map());
 const candidateIds=new Set(candidates.map(([k])=>k));
 for(const key of killStabilityR.current.keys())if(!candidateIds.has(key))killStabilityR.current.delete(key);
 const stableCandidates=candidates.filter(([key])=>{
  const state=killStabilityR.current.get(key)||{count:0,lastSample:null};
  const sample=`${pos?.fixAt||''}:${g.players[key]?.fixAt||''}`;
  if(state.lastSample!==sample){state.count+=1;state.lastSample=sample;killStabilityR.current.set(key,state);}
  return state.count>=2;
 });
 const target=stableCandidates.find(([k])=>k===targetId)||stableCandidates[0];
 const others=civ?Object.entries(g.players).filter(([k,o])=>k!==u.uid&&o.alive&&o.pos!==0&&o.ts&&now-o.ts<15000&&pos&&dist(pos,o)<=pu.alertRadius&&o.role==='haunter'):candidates;
 const alive=Object.values(g.players);const cl=alive.filter(x=>x.role==='civilian'&&x.alive).length;
 const danger=civ&&others[0];
 useEffect(()=>{if(danger&&pos&&Date.now()-lastRt.current>20000){lastRt.current=Date.now();route(pos,m.center).then(setRt);}if(!danger)setRt(null);},[!!danger]);
 const {hold,killNotice,releaseKill,startKill}=useTagHold({
   db,id,uid:u.uid,gR,posR,target,options:killOptions,holdMs:G.killHoldMs,select:setTargetId
 });
 if(!me.alive)return <div className="c card"><h2>You were eliminated 👻</h2><p>{me.health<=0?'Health depleted or caught.':''} Watch the game end or <Link to="/dashboard">leave</Link>.</p><p>Time left {fmt(Math.max(0,m.duration*60-sec))}</p></div>;
 const toC=pos?bearing(pos,m.center):0;
 return <><div className="hud"><div className="card">Role<br/><b style={{color:civ?'var(--cy)':'var(--red)'}}>{me.role.toUpperCase()}</b></div>
  <div className="card">Time left<br/><b>{fmt(Math.max(0,m.duration*60-sec))}</b></div><div className="card">Zone {Math.round(z)} m<br/>shrinks in {fmt(nextShrink(m,sec))}</div>
  
<div className="card">Civilians left<br/><b>{cl}</b></div>

<button
  type="button"
  className="btn ghost"
  onClick={() => {
    const confirmed = window.confirm(
      'Exit this game and return to the dashboard?'
    );

    if (confirmed) {
      nv('/dashboard');
    }
  }}
>
  Exit Game
</button>
</div>
  {!civ&&<div className="kill-panel card"><h3>Hold to eliminate</h3>{stableCandidates.length?<><div className="kill-targets">{stableCandidates.map(([k,o])=><button type="button" className={target?.[0]===k?'selected':''} key={k} onClick={()=>{releaseKill();setTargetId(k);}}>{o.name||'Civilian'} · ~{Math.round(dist(pos,o))} m</button>)}</div><p>{target?.[1]?.name||'Civilian'} is within range. Hold for 3 seconds.</p><button type="button" className="kill-button" onPointerDown={e=>{if(e.isPrimary!==false && e.button===0)startKill();}} onPointerUp={releaseKill} onPointerCancel={releaseKill} onPointerLeave={releaseKill} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();startKill();}}} onKeyUp={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();releaseKill();}}} disabled={!target} aria-busy={hold.active} style={{touchAction:"none"}} aria-label={`Hold to eliminate ${target?.[1]?.name||'Civilian'}`}>KILL<span className="kill-progress" style={{transform:`scaleX(${hold.progress})`}}/></button>{hold.message&&<p className="kill-feedback">{hold.message}</p>}</>:<><p>No Civilian within {G.killRange} m.</p><p className="gps-note">Requires two consecutive fresh GPS validations with accuracy within {G.killMaxAcc} m and fixes no older than {G.killLocationMaxAgeMs/1000} seconds.</p><button type="button" className="kill-button" disabled>KILL</button></>}</div>}
  {!civ&&killNotice&&<p className="kill-feedback" role="status">{killNotice}</p>}
  <div className="bar"><i style={{width:(me.health??100)+'%'}}/></div><small>Health {me.health??100}%</small>
  {err&&<p className="warn">{err}</p>}
  {danger&&<p className="alert">⚠ Haunter within ~{Math.round(dist(pos,danger[1]))} m (±{Math.round(pos.acc)} m). {rt?'Route to safe-zone centre shown (estimate).':`Move ${dir((toC))} toward the zone centre (estimate only).`}</p>}
  {!civ&&others.map(([k,o])=><p className="alert" key={k}>Civilian ~{Math.round(dist(pos,o))} m away</p>)}
  {pos&&dist(pos,m.center)>z&&<p className="alert">Outside safe zone — losing health!</p>}
  <GpsStatus gps={gps} sync={sync} online={online} now={now} onRetry={retry}/>
  <PowerUpPanel pu={pu} pos={pos}/>
  <div className="map"><MapContainer center={[m.center.lat,m.center.lng]} zoom={16} style={{height:'100%'}}><TileLayer url={cfg.tiles} attribution={cfg.attribution}/>
   <Circle center={[m.center.lat,m.center.lng]} radius={z} pathOptions={{color:'#ff2d4a'}}/>
   <Circle center={[m.center.lat,m.center.lng]} radius={zn} pathOptions={{color:'#22c55e',dashArray:'6',fill:false}}/>
   {pos&&<AvatarMarker position={pos} uid={u.uid} name={me.name} avatar={me.avatar} team={me.role} heading={toC} alive={true} />}
   {pos&&<Circle center={[pos.lat,pos.lng]} radius={pos.acc} pathOptions={{weight:1,opacity:.4}}/>}
   {(!civ?others:[]).map(([k,o])=><AvatarMarker key={k} position={o} uid={k} name={o.name} avatar={o.avatar} team={o.role} heading={o.heading||0} alive={o.alive} />)}
   {rt&&<Polyline positions={rt} pathOptions={{color:'#22c55e'}}/>}<PowerUpMapLayers pu={pu}/><Follow p={pos}/></MapContainer></div>
  <small>Green dashed = next zone. Positions are approximate GPS estimates; routes are suggestions, not verified safe.</small></>;}
function Spectator({id,g,u}){const m=g.meta,players=Object.entries(g.players||{}),civilians=players.filter(([,p])=>p.role==='civilian'&&p.alive).length,[now,setNow]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);const sec=elapsed(m,now);const z=zoneAt(m,sec);return <div className="spectator card"><h1>SPECTATOR MODE</h1><p><b>YOU HAVE BEEN ELIMINATED</b></p><p>You are now spectating the match.</p><p>Time remaining: {fmt(Math.max(0,m.duration*60-sec))} · Civilians remaining: {civilians}</p><div className="map spectator-map"><MapContainer center={[m.center.lat,m.center.lng]} zoom={16} style={{height:'100%'}}><TileLayer url={cfg.tiles} attribution={cfg.attribution}/><Circle center={[m.center.lat,m.center.lng]} radius={z} pathOptions={{color:'#ff2d4a'}}/>{players.filter(([,p])=>p.alive&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)).map(([k,p])=><AvatarMarker key={k} position={p} uid={k} name={p.name} avatar={p.avatar} team={p.role} alive={p.alive}/> )}</MapContainer></div><div className="spectator-list"><h3>Active players</h3>{players.filter(([,p])=>p.alive).map(([k,p])=><span key={k}>{p.name||'Player'}{p.role==='haunter'?' · Haunter':''}</span>)}</div><Link className="btn ghost" to="/dashboard">Leave match</Link></div>;}
function Over({id,g,u}){const m=g.meta,me=g.players[u.uid],done=useRef(false);const won=m.winner==='civilians'?me.role==='civilian'&&me.alive:m.winner==='haunters'&&me.role==='haunter';
 const mins=Math.round(((m.endedAt||Date.now())-(m.startedAt||Date.now()))/60000);

 useEffect(()=>{if(done.current||!fs||!m.winner)return;done.current=true;const k='h_'+id;if(localStorage.getItem(k))return;localStorage.setItem(k,1);
  setDoc(doc(fs,'profiles',u.uid),{games:increment(1),wins:increment(won?1:0),xp:increment(50+(won?100:0)+mins)},{merge:true}).catch(()=>{});},[]);
 return <div className="c card"><h1>{m.winner?`${m.winner.toUpperCase()} WIN`:'Game cancelled'}</h1>{m.winner&&<><p>You were a {me.role} — {won?'victory! 🏆':'defeat'}</p><p>Match length: {mins} min · XP earned: {50+(won?100:0)+mins}</p></>}
  <Link className="btn" to="/dashboard">Return to Lobby</Link> <Link className="btn ghost" to="/create">Play Again</Link><Ad/></div>;}
