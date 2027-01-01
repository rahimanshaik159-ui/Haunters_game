import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const features = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2v20" />
      </svg>
    ),
    title: 'Real World Map',
    description: 'Play on a live map centered on your actual location. OpenStreetMap powered.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    title: 'Team Based',
    description: 'Hunt together as Haunters or survive together as Civilians. Coordinate with your team.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    title: 'Zone Shrinks',
    description: 'The safe zone contracts on a schedule. Keep moving to stay alive.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
    title: 'Live Tracking',
    description: 'See teammates and threats in real-time. GPS-powered proximity alerts.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 9.09 8.26 12 2" />
      </svg>
    ),
    title: 'Power-Ups',
    description: 'Collect abilities on the map. Ghost Clock, Energy Shield, Sonar Pulse and more.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3 7v7" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    title: 'Safe & Fair',
    description: 'GPS validation prevents cheating. Three-second hold eliminates fairly.',
  },
];

function Landing() {
  return (
    <div className="min-h-screen min-h-[100dvh] bg-[var(--bg)] text-[var(--fg-primary)]">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] min-h-[90dvh] flex items-center justify-center px-4 py-12 overflow-hidden">
        {/* Background atmosphere */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[var(--haunter)]/5 rounded-full blur-[150px] animate-pulse-glow-haunter" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[var(--civilian)]/5 rounded-full blur-[150px] animate-pulse-glow" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-[var(--haunter)]/10 to-[var(--civilian)]/10 rounded-full blur-[200px]" />
        </div>

        <div className="relative z-10 container mx-auto px-4 text-center">
          <div className="animate-fade-in mb-8">
            <span className="inline-flex items-center gap-1.5 font-semibold rounded-full border px-3 py-1.5 text-sm gap-1.5 mb-4 bg-[var(--haunter-soft)] text-[var(--haunter)] border border-[var(--haunter)]" style={{ cursor: 'default' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />
              HAUNTERS V2
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 animate-slide-up" style={{ letterSpacing: '-0.03em' }}>
            HAUNTERS
            <br />
            <span className="text-[var(--civilian)]">V2</span>
          </h1>

          <p className="text-lg md:text-xl text-[var(--fg-muted)] max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: '100ms' }}>
            Real-world multiplayer survival. Hunt or survive in your city.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <Link to="/login">
              <Button variant="primary" size="xl" className="w-full sm:w-auto">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 5" />
                </svg>
                <span>Play Now</span>
              </Button>
            </Link>
            <Link to="/how-to-play">
              <Button variant="outline" size="xl" className="w-full sm:w-auto">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
                <span>How to Play</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-[var(--panel)] border-y border-[var(--border-primary)]">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Built for Real-World Survival</h2>
            <p className="text-[var(--fg-muted)] text-lg max-w-2xl mx-auto">Every feature designed for real-world multiplayer survival gameplay.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={feature.title} variant="default" padding="lg" hover className="transition-all duration-300">
                <div className="w-14 h-14 rounded-2xl bg-[var(--panel-2)] flex items-center justify-center text-[var(--civilian)] mb-4 group-hover:text-[var(--haunter)] group-hover:bg-[var(--haunter-soft)] transition-all duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-[var(--fg-muted)] leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 px-4 bg-[var(--bg-page)]">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Choose Your Side</h2>
            <p className="text-[var(--fg-muted)] text-lg max-w-2xl mx-auto">Two roles. Two playstyles. One match.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Haunter Card */}
            <div className="text-center" style={{ background: 'var(--panel)', border: '1px solid var(--haunter)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-8)', boxShadow: '0 0 24px var(--haunter-soft)' }}>
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-[var(--haunter-soft)] border-4 border-[var(--haunter)] flex items-center justify-center">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--haunter)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.7 15.1A8.4 8.4 0 0 1 8.9 3.3 8.5 8.5 0 1 0 20.7 15.1Z" />
                </svg>
              </div>
              <h3 className="text-3xl font-extrabold text-[var(--haunter)] mb-4">HAUNTER</h3>
              <p className="text-[var(--fg-muted)] mb-8 max-w-sm mx-auto">Hunt civilians. Use Sonar Pulse, Blood Trail, and Fear Wave to track and corner your prey. Eliminate with precision.</p>
              <ul className="space-y-3 text-left max-w-sm mx-auto text-[var(--fg-muted)]">
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--haunter)]" /> Eliminate civilians within range</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--haunter)]" /> Sonar Pulse reveals nearby civilians</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--haunter)]" /> Blood Trail shows movement history</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--haunter)]" /> Fear Wave disables civilian abilities</li>
              </ul>
            </div>

            {/* Civilian Card */}
            <div className="text-center" style={{ background: 'var(--panel)', border: '1px solid var(--civilian)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-8)', boxShadow: '0 0 24px var(--civilian-soft)' }}>
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-[var(--civilian-soft)] border-4 border-[var(--civilian)] flex items-center justify-center">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--civilian)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              </div>
              <h3 className="text-3xl font-extrabold text-[var(--civilian)] mb-4">CIVILIAN</h3>
              <p className="text-[var(--fg-muted)] mb-8 max-w-sm mx-auto">Survive until the timer runs out. Use Ghost Clock, Energy Shield, and Adrenaline to evade Haunters. Stay in the safe zone.</p>
              <ul className="space-y-3 text-left max-w-sm mx-auto text-[var(--fg-muted)]">
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--civilian)]" /> Ghost Clock hides from detection</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--civilian)]" /> Energy Shield blocks one elimination</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--civilian)]" /> Adrenaline Rush grants speed boost</li>
                <li className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-[var(--civilian)]" /> Safe Bubble protects from abilities</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Stats / Trust */}
      <section className="py-20 px-4 bg-[var(--panel)] border-y border-[var(--border-primary)]">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl md:text-5xl font-extrabold text-[var(--haunter)] mb-2">10K+</div>
              <div className="text-[var(--fg-muted)]">Matches Played</div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-extrabold text-[var(--civilian)] mb-2">50K+</div>
              <div className="text-[var(--fg-muted)]">Active Players</div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-extrabold text-[var(--health)] mb-2">99.9%</div>
              <div className="text-[var(--fg-muted)]">Uptime</div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-extrabold text-[var(--reward)] mb-2">0$</div>
              <div className="text-[var(--fg-muted)]">Free Forever</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-[var(--bg-page)]">
        <div className="container mx-auto text-center max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-6">Ready to Hunt or Survive?</h2>
          <p className="text-[var(--fg-muted)] text-lg mb-10">Join thousands of players in real-world multiplayer survival.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/login">
              <Button variant="primary" size="xl" className="w-full sm:w-auto">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 5" />
                </svg>
                Start Playing Free
              </Button>
            </Link>
            <Link to="/how-to-play">
              <Button variant="outline" size="xl" className="w-full sm:w-auto">
                Learn How to Play
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Landing;