import {useEffect, useRef, useState} from 'react';
import {isKillEligible} from '../services/killEligibility.js';
import {serverNow} from '../services/powerupActions.js';
import {shieldActive} from '../services/powerups.js';
import {beginTag, cancelTag, finishTag} from '../services/matchV2.js';

const idle={active:false,progress:0,message:''};
export function useTagHold({db,id,uid,gR,posR,target,options,holdMs,select}) {
  const current=useRef(null);
  const [hold,setHold]=useState(idle);
  const [notice,setNotice]=useState('');
  function eligible(targetId) {
    const game=gR.current, me=game?.players?.[uid], other=game?.players?.[targetId];
    const now=serverNow();
    if (game?.meta?.status!=='playing' || !me?.online || !other?.online || !posR.current) return false;
    const pair={attackerId:uid,targetId,target:other,now,...options};
    return isKillEligible({...pair,attacker:me}) && isKillEligible({...pair,attacker:{...me,...posR.current}});
  }
  function stop(attempt, message='', clearRemote=true) {
    if (!attempt || current.current!==attempt) return;
    current.current=null;
    clearInterval(attempt.timer);
    if (clearRemote && !attempt.submitted) void cancelTag(db,id,uid);
    setHold(idle);
    setNotice(message);
  }
  function releaseKill() {
    const a=current.current;
    if (a && !a.completed) stop(a,'Hold cancelled.');
  }
  async function commit(a) {
    if (current.current!==a || a.submitted) return;
    if (!eligible(a.victim)) return stop(a,'Tag cancelled. Check distance and GPS.');
    a.submitted=true;
    clearInterval(a.timer);
    const shielded=shieldActive(gR.current.powerups?.effects,a.victim,serverNow());
    try {
      await finishTag(db,id,uid,a.victim,shielded);
      if (current.current!==a) return;
      stop(a,shielded ? 'Energy Shield absorbed the tag.' : 'Civilian eliminated.',false);
      if (!shielded) navigator.vibrate?.([80,40,80]);
    } catch {
      if (current.current!==a) return;
      void cancelTag(db,id,uid);
      stop(a,'Tag cancelled. The match, shield or GPS changed. Try again.',false);
    }
  }
  function startKill() {
    if (!target || current.current) return;
    const victim=target[0];
    if (!eligible(victim)) return setNotice('Waiting for both players to sync fresh, accurate GPS.');
    select(victim);
    setNotice('');
    const a={victim,start:performance.now(),acked:null,completed:false,submitted:false};
    current.current=a;
    setHold({active:true,progress:0,message:'Holding… 3 seconds'});
    // Keep pointer-up and keyboard cancel enabled while the button is held.
    // The server starts its own timer. A delayed response must never shorten it.
    beginTag(db,id,uid,victim).then(()=>{
      if (current.current===a) a.acked=performance.now();
    }).catch(()=>stop(a,'Could not start tag. Check GPS and connection.'));
    a.timer=setInterval(()=>{
      if (current.current!==a) return;
      if (!eligible(victim) || document.hidden) return stop(a,'Tag cancelled. Target or GPS changed.');
      const now=performance.now(), elapsed=now-a.start;
      if (elapsed>6300) return stop(a,'Tag timed out. Try again.');
      a.completed=elapsed>=holdMs;
      setHold({active:true,progress:Math.min(1,elapsed/holdMs),
        message:a.completed ? 'Confirming tag…' : 'Holding… '+Math.ceil((holdMs-elapsed)/1000)+' seconds'});
      if (a.completed && a.acked!==null && now-a.acked>=holdMs) void commit(a);
    },40);
  }
  useEffect(()=>{
    const cancel=()=>stop(current.current,'Hold cancelled.');
    const visibility=()=>{ if (document.hidden) cancel(); };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',cancel);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('blur',cancel);
      const a=current.current;
      current.current=null;
      if (a) {
        clearInterval(a.timer);
        if (!a.submitted) void cancelTag(db,id,uid);
      }
    };
  },[db,id,uid]);
  return {hold,killNotice:notice,startKill,releaseKill};
}
