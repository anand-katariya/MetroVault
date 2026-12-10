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
import { motion, useReducedMotion } from 'framer-motion';
import { api } from '../services/api';
import { Navbar, MetroVaultLogo } from '../components/Navbar';
import { DicePair3D } from '../components/Dice3D';
import { sound } from '../services/sound';

interface LandingPageProps {
  onOpenAuth: () => void;
}

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const [onlinePlayers, setOnlinePlayers] = useState<number>(0);
  const [activeRooms, setActiveRooms] = useState<number>(0);
  const [joinCode, setJoinCode] = useState('');

  const [heroDice, setHeroDice] = useState<[number, number]>([5, 3]);
  const [heroRolling, setHeroRolling] = useState(false);
  const [heroTrigger, setHeroTrigger] = useState(0);

  useEffect(() => {
    api
      .getStats()
      .then((s) => {
        setOnlinePlayers(s.onlinePlayers);
        setActiveRooms(s.activeRooms);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (prefersReduced) return;
    const interval = setInterval(() => {
      setHeroRolling(true);
      setHeroTrigger((t) => t + 1);
      const next: [number, number] = [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ];
      setTimeout(() => {
        setHeroDice(next);
        setHeroRolling(false);
      }, 650);
    }, 5200);
    return () => clearInterval(interval);
  }, [prefersReduced]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.click();
    const clean = joinCode.trim().toUpperCase();
    if (clean) {
      navigate(`/room/${clean}`);
    } else {
      navigate('/lobby');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#14101D]">
      <Navbar onlinePlayers={onlinePlayers} onOpenAuth={onOpenAuth} />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-[#33294D]">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[700px] -translate-x-1/2 rounded-full bg-[#714BE4]/20 blur-[120px]" />

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-12 lg:py-20">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8E6FF7]/35 bg-[#211B31] px-3.5 py-1.5 text-xs font-semibold text-[#8E6FF7]">
                <Sparkles className="w-3.5 h-3.5 text-[#39C982]" />
                <span>Real-Time Multiplayer Tabletop • 2 to 8 Players</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] leading-[1.08]">
                Build Your Empire.
                <br />
                <span className="bg-gradient-to-r from-[#8E6FF7] via-[#A78BFA] to-[#39C982] bg-clip-text text-transparent">
                  Rule the Board.
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#9D94B3] leading-relaxed">
                Roll realistic 3D dice, acquire iconic world cities, negotiate multi-asset
                trades, and win live property auctions with friends from any browser.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/lobby"
                  onClick={() => sound.click()}
                  className="btn btn-lg rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold shadow-glow gap-2"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Play Now
                </Link>

                <Link
                  to="/lobby?create=private"
                  onClick={() => sound.click()}
                  className="btn btn-lg rounded-xl bg-[#211B31] hover:bg-[#2A223F] border border-[#352B50] text-white font-bold gap-2"
                >
                  <Lock className="w-4 h-4 text-[#8E6FF7]" />
                  Create Private Room
                </Link>

                <Link
                  to="/maps"
                  onClick={() => sound.click()}
                  className="btn btn-lg btn-ghost rounded-xl border border-[#352B50] text-[#DDD7EA] hover:text-white gap-2"
                >
                  <Globe className="w-4 h-4 text-[#39C982]" />
                  Browse Maps
                </Link>
              </div>

              <form
                onSubmit={handleJoinSubmit}
                className="flex flex-col sm:flex-row gap-2.5 max-w-md pt-1"
              >
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter Room Code (e.g. ABCD12)"
                  className="input input-bordered flex-1 rounded-xl bg-[#211B31] border-[#352B50] text-white font-bold uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal placeholder:font-normal"
                />
                <button
                  type="submit"
                  className="btn rounded-xl bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-extrabold gap-1.5"
                >
                  Join Room
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-[#9D94B3]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#211B31] border border-[#352B50] px-3 py-1 text-white">
                  <span className="h-2 w-2 rounded-full bg-[#39C982]" />
                  {onlinePlayers} Online Players
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#211B31] border border-[#352B50] px-3 py-1 text-white">
                  <span className="h-2 w-2 rounded-full bg-[#8E6FF7]" />
                  {activeRooms} Active Rooms
                </span>
                <span>Instant Guest Play Supported</span>
              </div>
            </motion.div>

            {/* Dark Purple Board Hero Preview */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="mv-panel rounded-2xl p-4 sm:p-5 bg-[#181326]">
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {[
                    { name: 'START', color: '#86D94B', price: '+200$', badge: '⏩' },
                    { name: 'Salvador', color: '#9C6644', price: '60$', badge: '🇧🇷' },
                    { name: 'Tel Aviv', color: '#38BDF8', price: '100$', badge: '🇮🇱' },
                    { name: 'Mumbai', color: '#EC4899', price: '120$', badge: '🇮🇳' },
                    { name: 'Prison', color: '#9AA4C6', price: 'Visit', badge: '🔒' },
                    { name: 'New York', color: '#F97316', price: '400$', badge: '🇺🇸' },
                    null,
                    null,
                    null,
                    { name: 'Rome', color: '#F97316', price: '160$', badge: '🇮🇹' },
                    { name: 'London', color: '#EF4444', price: '320$', badge: '🇬🇧' },
                    null,
                    null,
                    null,
                    { name: 'Berlin', color: '#EAB308', price: '200$', badge: '🇩🇪' },
                    { name: 'Go to Prison', color: '#DE7448', price: 'Alert', badge: '☠️' },
                    { name: 'Tokyo', color: '#EAB308', price: '280$', badge: '🇯🇵' },
                    { name: 'Paris', color: '#22C55E', price: '260$', badge: '🇫🇷' },
                    { name: 'Shanghai', color: '#6366F1', price: '240$', badge: '🇨🇳' },
                    { name: 'Vacation', color: '#39C982', price: 'Pool', badge: '🏖️' },
                  ].map((tile, i) => {
                    if (tile === null) {
                      if (i === 6) {
                        return (
                          <div
                            key={i}
                            className="col-span-3 row-span-2 rounded-xl bg-[#14101D] border border-[#2C2443] flex flex-col items-center justify-center p-4 text-center"
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <MetroVaultLogo size={28} />
                              <span className="font-display text-sm sm:text-base font-bold text-white">
                                Classic World
                              </span>
                            </div>

                            <div
                              onClick={() => {
                                sound.diceRoll();
                                setHeroRolling(true);
                                setHeroTrigger((t) => t + 1);
                                setTimeout(() => {
                                  setHeroDice([
                                    Math.floor(Math.random() * 6) + 1,
                                    Math.floor(Math.random() * 6) + 1,
                                  ]);
                                  setHeroRolling(false);
                                  sound.diceLand();
                                }, 650);
                              }}
                              title="Click to roll preview dice"
                              className="cursor-pointer py-2"
                            >
                              <DicePair3D
                                die1={heroDice[0]}
                                die2={heroDice[1]}
                                isRolling={heroRolling}
                                rollTrigger={heroTrigger}
                                size={44}
                              />
                            </div>

                            <div className="mt-1 flex items-center gap-2">
                              <span className="rounded-lg bg-[#714BE4] px-2.5 py-0.5 text-[11px] font-bold text-white">
                                Roll: {heroDice[0] + heroDice[1]}
                              </span>
                              <span className="rounded-lg bg-[#211B31] border border-[#352B50] px-2.5 py-0.5 text-[11px] font-bold text-[#39C982]">
                                40 Tiles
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
                        className="rounded-lg bg-[#241D37] border border-[#352B50] p-2 flex flex-col justify-between min-h-[68px]"
                      >
                        <div
                          className="h-1 w-full rounded-full"
                          style={{ backgroundColor: tile.color }}
                        />
                        <div className="text-[11px] font-semibold text-white truncate mt-1">
                          {tile.badge} {tile.name}
                        </div>
                        <div className="text-[10px] font-bold text-[#9D94B3]">{tile.price}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-7xl px-4 py-14">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Built for Fast, Strategic Multiplayer
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#9D94B3]">
              Smooth 3D dice, synchronized token hops, live auctions, and customizable house rules.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <Users className="w-6 h-6 text-[#8E6FF7]" />,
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
                desc: 'Tour Classic World, Grand Europe, or Neon Pacific—each with unique city tiers and strategic layouts.',
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-[#39C982]" />,
                title: 'Authoritative & Reconnect-Safe',
                desc: 'Dice, balances, and trades execute on the backend with PostgreSQL state persistence and reconnect recovery.',
              },
            ].map((f) => (
              <div key={f.title} className="mv-card rounded-2xl p-5 space-y-2.5">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#14101D] border border-[#352B50]">
                  {f.icon}
                </div>
                <h3 className="font-display text-lg font-bold text-white">{f.title}</h3>
                <p className="text-sm text-[#9D94B3] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How to Play */}
        <section className="border-t border-[#33294D] bg-[#181326]">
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
                  body: 'Roll 3D dice, buy cities, airports, and utilities, or win them in live auctions.',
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
                  <div className="text-xs font-extrabold tracking-widest text-[#8E6FF7]">
                    STEP {item.step}
                  </div>
                  <div className="mt-1 font-display text-base font-bold text-white">
                    {item.title}
                  </div>
                  <p className="mt-2 text-sm text-[#9D94B3]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#33294D] bg-[#14101D] py-6 text-center text-xs text-[#9D94B3]">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <MetroVaultLogo size={22} />
            <span>© {new Date().getFullYear()} MetroVault. Original Multiplayer Board Game.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/maps" className="hover:text-white">
              Browse Maps
            </Link>
            <Link to="/lobby" className="hover:text-white">
              Play Lobby
            </Link>
            <Link to="/login" className="hover:text-white">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
