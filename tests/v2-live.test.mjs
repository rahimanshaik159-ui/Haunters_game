import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
let tg

try {
  tg=require(process.env.TARGARYEN_PATH || 'targaryen')
} catch {}

const opts={skip:!tg && 'Install targaryen@3 for rules tests'}

const rules=JSON.parse(readFileSync(new URL('../firebase/database.rules.json',import.meta.url)))

function can(patch,hp=100,uid='civ',status='playing'){
  const civ={name:'Player',ready:true,role:'civilian',alive:hp>0,health:hp,online:true}
  const G={meta:{host:'host',status},players:{civ,host:{...civ,role:'haunter'}}}
  return tg.database(rules,{games:{G}}).as({uid}).update('/games/G/players/civ',patch).allowed
}

test('V2 presence',opts,()=>{
  assert(can({online:false}))
  assert(!can({online:'yes'}))
  assert(!can({online:false},100,'host'))
})

test('V2 zone damage',opts,()=>{
  assert(can({health:98}))
  assert(!can({health:100},98))
  assert(!can({health:50}))
  assert(!can({health:98},100,'host'))
})

test('V2 zero health and elimination must be simultaneous',opts,()=>{
  assert(can({health:0,alive:false},2))
  assert(!can({health:0},2))
  assert(!can({alive:false},2))
  assert(!can({health:0,alive:false},100))
})

test('V2 no resurrection, role change or damage after end',opts,()=>{
  assert(!can({alive:true,health:100},0))
  assert(!can({health:98,role:'haunter'}))
  assert(!can({health:98},100,'civ','ended'))
})
