import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Gavel,
  Globe,
  Handshake,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import { Navbar, MetroVaultLogo } from '../components/Navbar';

interface LandingPageProps {
  onOpenAuth: () => void;
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const navigate = useNavigate();
  const [onlinePlayers, setOnlinePlayers] = useState<number>(0);
  const [activeRooms, setActiveRooms] = useState<number>(0);
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    api
      .getStats()
      .then((s) => {
        setOnlinePlayers(s.onlinePlayers);
        setActiveRooms(s.activeRooms);
      })
      .catch(() => {});
  }, []);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean) {
      navigate(`/room/${clean}`);
    } else {
      navigate('/lobby');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#130F1D]">
      <Navbar onlinePlayers={onlinePlayers} onOpenAuth={onOpenAuth} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#8B70E8]/15">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[700px] -translate-x-1/2 rounded-full bg-[#6542C7]/25 blur-[110px]" />

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-2 lg:py-20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8B70E8]/35 bg-[#211A32] px-3.5 py-1 text-xs font-semibold text-[#8B70E8]">
                <Sparkles className="w-3.5 h-3.5 text-[#39C982]" />
                <span>Real-Time Browser Multiplayer • Up to 8 Players</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Trade Cities.
                <br />
                <span className="bg-gradient-to-r from-[#8B70E8] via-[#A78BFA] to-[#39C982] bg-clip-text text-transparent">
                  Dominate the Board.
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#AAA0BB]">
                MetroVault is an online multiplayer property-trading board game. Roll the dice,
                acquire iconic global cities, outbid rivals in live auctions, negotiate deals, and
                bankrupt the competition.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/lobby"
                  className="btn btn-lg bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white shadow-glow gap-2"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Play Now
                </Link>

                <Link
                  to="/lobby?create=private"
                  className="btn btn-lg bg-[#211A32] hover:bg-[#302448] border border-[#8B70E8]/40 text-white gap-2"
                >
                  <Lock className="w-4 h-4 text-[#8B70E8]" />
                  Create Private Room
                </Link>

                <Link
                  to="/maps"
                  className="btn btn-lg btn-ghost border border-[#8B70E8]/20 text-[#AAA0BB] hover:text-white gap-2"
                >
                  <Globe className="w-4 h-4" />
                  Browse Maps
                </Link>
              </div>

              {/* Join Room Bar */}
              <form
                onSubmit={handleJoinSubmit}
                className="flex flex-col sm:flex-row gap-2 max-w-md pt-2"
              >
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter Room Code (e.g. ABCD12)"
                  className="input input-bordered flex-1 bg-[#211A32] border-[#8B70E8]/30 text-white uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal"
                />
                <button
                  type="submit"
                  className="btn bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold gap-1.5"
                >
                  Join Room
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex items-center gap-6 text-xs text-[#AAA0BB] pt-1">
                <span>🟢 {onlinePlayers} players online</span>
                <span>🎲 {activeRooms} active rooms</span>
                <span>⚡ Instant guest play</span>
              </div>
            </motion.div>

            {/* Decorative Mini Board Preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mv-panel rounded-3xl p-5 sm:p-6"
            >
              <div className="grid grid-cols-5 gap-2">
                {[
                  { name: 'Vacation', color: '#38BDF8', price: 'Pool' },
                  { name: 'San Francisco', color: '#EF4444', price: '$220' },
                  { name: 'London', color: '#EF4444', price: '$240' },
                  { name: 'Tokyo', color: '#EAB308', price: '$260' },
                  { name: 'Go to Prison', color: '#ED5B70', price: 'Alert' },
                  { name: 'New York', color: '#F97316', price: '$200' },
                  null,
                  null,
                  null,
                  { name: 'Paris', color: '#22C55E', price: '$300' },
                  { name: 'Rome', color: '#F97316', price: '$180' },
                  null,
                  null,
                  null,
                  { name: 'Shanghai', color: '#6366F1', price: '$360' },
                  { name: 'Prison', color: '#F59E0B', price: 'Visit' },
                  { name: 'Jerusalem', color: '#38BDF8', price: '$120' },
                  { name: 'Tel Aviv', color: '#38BDF8', price: '$100' },
                  { name: 'Rio', color: '#9C6644', price: '$80' },
                  { name: 'Start', color: '#39C982', price: '+$200' },
                ].map((tile, i) => {
                  if (tile === null) {
                    if (i === 6) {
                      return (
                        <div
                          key={i}
                          className="col-span-3 row-span-2 rounded-2xl bg-[#130F1D] border border-[#8B70E8]/25 flex flex-col items-center justify-center p-4 text-center"
                        >
                          <MetroVaultLogo size={48} />
                          <div className="mt-2 font-display text-lg font-bold text-white">
                            Classic World
                          </div>
                          <div className="text-xs text-[#AAA0BB]">
                            40 Spaces • Auctions • Live Trades
                          </div>
                          <div className="mt-3 flex gap-2">
                            <span className="rounded-lg bg-[#6542C7] px-2.5 py-1 text-xs font-bold text-white">
                              🎲 6 + 4
                            </span>
                            <span className="rounded-lg bg-[#39C982]/20 text-[#39C982] px-2.5 py-1 text-xs font-bold">
                              $1,500
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }
                  return (
                    <div
                      key={i}
                      className="rounded-xl bg-[#211A32] border border-[#8B70E8]/20 p-2 flex flex-col justify-between min-h-[72px]"
                    >
                      <div
                        className="h-1.5 w-full rounded-full"
                        style={{ backgroundColor: tile.color }}
                      />
                      <div className="text-[11px] font-semibold text-white truncate mt-1">
                        {tile.name}
                      </div>
                      <div className="text-[10px] font-bold text-[#AAA0BB]">{tile.price}</div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-7xl px-4 py-14">
          <div className="mb-8 text-center">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Built for Fast, Strategic Multiplayer
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#AAA0BB]">
              Every rule is server-authoritative and customizable by the room host.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <Users className="w-6 h-6 text-[#8B70E8]" />,
                title: 'Invite Friends in Seconds',
                desc: 'Share a 6-character room code or direct invite URL. Play with 2 to 8 players or add AI bots.',
              },
              {
                icon: <Gavel className="w-6 h-6 text-[#39C982]" />,
                title: 'Live Property Auctions',
                desc: 'Declined properties trigger timed bidding wars where every solvent player can compete.',
              },
              {
                icon: <Handshake className="w-6 h-6 text-sky-400" />,
                title: 'Multi-Asset Trading',
                desc: 'Combine cash and properties in offers, send counteroffers, and lock in mutually confirmed deals.',
              },
              {
                icon: <Building2 className="w-6 h-6 text-amber-400" />,
                title: 'Houses, Hotels & Mortgages',
                desc: 'Complete color groups for x2 rent, enforce even-build rules, and mortgage assets to survive debt.',
              },
              {
                icon: <Globe className="w-6 h-6 text-pink-400" />,
                title: 'Multiple World Maps',
                desc: 'Tour Classic World, Grand Europe, or Neon Pacific — each with unique city tiers and strategic layouts.',
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-[#39C982]" />,
                title: 'Authoritative & Reconnect-Safe',
                desc: 'Dice, balances, and trades execute on the backend with PostgreSQL state persistence and reconnect recovery.',
              },
            ].map((f) => (
              <div key={f.title} className="mv-card rounded-2xl p-5 space-y-2.5">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#130F1D] border border-[#8B70E8]/25">
                  {f.icon}
                </div>
                <h3 className="font-display text-lg font-bold text-white">{f.title}</h3>
                <p className="text-sm text-[#AAA0BB] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How to Play */}
        <section className="border-t border-[#8B70E8]/15 bg-[#211A32]/40">
          <div className="mx-auto max-w-7xl px-4 py-14">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-8">
              How to Play
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  title: 'Create or Join a Room',
                  body: 'Pick your avatar and token, configure custom house rules, and share the invite link.',
                },
                {
                  step: '02',
                  title: 'Roll & Acquire Cities',
                  body: 'Roll doubles for bonus turns, buy cities, airports, and utilities, or win them at auction.',
                },
                {
                  step: '03',
                  title: 'Build & Negotiate',
                  body: 'Trade to complete color sets, construct houses & hotels, and collect surging rents.',
                },
                {
                  step: '04',
                  title: 'Outlast Everyone',
                  body: 'Manage liquidity through mortgages and deals until you are the final solvent tycoon.',
                },
              ].map((item) => (
                <div key={item.step} className="mv-panel rounded-2xl p-5">
                  <div className="text-xs font-extrabold tracking-widest text-[#8B70E8]">
                    STEP {item.step}
                  </div>
                  <div className="mt-1 font-display text-base font-bold text-white">
                    {item.title}
                  </div>
                  <p className="mt-2 text-sm text-[#AAA0BB]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#8B70E8]/15 bg-[#130F1D] py-6 text-center text-xs text-[#AAA0BB]">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4">
          <span>© {new Date().getFullYear()} MetroVault. Original Multiplayer Board Game.</span>
          <div className="flex items-center gap-4">
            <Link to="/maps" className="hover:text-white">
              Browse Maps
            </Link>
            <Link to="/lobby" className="hover:text-white">
              Play Lobby
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
