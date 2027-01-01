// HAUNTERS V2. Keep room secrets outside the member-readable game tree.
// All multi-path patches below are applied with a single update at the database root.
import { ref, onValue, get, update, remove, set, serverTimestamp } from 'firebase/database';

const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
const codePattern = /^[A-Z0-9]{5}$/;
const at = (db, id, path) => ref(db, 'games/' + id + '/' + path);
const active = status => status === 'waiting' || status === 'playing';
const denied = e => /permission/i.test(e?.code || e?.message || '');
const player = (u, ready, avatar) => ({
  name: (u.displayName || (ready ? 'Host' : 'Player')).slice(0,40),
  ready, alive:true, health:100, ...(avatar ? {avatar} : {}),
});

async function roomKey(id, password, salt) {
  if (!password?.trim()) throw Error('Enter a password for this private room.');
  if (!globalThis.crypto?.subtle) throw Error('Use HTTPS or localhost for private rooms.');
  if (!/^[0-9a-f]{32}$/.test(salt || '')) throw Error('This room needs to be recreated with the V2 update.');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name:'PBKDF2', hash:'SHA-256', iterations:600000,
    salt:encoder.encode('HAUNTERS-v2/' + id + '/' + salt),
  }, key, 256);
  return hex(new Uint8Array(bits));
}

export async function createRoom(db, id, fields, center, u, avatar, password) {
  if (!codePattern.test(id)) throw Error('Invalid room code.');
  const meta = { ...fields, host:u.uid, version:2, status:'waiting', createdAt:serverTimestamp() };
  const path = 'games/' + id;
  const writes = {
    [path+'/meta']:meta, [path+'/config/center']:{lat:center.lat, lng:center.lng},
    [path+'/players/'+u.uid]:player(u,true,avatar), ['users/'+u.uid+'/activeGameId']:id,
  };
  if (meta.pub) {
    writes['lobby/'+id] = { name:meta.name, host:u.uid, radius:meta.radius, max:meta.max, createdAt:meta.createdAt, open:true };
  } else {
    meta.salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    writes['roomAccess/'+id+'/key'] = await roomKey(id, password, meta.salt);
  }
  await update(ref(db),writes);
}

export async function joinRoom(db, id, u, avatar, password) {
  if (!codePattern.test(id)) throw Error('Enter the five-character room code.');
  const meta = (await get(at(db,id,'meta'))).val();
  if (!meta) throw Error('Game not found.');
  if (meta.status !== 'waiting') throw Error('This game has already started or ended.');
  if (Date.now() - meta.createdAt > 6*3600e3) throw Error('This game has expired.');
  const activePath = 'users/'+u.uid+'/activeGameId';
  // Opening an invitation twice must never replace a player or reset ready state.
  try {
    if ((await get(at(db,id,'players/'+u.uid+'/ready'))).exists()) {
      await set(ref(db,activePath),id);
      return;
    }
  } catch (error) { if (!denied(error)) throw error; }
  const proof = 'roomAccess/'+id+'/proof/'+u.uid;
  const writes = { ['games/'+id+'/players/'+u.uid]:player(u,false,avatar), [activePath]:id };
  if (!meta.pub) writes[proof] = await roomKey(id,password,meta.salt);
  try { await update(ref(db),writes); }
  catch (error) {
    if (denied(error)) throw Error(meta.pub ? 'Cannot join this room. Check that it is still waiting.' :
      'Could not join. Check the private password and that the room is still waiting.');
    throw error;
  }
  // Server rules require a fresh proof and an atomic membership creation.
  // Leave, start and close also remove any proof left by an interrupted connection.
  if (!meta.pub) await remove(ref(db,proof)).catch(()=>{});
}

export function leaveWaitingRoom(db,id,uid) {
  return update(ref(db),{
    ['games/'+id+'/players/'+uid]:null,
    ['users/'+uid+'/activeGameId']:null,
    ['roomAccess/'+id+'/proof/'+uid]:null,
  });
}

export function startRoom(db,id,meta,orderedIds) {
  const path = 'games/'+id;
  const changes = {
    [path+'/meta/status']:'playing', [path+'/meta/startedAt']:serverTimestamp(),
    ['roomAccess/'+id]:null,
  };
  orderedIds.forEach((uid,i) => {
    const p = path+'/players/'+uid+'/';
    changes[p+'role'] = i<meta.haunters ? 'haunter' : 'civilian';
    changes[p+'health'] = 100;
    changes[p+'alive'] = true;
  });
  if (meta.pub) changes['lobby/'+id+'/open'] = false;
  return update(ref(db),changes);
}

export function closeRoom(db,id,g,winner) {
  const path='games/'+id+'/';
  const changes = {
    [path+'meta/status']:winner ? 'ended' : 'cancelled',
    [path+'meta/endedAt']:serverTimestamp(),
    [path+'config']:null, [path+'powerups']:null,
    ['roomAccess/'+id]:null, ['tagHolds/'+id]:null,
  };
  if (winner) changes[path+'meta/winner']=winner;
  if (g.meta.pub) changes['lobby/'+id]=null;
  for (const uid of Object.keys(g.players || {})) {
    for (const field of ['lat','lng','ts','fixAt','acc']) changes[path+'players/'+uid+'/'+field]=null;
  }
  return update(ref(db),changes);
}

export function liveView(game) {
  if (!game?.meta) return null;
  // Existing map, power-ups and spectator logic all consume meta.center in memory.
  const center = game.config?.center;
  const ok = Number.isFinite(center?.lat) && Number.isFinite(center?.lng);
  return { ...game, meta:{...game.meta, center:ok ? center : undefined} };
}

// A closed game revokes read access to its live snapshot. Read only this user's
// role and survival flag for the result screen, including after a page refresh.
export function observeMatch(db,id,uid,emit,fail) {
  if (!codePattern.test(id)) { emit(null); return ()=>{}; }
  let stopped=false, liveStop, finishing=false;
  const deliver = value => { if (!stopped) emit(value); };
  const error = e => { if (!stopped) fail(e); };
  async function results(meta) {
    if (finishing || stopped) return;
    finishing=true;
    liveStop?.();
    const read = key => get(at(db,id,'players/'+uid+'/'+key)).then(s=>s.val());
    try {
      const [role,alive] = await Promise.all([read('role'),read('alive')]);
      deliver({meta,players:typeof alive==='boolean' ? {[uid]:{role,alive}} : {}});
    } catch(e) { error(e); }
  }
  const metaStop = onValue(at(db,id,'meta'), snap => {
    const meta=snap.val();
    if (!meta) { deliver(null); return; }
    if (!active(meta.status)) { void results(meta); return; }
    if (liveStop || finishing) return;
    liveStop=onValue(ref(db,'games/'+id),s=>{
      const game=s.val();
      if (!game?.meta || stopped || finishing) return;
      if (!active(game.meta.status)) { void results(game.meta); return; }
      deliver(liveView(game));
    }, async e=>{
      if (stopped || finishing) return;
      try {
        const last=(await get(at(db,id,'meta'))).val();
        if (stopped || finishing) return;
        if (last && !active(last.status)) { void results(last); return; }
        if (denied(e)) deliver(null); else error(e);
      } catch(err) { error(err); }
    });
  },error);
  return ()=>{ stopped=true; liveStop?.(); metaStop(); };
}

export const beginTag = (db,id,uid,target) =>
  set(ref(db,'tagHolds/'+id+'/'+uid), {target,since:serverTimestamp()});
export const cancelTag = (db,id,uid) =>
  remove(ref(db,'tagHolds/'+id+'/'+uid)).catch(()=>{});

// The server checks the hold, both live fixes and the current shield at commit.
// The update touches only the three permitted player fields, or only the shield.
// If two tags race, the losing client gets a denial and never overwrites the winner.
export function finishTag(db,id,uid,target,shielded) {
  const path='games/'+id+'/';
  const changes = { ['tagHolds/'+id+'/'+uid]:null };
  if (shielded) changes[path+'powerups/effects/'+target+'/energyShield']=null;
  else {
    const p=path+'players/'+target+'/';
    changes[p+'health']=0;
    changes[p+'alive']=false;
    changes[p+'by']=uid;
  }
  return update(ref(db),changes);
}
