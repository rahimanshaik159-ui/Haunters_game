import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusChip } from '../components/ui/StatusChip';

const abilities = [
  // Civilian
  { id: 'ghostClock', name: 'Ghost Clock', team: 'civilian', icon: '👻', duration: '60s', cooldown: '25s', desc: 'Invisible to Haunter Vision, Sonar Pulse and Blood Trail.' },
  { id: 'adrenaline', name: 'Adrenaline Rush', team: 'civilian', icon: '⚡', duration: '60s', cooldown: '30s', desc: 'Sprint window: no zone damage while you really move, and a 20m Haunter warning radius.' },
  { id: 'energyShield', name: 'Energy Shield', team: 'civilian', icon: '🛡️', duration: '60s', cooldown: '30s', desc: 'Absorbs one Haunter elimination hit, then breaks. Expires if unused.' },
  { id: 'hologramDecoy', name: 'Hologram Decoy', team: 'civilian', icon: '🔮', duration: '60s', cooldown: '25s', desc: 'A drifting fake signal that Haunters see on the map.' },
  { id: 'empBlast', name: 'EMP Blast', team: 'civilian', icon: '💥', duration: '60s', cooldown: '30s', desc: 'Jams Haunter detection abilities inside 30m radius.' },
  { id: 'safeBubble', name: 'Safe Bubble', team: 'civilian', icon: '🫧', duration: '60s', cooldown: '25s', desc: 'Civilians inside resist Sonar, Blood Trail and Fear Wave.' },
  // Haunter
  { id: 'haunterVision', name: 'Haunter Vision', team: 'haunter', icon: '👁️', duration: '60s', cooldown: '25s', desc: 'Reveals Civilians within 50m of you.' },
  { id: 'bloodRush', name: 'Blood Rush', team: 'haunter', icon: '🩸', duration: '60s', cooldown: '30s', desc: 'Sprint window: no zone damage while you really move, and a 20m Civilian alert radius.' },
  { id: 'sonarPulse', name: 'Sonar Pulse', team: 'haunter', icon: '📡', duration: '60s', cooldown: '20s', desc: 'Pulse that reveals Civilians within 60m radius.' },
  { id: 'fearWave', name: 'Fear Wave', team: 'haunter', icon: '😱', duration: '60s', cooldown: '25s', desc: 'Civilians within 20m are frightened: abilities locked, sprint grace lost.' },
  { id: 'shadowClone', name: 'Shadow Clone', team: 'haunter', icon: '🕷️', duration: '60s', cooldown: '25s', desc: 'A drifting fake Haunter signal that Civilians see on the map.' },
  { id: 'bloodTrail', name: 'Blood Trail', team: 'haunter', icon: '🩸', duration: '60s', cooldown: '25s', desc: 'Highlights the last ~20s of movement of Civilians within 50m.' },
];

const rules = [
  'GPS accuracy is never altered. Speed boosts cannot make you physically faster.',
  'KILL rules do not change: 10m range, 3-second hold, GPS accuracy ≤ 5m, fresh fix within 10s.',
  'Energy Shield absorbs one completed Haunter elimination hit, then breaks.',
  'Ghost Clock hides you from Haunter Vision, Sonar Pulse and Blood Trail, but not from normal proximity rules.',
  'Safe Bubble protects Civilians inside from Sonar Pulse, Blood Trail and Fear Wave, but not from Haunter Vision or KILL.',
  'EMP Blast switches off Haunter detection abilities for Haunters inside the 30m radius.',
  'Fear Wave locks abilities of frightened Civilians while they stay inside the 20m radius.',
  'Decoys are map signals only. They are not players and can never be eliminated.',
  'You can only collect and use power-ups while alive and the match is running.',
  'Do not spoof GPS or look at your phone while crossing roads.',
];

const gameplaySteps = [
  { step: 1, title: 'Join a Game', desc: 'Enter the Game ID provided by the host or browse public games.' },
  { step: 2, title: 'Wait for Start', desc: 'Host assigns roles (Haunter/Civilian). Wait for the match to begin.' },
  { step: 3, title: 'Play Your Role', desc: 'Civilians: stay in the safe zone, avoid Haunters. Haunters: hunt Civilians within range.' },
  { step: 4, title: 'Use Power-Ups', desc: 'Collect glowing orbs on the map (cyan for Civilians, red for Haunters). Tap to activate.' },
  { step: 5, title: 'Survive or Eliminate', desc: 'Civilians survive until timer ends. Haunters eliminate all Civilians to win.' },
];

export default function HowToPlay() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg-page)] text-[var(--fg-primary)]">
      <nav className="border-b border-[var(--border-primary)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">How to Play</h1>
          <Link to="/dashboard" className="btn ghost text-sm">Dashboard</Link>
        </div>
      </nav>

      <main className="p-4 md:p-6 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">How to Play HAUNTERS</h1>
          <p className="text-[var(--fg-muted)]">Real-world multiplayer survival. Hunt or survive in your city.</p>
        </div>

        {/* Game Flow */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Game Flow</h2>
          <div className="space-y-4">
            {gameplaySteps.map((step) => (
              <div key={step.step} className="flex gap-4 p-4 bg-[var(--panel)] border border-[var(--border-primary)] rounded-2xl">
                <div className="w-10 h-10 rounded-xl bg-[var(--haunter)] text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                  {step.step}
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{step.title}</h3>
                  <p className="text-[var(--fg-muted)]">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Choose Your Side</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card variant="haunter" padding="lg">
              <h3 className="text-2xl font-extrabold text-[var(--haunter)] mb-4">👻 HAUNTER</h3>
              <p className="text-[var(--fg-muted)] mb-4">Hunt civilians. Use Sonar Pulse, Blood Trail, and Fear Wave to track and corner your prey. Eliminate with precision.</p>
              <ul className="space-y-2 text-[var(--fg-muted)]">
                <li className="flex items-center gap-3"><StatusChip variant="haunter" size="xs" dot /> Eliminate civilians within 10m range</li>
                <li className="flex items-center gap-3"><StatusChip variant="haunter" size="xs" dot /> Sonar Pulse reveals nearby civilians</li>
                <li className="flex items-center gap-3"><StatusChip variant="haunter" size="xs" dot /> Blood Trail shows movement history</li>
                <li className="flex items-center gap-3"><StatusChip variant="haunter" size="xs" dot /> Fear Wave disables civilian abilities</li>
              </ul>
            </Card>
            <Card variant="civilian" padding="lg">
              <h3 className="text-2xl font-extrabold text-[var(--civilian)] mb-4">🏃 CIVILIAN</h3>
              <p className="text-[var(--fg-muted)] mb-4">Survive until the timer runs out. Stay in the safe zone. Use Ghost Clock, Energy Shield, and Adrenaline to evade Haunters.</p>
              <ul className="space-y-2 text-[var(--fg-muted)]">
                <li className="flex items-center gap-3"><StatusChip variant="civilian" size="xs" dot /> Stay inside the shrinking safe zone</li>
                <li className="flex items-center gap-3"><StatusChip variant="civilian" size="xs" dot /> Collect power-ups (cyan orbs)</li>
                <li className="flex items-center gap-3"><StatusChip variant="civilian" size="xs" dot /> Watch for Haunter proximity alerts</li>
                <li className="flex items-center gap-3"><StatusChip variant="civilian" size="xs" dot /> Use Energy Shield to block one hit</li>
              </ul>
            </Card>
          </div>
        </section>

        {/* Abilities */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Abilities (Power-Ups)</h2>
          <div className="space-y-4">
            {abilities.filter(a => a.team === 'civilian').map((ability) => (
              <Card key={ability.id} variant="civilian" padding="lg" className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--civilian-soft)] flex items-center justify-center text-2xl flex-shrink-0">{ability.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg">{ability.name}</h3>
                    <StatusChip variant="civilian" size="sm">Civilian</StatusChip>
                  </div>
                  <p className="text-[var(--fg-muted)] text-sm mb-2">{ability.desc}</p>
                  <div className="flex gap-4 text-xs text-[var(--fg-muted)]">
                    <span>Duration: {ability.duration}</span>
                    <span>Cooldown: {ability.cooldown}</span>
                  </div>
                </div>
              </Card>
            ))}
            {abilities.filter(a => a.team === 'haunter').map((ability) => (
              <Card key={ability.id} variant="haunter" padding="lg" className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--haunter-soft)] flex items-center justify-center text-2xl flex-shrink-0">{ability.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg">{ability.name}</h3>
                    <StatusChip variant="haunter" size="sm">Haunter</StatusChip>
                  </div>
                  <p className="text-[var(--fg-muted)] text-sm mb-2">{ability.desc}</p>
                  <div className="flex gap-4 text-xs text-[var(--fg-muted)]">
                    <span>Duration: {ability.duration}</span>
                    <span>Cooldown: {ability.cooldown}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Rules */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Important Rules</h2>
          <ol className="space-y-3">
            {rules.map((rule, i) => (
              <li key={i} className="flex gap-3 p-3 bg-[var(--panel)] border border-[var(--border-primary)] rounded-xl">
                <span className="w-6 h-6 rounded-full bg-[var(--haunter)] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{i + 1}</span>
                <p className="text-[var(--fg-primary)] flex-1">{rule}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* GPS & Safety */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-6">GPS & Safety</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card variant="elevated" padding="lg">
              <h3 className="font-bold mb-2">GPS Requirements</h3>
              <ul className="space-y-2 text-[var(--fg-muted)]">
                <li>• Enable "Precise Location" in device settings</li>
                <li>• Play outdoors with clear sky for best GPS</li>
                <li>• Haunters need ≤5m accuracy for eliminations</li>
                <li>• GPS fix must be fresh (≤10 seconds old)</li>
              </ul>
            </Card>
            <Card variant="elevated" padding="lg">
              <h3 className="font-bold mb-2">Safety First</h3>
              <ul className="space-y-2 text-[var(--fg-muted)]">
                <li>• Never play while driving or crossing roads</li>
                <li>• Stay aware of traffic and surroundings</li>
                <li>• Don't trespass on private property</li>
                <li>• Emergency Exit button available in-game</li>
              </ul>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}

export default HowToPlay;