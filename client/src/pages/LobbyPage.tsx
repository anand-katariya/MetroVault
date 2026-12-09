import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  Crown,
  DoorOpen,
  Globe,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import {
  GameSettings,
  getBoardMap,
  PLAYER_AVATARS,
  PLAYER_TOKENS,
  RoomSummaryDTO,
} from '@metrovault/shared';
import { api } from '../services/api';
import { getSocket, newActionId } from '../services/socket';
import { sound } from '../services/sound';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useGameStore } from '../stores/gameStore';
import { Navbar } from '../components/Navbar';
import { GameSettingsPanel } from '../components/GameSettingsPanel';
import { ChatPanel } from '../components/ChatPanel';

interface LobbyPageProps {
  onOpenAuth: () => void;
}

export function LobbyPage({ onOpenAuth }: LobbyPageProps) {
  const navigate = useNavigate();
  const { code: routeCode } = useParams<{ code?: string }>();
  const [searchParams] = useSearchParams();

  const { user, loginAsGuest } = useAuthStore();
  const {
    room,
    myPlayerId,
    chatMessages,
    draftSettings,
    setRoom,
    setMyPlayerId,
    setChatMessages,
    appendChatMessage,
    setDraftSettings,
    resetRoom,
  } = useRoomStore();
  const { setGameState } = useGameStore();

  const [playerName, setPlayerName] = useState(user?.displayName || 'TycoonPlayer');
  const [avatar, setAvatar] = useState<string>(user?.avatar || PLAYER_AVATARS[0]);
  const [selectedTokenId, setSelectedTokenId] = useState<string>(PLAYER_TOKENS[0].id);
  const [joinCodeInput, setJoinCodeInput] = useState(routeCode?.toUpperCase() || '');
  const [publicRooms, setPublicRooms] = useState<RoomSummaryDTO[]>([]);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName) setPlayerName(user.displayName);
    if (user?.avatar) setAvatar(user.avatar);
  }, [user?.displayName, user?.avatar]);

  useEffect(() => {
    const mapParam = searchParams.get('map');
    const createParam = searchParams.get('create');
    if (mapParam) setDraftSettings({ mapId: mapParam });
    if (createParam === 'private') setDraftSettings({ isPrivate: true });
  }, [searchParams, setDraftSettings]);

  const selectedToken = useMemo(
    () => PLAYER_TOKENS.find((t) => t.id === selectedTokenId) ?? PLAYER_TOKENS[0],
    [selectedTokenId]
  );

  const refreshPublicRooms = async () => {
    try {
      const res = await api.listPublicRooms();
      setPublicRooms(res.rooms);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!routeCode) {
      refreshPublicRooms();
    }
  }, [routeCode]);

  useEffect(() => {
    if (!routeCode) return;
    api
      .getRoom(routeCode.toUpperCase())
      .then((res) => {
        setRoom(res.room);
        if (res.room.status === 'IN_GAME') {
          const existing = res.room.players.find(
            (p) =>
              (user && !user.isGuest && p.userId === user.id) ||
              (user && user.isGuest && p.guestId === user.id)
          );
          if (existing) {
            setMyPlayerId(existing.id);
            navigate(`/game/${res.room.code}`);
          }
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Room not found');
      });
  }, [routeCode, user?.id]);

  useEffect(() => {
    if (!room || !user) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const handleConnect = () => {
      socket.emit('room:join_socket', { roomCode: room.code });
    };

    const handleRoomUpdated = (payload: { room: RoomSummaryDTO; myPlayerId?: string }) => {
      setRoom(payload.room);
      if (payload.myPlayerId) setMyPlayerId(payload.myPlayerId);
    };

    const handleChatHistory = (payload: { messages: typeof chatMessages }) => {
      setChatMessages(payload.messages);
    };

    const handleChatNew = (payload: { message: (typeof chatMessages)[number] }) => {
      appendChatMessage(payload.message);
    };

    const handleGameStarted = (payload: { room: RoomSummaryDTO; gameState: any }) => {
      setRoom(payload.room);
      setGameState(payload.gameState);
      navigate(`/game/${payload.room.code}`);
    };

    const handleSocketError = (payload: { error: string }) => {
      setError(payload.error);
    };

    socket.on('connect', handleConnect);
    socket.on('room:updated', handleRoomUpdated);
    socket.on('chat:history', handleChatHistory);
    socket.on('chat:new', handleChatNew);
    socket.on('game:state', handleGameStarted);
    socket.on('error', handleSocketError);

    if (socket.connected) {
      socket.emit('room:join_socket', { roomCode: room.code });
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('room:updated', handleRoomUpdated);
      socket.off('chat:history', handleChatHistory);
      socket.off('chat:new', handleChatNew);
      socket.off('game:state', handleGameStarted);
      socket.off('error', handleSocketError);
    };
  }, [room?.code, user?.id]);

  const ensureAuth = async () => {
    if (user) return user;
    return await loginAsGuest(playerName.trim() || 'Player', avatar);
  };

  const handleCreateRoom = async () => {
    sound.click();
    setBusy(true);
    setError(null);
    try {
      await ensureAuth();
      const res = await api.createRoom({
        playerName: playerName.trim() || 'Host',
        avatar,
        token: selectedToken.id,
        tokenColor: selectedToken.color,
        settings: draftSettings,
      });
      setRoom(res.room);
      setMyPlayerId(res.playerId);
      navigate(`/room/${res.room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (targetCode: string) => {
    sound.click();
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode) return;
    setBusy(true);
    setError(null);
    try {
      await ensureAuth();
      const res = await api.joinRoom(cleanCode, {
        playerName: playerName.trim() || 'Player',
        avatar,
        token: selectedToken.id,
        tokenColor: selectedToken.color,
      });
      setRoom(res.room);
      setMyPlayerId(res.playerId);
      if (res.room.status === 'IN_GAME') {
        navigate(`/game/${res.room.code}`);
      } else if (routeCode?.toUpperCase() !== res.room.code) {
        navigate(`/room/${res.room.code}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    } finally {
      setBusy(false);
    }
  };

  const isSeatedInRoom = useMemo(() => {
    if (!room || !user) return false;
    return room.players.some(
      (p) =>
        p.id === myPlayerId ||
        (!user.isGuest && p.userId === user.id) ||
        (user.isGuest && p.guestId === user.id)
    );
  }, [room, user, myPlayerId]);

  const mySeatedPlayer = useMemo(() => {
    if (!room || !user) return null;
    return (
      room.players.find(
        (p) =>
          p.id === myPlayerId ||
          (!user.isGuest && p.userId === user.id) ||
          (user.isGuest && p.guestId === user.id)
      ) ?? null
    );
  }, [room, user, myPlayerId]);

  const isHost = Boolean(mySeatedPlayer?.isHost);

  const handleSettingsChange = (patch: Partial<GameSettings>) => {
    if (!room) {
      setDraftSettings(patch);
      return;
    }
    if (!isHost) return;
    const next = { ...room.settings, ...patch };
    setDraftSettings(patch);
    getSocket().emit('room:update_settings', {
      roomCode: room.code,
      settings: next,
    });
  };

  const handleAddBot = () => {
    if (!room || !isHost) return;
    sound.click();
    getSocket().emit('room:add_bot', { roomCode: room.code });
  };

  const handleRemoveBot = (botPlayerId: string) => {
    if (!room || !isHost) return;
    sound.click();
    getSocket().emit('room:remove_bot', { roomCode: room.code, playerId: botPlayerId });
  };

  const handleStartGame = () => {
    if (!room || !isHost) return;
    sound.click();
    setError(null);
    getSocket().emit('room:start_game', {
      roomCode: room.code,
      actionId: newActionId(),
    });
  };

  const handleLeaveRoom = () => {
    sound.click();
    if (room) {
      getSocket().emit('room:leave', { roomCode: room.code });
    }
    resetRoom();
    navigate('/lobby');
  };

  const handleSendChat = (content: string) => {
    if (!room) return;
    getSocket().emit('chat:send', { roomCode: room.code, content });
  };

  const copyInviteUrl = () => {
    if (!room) return;
    sound.click();
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeMap = useMemo(
    () => getBoardMap(room?.settings.mapId ?? draftSettings.mapId),
    [room?.settings.mapId, draftSettings.mapId]
  );

  return (
    <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 space-y-6">
        {error && (
          <div className="rounded-2xl border border-[#FF806B]/50 bg-[#FF806B]/12 px-4 py-3 text-sm font-semibold text-[#C9432F] flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* CASE 1: Inside a Room (/room/:code) */}
        {routeCode && room ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              {/* Room Header */}
              <div className="mv-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-[#202B46] px-3 py-1 text-xs font-extrabold tracking-widest text-white">
                      {room.code}
                    </span>
                    <span className="rounded-full bg-[#F8F5EC] border border-[#E6DFCE] px-2.5 py-0.5 text-xs font-bold text-[#788095]">
                      {room.settings.isPrivate ? 'Private Table' : 'Public Table'}
                    </span>
                  </div>
                  <h1 className="mt-2 font-display text-2xl font-bold text-[#202B46]">
                    Waiting Room ({room.players.length}/{room.settings.maxPlayers})
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={copyInviteUrl}
                    className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold gap-1.5"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Link Copied!' : 'Copy Invite Link'}
                  </button>
                  {isSeatedInRoom && (
                    <button
                      onClick={handleLeaveRoom}
                      className="btn btn-sm btn-ghost rounded-xl text-[#FF806B] hover:bg-[#FF806B]/12 gap-1"
                    >
                      <DoorOpen className="w-4 h-4" />
                      Leave
                    </button>
                  )}
                </div>
              </div>

              {/* Join card when arriving via invite link */}
              {!isSeatedInRoom && (
                <div className="mv-panel rounded-3xl p-6 space-y-4 border-2 border-[#39BFA5]">
                  <h2 className="font-display text-xl font-bold text-[#202B46]">
                    Pick Your Token & Join Table {room.code}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-[#273047] mb-1">
                        Player Name
                      </label>
                      <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#DCD4C0] text-[#202B46]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#273047] mb-1">Avatar</label>
                      <div className="flex flex-wrap gap-1.5">
                        {PLAYER_AVATARS.slice(0, 8).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setAvatar(a)}
                            className={`h-9 w-9 rounded-xl text-lg ${
                              avatar === a
                                ? 'bg-[#39BFA5]/20 ring-2 ring-[#39BFA5]'
                                : 'bg-[#F8F5EC]'
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#273047] mb-1.5">
                      Select Token
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {PLAYER_TOKENS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTokenId(t.id)}
                          className={`rounded-2xl p-2 flex flex-col items-center gap-1 border text-xs transition ${
                            selectedTokenId === t.id
                              ? 'border-[#202B46] bg-[#F8F5EC] ring-2 ring-[#39BFA5]'
                              : 'border-[#E6DFCE] bg-[#FFFFFF]'
                          }`}
                        >
                          <span
                            className="h-7 w-7 rounded-full flex items-center justify-center text-sm shadow-sm"
                            style={{ backgroundColor: t.color }}
                          >
                            {t.icon}
                          </span>
                          <span className="text-[10px] font-semibold text-[#788095]">
                            {t.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => handleJoinRoom(room.code)}
                    className="btn w-full rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
                  >
                    {busy ? 'Joining...' : 'Join This Table'}
                  </button>
                </div>
              )}

              {/* Animated Player Seats */}
              <div className="mv-panel rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#202B46] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#39BFA5]" />
                    Seated Players ({room.players.length}/{room.settings.maxPlayers})
                  </h2>
                  {isHost &&
                    room.settings.allowBots &&
                    room.players.length < room.settings.maxPlayers && (
                      <button
                        onClick={handleAddBot}
                        className="btn btn-xs rounded-lg bg-[#A994F5]/20 hover:bg-[#A994F5]/35 border border-[#A994F5]/40 text-[#202B46] font-bold gap-1"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        Add AI Bot
                      </button>
                    )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {room.players.map((p) => (
                      <motion.div
                        key={p.id}
                        layout
                        initial={{ opacity: 0, scale: 0.9, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.22 }}
                        className="flex items-center justify-between rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white text-lg shadow-token"
                            style={{ backgroundColor: p.tokenColor }}
                          >
                            {p.avatar}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-[#202B46]">
                              <span>{p.name}</span>
                              {p.isHost && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFC857]/40 px-2 py-0.5 text-[10px] font-extrabold text-[#202B46]">
                                  <Crown className="w-3 h-3" />
                                  Host
                                </span>
                              )}
                              {p.isBot && (
                                <span className="rounded-full bg-[#A994F5]/25 px-2 py-0.5 text-[10px] font-bold text-[#202B46]">
                                  BOT
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#39BFA5]">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  p.isConnected ? 'bg-[#39BFA5]' : 'bg-[#FFC857]'
                                }`}
                              />
                              <span className={p.isConnected ? 'text-[#1B7D6A]' : 'text-[#788095]'}>
                                {p.isConnected ? 'Ready' : 'Reconnecting...'}
                              </span>
                            </div>
                          </div>
                        </div>
                        {isHost && p.isBot && (
                          <button
                            onClick={() => handleRemoveBot(p.id)}
                            className="btn btn-ghost btn-xs text-[#FF806B]"
                            title="Remove bot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Open empty seat indicators */}
                  {Array.from({
                    length: Math.max(0, room.settings.maxPlayers - room.players.length),
                  }).map((_, idx) => (
                    <div
                      key={`empty-${idx}`}
                      className="flex items-center justify-center rounded-2xl border-2 border-dashed border-[#DCD4C0] p-3 text-xs font-semibold text-[#788095] min-h-[68px]"
                    >
                      Open Seat
                    </div>
                  ))}
                </div>

                {/* Map Preview Strip */}
                <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: activeMap.themeColor }}
                    >
                      <Globe className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#788095]">Selected Board</div>
                      <div className="text-sm font-bold text-[#202B46]">
                        {activeMap.name} • {activeMap.spaceCount} Spaces
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FFFFFF] border border-[#E6DFCE] px-2.5 py-1 text-xs font-bold text-[#202B46]">
                    ${room.settings.startingCash} Start
                  </span>
                </div>

                {isHost && (
                  <button
                    disabled={room.players.length < 2}
                    onClick={handleStartGame}
                    className="btn btn-lg w-full rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] disabled:bg-[#E6DFCE] disabled:text-[#788095] border-none text-white font-extrabold gap-2 shadow-tabletop"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    {room.players.length < 2
                      ? 'Waiting for at least 2 players...'
                      : 'Start Match'}
                  </button>
                )}
              </div>

              <ChatPanel
                messages={chatMessages}
                onSendMessage={handleSendChat}
                disabled={!isSeatedInRoom}
                className="h-72"
              />
            </div>

            <div className="lg:col-span-5">
              <GameSettingsPanel
                settings={room.settings}
                isHost={isHost}
                onChange={handleSettingsChange}
              />
            </div>
          </div>
        ) : (
          /* CASE 2: Lobby Hub (/lobby) */
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="mv-panel rounded-3xl p-6 space-y-5">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#202B46]">
                    Create or Join a Match
                  </h1>
                  <p className="text-sm text-[#788095] mt-1">
                    Pick your player identity and token piece, then open a table or enter a
                    room code.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#273047] mb-1.5">
                      Player Name
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#DCD4C0] text-[#202B46]"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#273047] mb-1.5">
                      Avatar
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PLAYER_AVATARS.slice(0, 8).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setAvatar(a)}
                          className={`h-9 w-9 rounded-xl text-lg transition ${
                            avatar === a
                              ? 'bg-[#39BFA5]/20 ring-2 ring-[#39BFA5]'
                              : 'bg-[#F8F5EC] hover:bg-[#EDE8DA]'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#273047] mb-1.5">
                    Tabletop Token & Color
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {PLAYER_TOKENS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTokenId(t.id)}
                        className={`rounded-2xl p-2 flex flex-col items-center gap-1 border transition ${
                          selectedTokenId === t.id
                            ? 'border-[#202B46] bg-[#F8F5EC] ring-2 ring-[#39BFA5]'
                            : 'border-[#E6DFCE] bg-[#FFFFFF] hover:border-[#39BFA5]/60'
                        }`}
                      >
                        <span
                          className="h-7 w-7 rounded-full flex items-center justify-center text-sm shadow-sm"
                          style={{ backgroundColor: t.color }}
                        >
                          {t.icon}
                        </span>
                        <span className="text-[10px] font-semibold text-[#788095]">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    disabled={busy}
                    onClick={handleCreateRoom}
                    className="btn flex-1 rounded-2xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    {busy ? 'Creating...' : 'Create Room'}
                  </button>

                  <div className="flex flex-1 gap-2">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="Room code"
                      className="input input-bordered flex-1 rounded-2xl bg-[#F8F5EC] border-[#DCD4C0] text-[#202B46] font-bold uppercase tracking-widest"
                    />
                    <button
                      disabled={busy || !joinCodeInput.trim()}
                      onClick={() => handleJoinRoom(joinCodeInput)}
                      className="btn rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </div>

              {/* Public Rooms List */}
              <div className="mv-panel rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#202B46]">Public Tables</h2>
                  <button
                    onClick={refreshPublicRooms}
                    className="btn btn-xs btn-ghost rounded-lg text-[#788095] hover:text-[#202B46] gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#DCD4C0] p-6 text-center text-sm text-[#788095]">
                    No public tables open right now. Create one or toggle "Private room" off!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {publicRooms.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-[#202B46]">{r.code}</span>
                            <span className="text-xs font-semibold text-[#788095]">
                              • {r.settings.mapId}
                            </span>
                          </div>
                          <div className="text-xs text-[#788095]">
                            {r.players.length}/{r.settings.maxPlayers} players • Starting $
                            {r.settings.startingCash}
                          </div>
                        </div>
                        <button
                          onClick={() => handleJoinRoom(r.code)}
                          className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
                        >
                          Join
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <GameSettingsPanel
                settings={draftSettings}
                isHost={true}
                onChange={handleSettingsChange}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
