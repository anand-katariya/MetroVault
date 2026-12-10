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
    <div className="min-h-screen bg-[#14101D] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 space-y-6">
        {error && (
          <div className="rounded-xl border border-[#DE7448]/50 bg-[#DE7448]/15 px-4 py-3 text-sm text-[#FF9B7D] flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {routeCode && room ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="mv-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#714BE4] px-2.5 py-1 text-xs font-extrabold tracking-widest text-white">
                      {room.code}
                    </span>
                    <span className="text-xs text-[#9D94B3]">
                      {room.settings.isPrivate ? 'Private Room' : 'Public Room'}
                    </span>
                  </div>
                  <h1 className="mt-2 font-display text-2xl font-bold text-white">
                    Game Lobby ({room.players.length}/{room.settings.maxPlayers})
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={copyInviteUrl}
                    className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#3A2F58] border border-[#352B50] text-white gap-1.5"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#39C982]" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Invite Copied!' : 'Copy Invite Link'}
                  </button>
                  {isSeatedInRoom && (
                    <button
                      onClick={handleLeaveRoom}
                      className="btn btn-sm btn-ghost text-[#DE7448] hover:bg-[#DE7448]/15 gap-1"
                    >
                      <DoorOpen className="w-4 h-4" />
                      Leave
                    </button>
                  )}
                </div>
              </div>

              {!isSeatedInRoom && (
                <div className="mv-panel rounded-2xl p-5 space-y-4 border-[#39C982]/45">
                  <h2 className="font-display text-lg font-bold text-white">
                    Customize Your Seat & Join Room {room.code}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-[#9D94B3] mb-1">Player Name</label>
                      <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="input input-bordered w-full bg-[#14101D] border-[#352B50] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#9D94B3] mb-1">Avatar</label>
                      <div className="flex flex-wrap gap-1.5">
                        {PLAYER_AVATARS.slice(0, 8).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setAvatar(a)}
                            className={`h-9 w-9 rounded-lg text-lg ${
                              avatar === a ? 'bg-[#714BE4] ring-2 ring-[#8E6FF7]' : 'bg-[#14101D]'
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9D94B3] mb-1.5">Select Token</label>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {PLAYER_TOKENS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTokenId(t.id)}
                          className={`rounded-xl p-2 flex flex-col items-center gap-1 border text-xs ${
                            selectedTokenId === t.id
                              ? 'border-white bg-[#2A223F]'
                              : 'border-[#352B50] bg-[#14101D]'
                          }`}
                        >
                          <span
                            className="h-6 w-6 rounded-full flex items-center justify-center text-sm"
                            style={{ backgroundColor: t.color }}
                          >
                            {t.icon}
                          </span>
                          <span className="text-[10px] text-[#9D94B3]">{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => handleJoinRoom(room.code)}
                    className="btn w-full rounded-xl bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold"
                  >
                    {busy ? 'Joining...' : 'Join This Room'}
                  </button>
                </div>
              )}

              <div className="mv-panel rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#8E6FF7]" />
                    Players in Lobby ({room.players.length}/{room.settings.maxPlayers})
                  </h2>
                  {isHost &&
                    room.settings.allowBots &&
                    room.players.length < room.settings.maxPlayers && (
                      <button
                        onClick={handleAddBot}
                        className="btn btn-xs rounded-lg bg-[#2A223F] hover:bg-[#714BE4] border border-[#352B50] text-white gap-1"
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
                        initial={{ opacity: 0, scale: 0.92, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center justify-between rounded-xl bg-[#14101D]/90 border border-[#352B50] p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-lg"
                            style={{ backgroundColor: p.tokenColor }}
                          >
                            {p.avatar}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                              <span>{p.name}</span>
                              {p.isHost && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                                  <Crown className="w-3 h-3" />
                                  Host
                                </span>
                              )}
                              {p.isBot && (
                                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                                  BOT
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#39C982]">
                              {p.isConnected ? 'Ready' : 'Reconnecting...'}
                            </div>
                          </div>
                        </div>
                        {isHost && p.isBot && (
                          <button
                            onClick={() => handleRemoveBot(p.id)}
                            className="btn btn-ghost btn-xs text-[#DE7448]"
                            title="Remove bot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {Array.from({
                    length: Math.max(0, room.settings.maxPlayers - room.players.length),
                  }).map((_, idx) => (
                    <div
                      key={`empty-${idx}`}
                      className="flex items-center justify-center rounded-xl border border-dashed border-[#352B50] p-3 text-xs text-[#9D94B3] min-h-[66px]"
                    >
                      Open Seat
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: activeMap.themeColor }}
                    >
                      <Globe className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-[11px] text-[#9D94B3]">Selected Map</div>
                      <div className="text-xs font-bold text-white">
                        {activeMap.name} • {activeMap.spaceCount} Spaces
                      </div>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#211B31] px-2.5 py-1 text-xs font-bold text-[#39C982]">
                    ${room.settings.startingCash} Start
                  </span>
                </div>

                {isHost && (
                  <button
                    disabled={room.players.length < 2}
                    onClick={handleStartGame}
                    className="btn btn-lg w-full rounded-xl bg-[#714BE4] hover:bg-[#8561F2] disabled:bg-[#2A223F] disabled:text-[#9D94B3] border-none text-white font-extrabold gap-2 shadow-glow"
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
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="mv-panel rounded-2xl p-6 space-y-5">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">
                    Create or Join a Match
                  </h1>
                  <p className="text-sm text-[#9D94B3] mt-1">
                    Choose your identity and token, then launch a room or enter an invite code.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                      Player Name
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="input input-bordered w-full bg-[#14101D] border-[#352B50] text-white"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                      Avatar
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PLAYER_AVATARS.slice(0, 8).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setAvatar(a)}
                          className={`h-9 w-9 rounded-lg text-lg transition ${
                            avatar === a ? 'bg-[#714BE4] ring-2 ring-[#8E6FF7]' : 'bg-[#14101D]'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                    Player Token & Color
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {PLAYER_TOKENS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTokenId(t.id)}
                        className={`rounded-xl p-2 flex flex-col items-center gap-1 border transition ${
                          selectedTokenId === t.id
                            ? 'border-white bg-[#2A223F]'
                            : 'border-[#352B50] bg-[#14101D] hover:border-[#714BE4]'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full flex items-center justify-center text-sm"
                          style={{ backgroundColor: t.color }}
                        >
                          {t.icon}
                        </span>
                        <span className="text-[10px] text-[#9D94B3]">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    disabled={busy}
                    onClick={handleCreateRoom}
                    className="btn flex-1 rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold gap-2"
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
                      className="input input-bordered flex-1 rounded-xl bg-[#14101D] border-[#352B50] text-white uppercase tracking-widest"
                    />
                    <button
                      disabled={busy || !joinCodeInput.trim()}
                      onClick={() => handleJoinRoom(joinCodeInput)}
                      className="btn rounded-xl bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </div>

              <div className="mv-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">Public Rooms</h2>
                  <button
                    onClick={refreshPublicRooms}
                    className="btn btn-xs btn-ghost text-[#9D94B3] hover:text-white gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#352B50] p-6 text-center text-sm text-[#9D94B3]">
                    No public rooms open right now. Create one or toggle "Private room" off!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {publicRooms.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl bg-[#14101D] border border-[#352B50] px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{r.code}</span>
                            <span className="text-xs text-[#9D94B3]">• {r.settings.mapId}</span>
                          </div>
                          <div className="text-xs text-[#9D94B3]">
                            {r.players.length}/{r.settings.maxPlayers} players • Starting $
                            {r.settings.startingCash}
                          </div>
                        </div>
                        <button
                          onClick={() => handleJoinRoom(r.code)}
                          className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white"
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
