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

  // Subtle hero dice demo animation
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
    <div className="min-h-screen flex flex-col bg-[#F8F5EC]">
      <Navbar onlinePlayers={onlinePlayers} onOpenAuth={onOpenAuth} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#E6DFCE]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 lg:grid-cols-12 lg:py-20">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#39BFA5]/35 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-bold text-[#202B46] shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#39BFA5]" />
                <span>Real-Time Multiplayer Tabletop • 2 to 8 Players</span>
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-[#202B46] sm:text-5xl lg:text-[54px] leading-[1.08]">
                Build Your Empire.
                <br />
                <span className="text-[#39BFA5]">Rule the Board.</span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#788095] leading-relaxed">
                Roll realistic 3D dice, acquire iconic world cities, negotiate multi-asset
                trades, and win live property auctions with friends from any browser.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/lobby"
                  onClick={() => sound.click()}
                  className="btn btn-lg rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold shadow-tabletop gap-2"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Play Now
                </Link>

                <Link
                  to="/lobby?create=private"
                  onClick={() => sound.click()}
                  className="btn btn-lg rounded-2xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold shadow-tabletop gap-2"
                >
                  <Lock className="w-4 h-4 text-[#FFC857]" />
                  Create Private Room
                </Link>

                <Link
                  to="/maps"
                  onClick={() => sound.click()}
                  className="btn btn-lg rounded-2xl bg-[#FFFFFF] hover:bg-[#F1ECE0] border border-[#E0D9C8] text-[#202B46] font-bold gap-2"
                >
                  <Globe className="w-4 h-4 text-[#A994F5]" />
                  Browse Maps
                </Link>
              </div>

              {/* Join Room Bar */}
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
                  className="input input-bordered flex-1 rounded-2xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-bold uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal placeholder:font-normal"
                />
                <button
                  type="submit"
                  className="btn rounded-2xl bg-[#FFC857] hover:bg-[#f2b940] border-none text-[#202B46] font-extrabold gap-1.5 shadow-sm"
                >
                  Join Room
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-[#788095]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] border border-[#E6DFCE] px-3 py-1 text-[#202B46]">
                  <span className="h-2 w-2 rounded-full bg-[#39BFA5]" />
                  {onlinePlayers} Online Players
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] border border-[#E6DFCE] px-3 py-1 text-[#202B46]">
                  <span className="h-2 w-2 rounded-full bg-[#FFC857]" />
                  {activeRooms} Active Rooms
                </span>
                <span className="inline-flex items-center gap-1.5">
                  Instant Guest Play Supported
                </span>
              </div>
            </motion.div>

            {/* Animated Tabletop Illustration */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="mv-panel rounded-[28px] p-4 sm:p-6 bg-gradient-to-br from-[#FFFFFF] to-[#F3EDE0]">
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { name: 'Vacation', color: '#39BFA5', price: 'Pool', badge: '🏖️' },
                    { name: 'San Francisco', color: '#FF806B', price: '$220', badge: '🇺🇸' },
                    { name: 'London', color: '#FF806B', price: '$240', badge: '🇬🇧' },
                    { name: 'Tokyo', color: '#FFC857', price: '$260', badge: '🇯🇵' },
                    { name: 'Go to Prison', color: '#FF806B', price: 'Alert', badge: '🚨' },
                    { name: 'New York', color: '#FFC857', price: '$200', badge: '🇺🇸' },
                    null,
                    null,
                    null,
                    { name: 'Paris', color: '#39BFA5', price: '$300', badge: '🇫🇷' },
                    { name: 'Rome', color: '#A994F5', price: '$180', badge: '🇮🇹' },
                    null,
                    null,
                    null,
                    { name: 'Shanghai', color: '#202B46', price: '$360', badge: '🇨🇳' },
                    { name: 'Prison', color: '#FFC857', price: 'Visit', badge: '🔒' },
                    { name: 'Jerusalem', color: '#39BFA5', price: '$120', badge: '🇮🇱' },
                    { name: 'Tel Aviv', color: '#39BFA5', price: '$100', badge: '🇮🇱' },
                    { name: 'Rio', color: '#A994F5', price: '$80', badge: '🇧🇷' },
                    { name: 'Start', color: '#39BFA5', price: '+$200', badge: '🏁' },
                  ].map((tile, i) => {
                    if (tile === null) {
                      if (i === 6) {
                        return (
                          <div
                            key={i}
                            className="col-span-3 row-span-2 rounded-2xl bg-[#F8F5EC] border border-[#E4DEC9] flex flex-col items-center justify-center p-4 text-center shadow-inner"
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <MetroVaultLogo size={32} />
                              <span className="font-display text-base sm:text-lg font-bold text-[#202B46]">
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
                                size={42}
                              />
                            </div>

                            <div className="mt-1 flex items-center gap-2">
                              <span className="rounded-lg bg-[#FFFFFF] border border-[#E4DEC9] px-2.5 py-0.5 text-[11px] font-bold text-[#202B46]">
                                Roll: {heroDice[0] + heroDice[1]}
                              </span>
                              <span className="rounded-lg bg-[#39BFA5]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#1B7D6A]">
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
                        className="rounded-xl bg-[#FFFFFF] border border-[#E5DFCF] p-2 flex flex-col justify-between min-h-[70px] shadow-tile"
                      >
                        <div
                          className="h-1.5 w-full rounded-full"
                          style={{ backgroundColor: tile.color }}
                        />
                        <div className="text-[11px] font-bold text-[#202B46] truncate mt-1">
                          {tile.badge} {tile.name}
                        </div>
                        <div className="text-[10px] font-bold text-[#788095]">{tile.price}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Game Features */}
        <section className="mx-auto max-w-7xl px-4 py-16">
          <div className="mb-10 text-center">
            <span className="rounded-full bg-[#A994F5]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#202B46]">
              Designed for Tabletop Nights
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#202B46]">
              Everything You Love About Property Games
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#788095]">
              Smooth 3D dice, synchronized token hops, live auctions, and customizable house rules.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <Users className="w-6 h-6 text-[#39BFA5]" />,
                bg: 'bg-[#39BFA5]/12',
                title: 'Instant Invite Rooms',
                desc: 'Share a 6-character code or link. Host up to 8 players or add automated AI bots.',
              },
              {
                icon: <Gavel className="w-6 h-6 text-[#FF806B]" />,
                bg: 'bg-[#FF806B]/12',
                title: 'Live Property Auctions',
                desc: 'Declined properties spark timed bidding wars where every solvent player can compete.',
              },
              {
                icon: <Handshake className="w-6 h-6 text-[#A994F5]" />,
                bg: 'bg-[#A994F5]/15',
                title: 'Multi-Asset Trading',
                desc: 'Combine cash and properties, send counteroffers, and confirm deals securely.',
              },
              {
                icon: <Building2 className="w-6 h-6 text-[#FFC857]" />,
                bg: 'bg-[#FFC857]/20',
                title: 'Houses, Hotels & Mortgages',
                desc: 'Complete color sets for double rent, build evenly, and mortgage properties to survive rent spikes.',
              },
              {
                icon: <Globe className="w-6 h-6 text-[#39BFA5]" />,
                bg: 'bg-[#39BFA5]/12',
                title: 'Three Distinct World Maps',
                desc: 'Play Classic World, Grand Europe, or Neon Pacific—each with balanced tiers and landmarks.',
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-[#202B46]" />,
                bg: 'bg-[#202B46]/10',
                title: 'Authoritative & Reconnect-Safe',
                desc: 'Server-validated dice, balances, and PostgreSQL persistence recover cleanly on page refresh.',
              },
            ].map((f) => (
              <div key={f.title} className="mv-card rounded-3xl p-6 space-y-3">
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${f.bg}`}
                >
                  {f.icon}
                </div>
                <h3 className="font-display text-lg font-bold text-[#202B46]">{f.title}</h3>
                <p className="text-sm text-[#788095] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How to Play */}
        <section className="border-t border-[#E6DFCE] bg-[#FFFFFF]">
          <div className="mx-auto max-w-7xl px-4 py-16">
            <h2 className="font-display text-3xl font-bold text-[#202B46] text-center mb-10">
              How to Play
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01',
                  accent: 'bg-[#39BFA5]',
                  title: 'Open a Table',
                  body: 'Create a private room, pick your avatar and token, and share your invite URL.',
                },
                {
                  step: '02',
                  accent: 'bg-[#FFC857]',
                  title: 'Roll & Acquire Cities',
                  body: 'Roll the 3D dice, buy unowned properties, or outbid rivals in live auctions.',
                },
                {
                  step: '03',
                  accent: 'bg-[#A994F5]',
                  title: 'Develop & Trade',
                  body: 'Complete color sets, build houses & hotels, and negotiate smart trades.',
                },
                {
                  step: '04',
                  accent: 'bg-[#FF806B]',
                  title: 'Outlast Everyone',
                  body: 'Collect escalating rents and stay solvent until you are the last tycoon standing.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-3xl bg-[#F8F5EC] border border-[#E6DFCE] p-6 space-y-2.5"
                >
                  <span
                    className={`inline-block rounded-full ${item.accent} px-2.5 py-0.5 text-[11px] font-extrabold text-[#202B46]`}
                  >
                    STEP {item.step}
                  </span>
                  <div className="font-display text-lg font-bold text-[#202B46]">
                    {item.title}
                  </div>
                  <p className="text-sm text-[#788095] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6DFCE] bg-[#F8F5EC] py-7 text-xs text-[#788095]">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2 font-semibold text-[#202B46]">
            <MetroVaultLogo size={24} />
            <span>© {new Date().getFullYear()} MetroVault. Original Multiplayer Board Game.</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <Link to="/maps" className="hover:text-[#202B46]">
              Browse Maps
            </Link>
            <Link to="/lobby" className="hover:text-[#202B46]">
              Play Lobby
            </Link>
            <Link to="/login" className="hover:text-[#202B46]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
