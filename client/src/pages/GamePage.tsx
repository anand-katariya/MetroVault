import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
  Plus,
  Settings,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  COLOR_GROUP_HEX,
  getBoardMap,
  RoomSummaryDTO,
  TradeOfferItems,
} from '@metrovault/shared';
import { api } from '../services/api';
import { getSocket, newActionId } from '../services/socket';
import { sound } from '../services/sound';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useGameStore } from '../stores/gameStore';
import { useUiStore } from '../stores/uiStore';
import { useBoardAnimation } from '../hooks/useBoardAnimation';
import { MetroVaultLogo } from '../components/Artwork';
import { GameBoard } from '../components/GameBoard';
import { PlayerDashboard } from '../components/PlayerDashboard';
import { ActionPanel } from '../components/ActionPanel';
import { ChatPanel } from '../components/ChatPanel';
import { PropertyDetailModal } from '../components/PropertyDetailModal';
import { AuctionModal } from '../components/AuctionModal';
import { TradeModal } from '../components/TradeModal';
import { CardPopup } from '../components/CardPopup';
import { VictoryModal } from '../components/VictoryModal';
import { PlayerInspectModal } from '../components/PlayerInspectModal';

export function GamePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();

  const { user } = useAuthStore();
  const { soundEnabled, toggleSound } = useUiStore();
  const {
    room,
    myPlayerId,
    chatMessages,
    setRoom,
    setMyPlayerId,
    setChatMessages,
    appendChatMessage,
  } = useRoomStore();

  const {
    gameState,
    selectedSpaceIndex,
    inspectedPlayerId,
    tradeModalOpen,
    tradeTargetPlayerId,
    mobileChatOpen,
    toasts,
    setGameState,
    setSelectedSpaceIndex,
    setInspectedPlayerId,
    openTradeModal,
    closeTradeModal,
    setMobileChatOpen,
    pushToast,
    dismissToast,
  } = useGameStore();

  const [dismissedCardTs, setDismissedCardTs] = useState<number>(0);
  const [rollPending, setRollPending] = useState(false);
  const [mobilePlayersOpen, setMobilePlayersOpen] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const prevVersionRef = useRef<number | null>(null);

  const animation = useBoardAnimation(gameState);
  const isAnimationBusy = animation.isDiceRolling || animation.isTokenMoving;

  useEffect(() => {
    if (!code) return;
    api
      .getRoom(code.toUpperCase())
      .then((res) => {
        setRoom(res.room);
        if (user) {
          const match = res.room.players.find(
            (p) =>
              (!user.isGuest && p.userId === user.id) ||
              (user.isGuest && p.guestId === user.id)
          );
          if (match) setMyPlayerId(match.id);
        }
      })
      .catch(() => {
        navigate('/lobby');
      });
  }, [code, user?.id]);

  useEffect(() => {
    if (!code || !user) return;
    const roomCode = code.toUpperCase();
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const joinSocket = () => {
      socket.emit('room:join_socket', { roomCode });
    };

    const handleRoomUpdated = (payload: { room: RoomSummaryDTO; myPlayerId?: string }) => {
      setRoom(payload.room);
      if (payload.myPlayerId) setMyPlayerId(payload.myPlayerId);
      if (payload.room.status === 'LOBBY') {
        navigate(`/room/${payload.room.code}`);
      }
    };

    const handleGameState = (payload: { room?: RoomSummaryDTO; gameState: any }) => {
      setRollPending(false);
      if (payload.room) setRoom(payload.room);
      setGameState(payload.gameState);
    };

    const handleChatHistory = (payload: { messages: typeof chatMessages }) => {
      setChatMessages(payload.messages);
    };

    const handleChatNew = (payload: { message: (typeof chatMessages)[number] }) => {
      appendChatMessage(payload.message);
    };

    const handleError = (payload: { error: string }) => {
      setRollPending(false);
      pushToast(payload.error, 'error');
    };

    socket.on('connect', joinSocket);
    socket.on('room:updated', handleRoomUpdated);
    socket.on('game:state', handleGameState);
    socket.on('chat:history', handleChatHistory);
    socket.on('chat:new', handleChatNew);
    socket.on('error', handleError);

    if (socket.connected) joinSocket();

    return () => {
      socket.off('connect', joinSocket);
      socket.off('room:updated', handleRoomUpdated);
      socket.off('game:state', handleGameState);
      socket.off('chat:history', handleChatHistory);
      socket.off('chat:new', handleChatNew);
      socket.off('error', handleError);
    };
  }, [code, user?.id]);

  useEffect(() => {
    if (!gameState) return;
    const prevVersion = prevVersionRef.current;
    prevVersionRef.current = gameState.version;
    if (prevVersion === null || prevVersion === gameState.version) return;

    const latestLog = gameState.logs[gameState.logs.length - 1];
    if (!latestLog) return;
    if (latestLog.type === 'PROPERTY') sound.purchase();
    else if (latestLog.type === 'RENT') sound.cash();
    else if (latestLog.type === 'VICTORY') sound.victory();
  }, [gameState]);

  const map = useMemo(
    () => getBoardMap(gameState?.mapId || room?.settings.mapId || 'classic-world'),
    [gameState?.mapId, room?.settings.mapId]
  );

  const myPlayer = useMemo(() => {
    if (!gameState) return null;
    if (myPlayerId && gameState.players[myPlayerId]) return gameState.players[myPlayerId];
    if (!user) return null;
    return (
      Object.values(gameState.players).find(
        (p) =>
          (!user.isGuest && p.userId === user.id) ||
          (user.isGuest && p.guestId === user.id)
      ) ?? null
    );
  }, [gameState, myPlayerId, user]);

  const resolvedPlayerId = myPlayer?.id ?? myPlayerId;
  const isHost = Boolean(myPlayer?.isHost);

  const myProperties = useMemo(() => {
    if (!gameState || !resolvedPlayerId) return [];
    return Object.values(gameState.properties).filter(
      (p) => p.ownerId === resolvedPlayerId
    );
  }, [gameState, resolvedPlayerId]);

  const pendingTradeCount = useMemo(() => {
    if (!gameState || !resolvedPlayerId) return 0;
    return gameState.activeTrades.filter(
      (t) =>
        (t.status === 'PENDING' || t.status === 'COUNTERED') &&
        (t.toPlayerId === resolvedPlayerId || t.fromPlayerId === resolvedPlayerId)
    ).length;
  }, [gameState, resolvedPlayerId]);

  const emitAction = (event: string, payload: Record<string, unknown> = {}) => {
    if (!room) return;
    sound.click();
    if (event === 'game:roll') {
      if (rollPending || isAnimationBusy) return;
      setRollPending(true);
    }
    getSocket().emit(event, {
      roomCode: room.code,
      actionId: newActionId(),
      ...payload,
    });
  };

  if (!room || !gameState) {
    return (
      <div className="min-h-screen bg-[#14101D] flex flex-col items-center justify-center gap-4 p-4">
        <span className="loading loading-spinner loading-lg text-[#714BE4]" />
        <p className="text-sm font-medium text-[#9D94B3]">Synchronizing tabletop state...</p>
      </div>
    );
  }

  const inviteUrl = `${window.location.origin}/room/${room.code}`;
  const drawnCardVisible =
    !isAnimationBusy &&
    gameState.lastDrawnCard &&
    gameState.lastDrawnCard.timestamp > dismissedCardTs
      ? {
          card: gameState.lastDrawnCard.card,
          playerName:
            gameState.players[gameState.lastDrawnCard.playerId]?.name ?? 'Player',
          timestamp: gameState.lastDrawnCard.timestamp,
        }
      : null;

  return (
    <div className="min-h-screen bg-[#14101D] text-white flex flex-col">
      {/* Mobile Header */}
      <header className="xl:hidden border-b border-[#33294D] bg-[#181326] px-3 py-2 flex items-center justify-between gap-2 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/room/${room.code}`)}
            className="btn btn-xs btn-ghost text-[#9D94B3] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <MetroVaultLogo size={26} />
          <span className="font-display text-sm font-bold text-white">METROVAULT</span>
          <span className="rounded bg-[#2A223F] px-1.5 py-0.5 text-[10px] font-bold text-[#8E6FF7]">
            {room.code}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            className="btn btn-xs btn-ghost text-[#9D94B3]"
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileChatOpen(true)}
            className="btn btn-xs rounded-lg bg-[#714BE4] border-none text-white gap-1"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Chat
          </button>
        </div>
      </header>

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed top-4 right-4 z-50 space-y-2 max-w-xs">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-tabletop ${
                t.tone === 'error'
                  ? 'border-[#DE7448] bg-[#2D1B22] text-[#FF9B7D]'
                  : 'border-[#714BE4] bg-[#211B31] text-white'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}

      {/* RichUp-inspired 3-Column Game Arena */}
      <main className="mx-auto w-full max-w-[1620px] flex-1 p-2 sm:p-3.5 grid gap-3.5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Brand + Share Game + Chat */}
        <div className="hidden xl:flex xl:col-span-3 flex-col gap-3.5 h-[calc(100vh-1.75rem)] max-h-[820px]">
          {/* Brand & Quick Icons */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <MetroVaultLogo size={30} />
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                METRO<span className="text-[#8E6FF7]">VAULT</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate(`/room/${room.code}`)}
                title="Back to Lobby"
                className="btn btn-xs btn-ghost text-[#9D94B3] hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                className="btn btn-xs btn-ghost text-[#9D94B3] hover:text-white"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Share this game card */}
          <div className="mv-panel rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-bold text-white text-center">Share this game</div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="input input-xs flex-1 rounded-lg bg-[#14101D] border-[#352B50] text-[#9D94B3] text-[11px]"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(inviteUrl);
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 1800);
                }}
                className="btn btn-xs rounded-lg bg-[#2A223F] hover:bg-[#3A2F58] border-[#352B50] text-white gap-1"
              >
                {copiedInvite ? <Check className="w-3 h-3 text-[#39C982]" /> : <Copy className="w-3 h-3" />}
                {copiedInvite ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="btn btn-xs rounded-lg bg-[#2A223F] hover:bg-[#3A2F58] border-[#352B50] text-white gap-1"
              >
                <Settings className="w-3 h-3" />
                Rules
              </button>
            </div>
          </div>

          {/* Chat fills remaining left column height */}
          <ChatPanel
            messages={chatMessages}
            onSendMessage={(content) =>
              getSocket().emit('chat:send', { roomCode: room.code, content })
            }
            disabled={!resolvedPlayerId}
            className="flex-1 min-h-0"
          />
        </div>

        {/* CENTER COLUMN: Square Board */}
        <div className="xl:col-span-6 order-1 xl:order-2 flex items-center justify-center">
          <GameBoard
            map={map}
            gameState={gameState}
            settings={room.settings}
            myPlayerId={resolvedPlayerId}
            animation={animation}
            rollPending={rollPending}
            onRollDice={() => emitAction('game:roll')}
            onBuyProperty={() => emitAction('game:buy')}
            onDeclineProperty={() => emitAction('game:decline')}
            onEndTurn={() => emitAction('game:end_turn')}
            onSelectSpace={(idx) => setSelectedSpaceIndex(idx)}
          />
        </div>

        {/* RIGHT COLUMN: Players + Action/Bankrupt + Trades + My properties */}
        <div className="xl:col-span-3 order-2 xl:order-3 space-y-3">
          {/* Mobile Collapsible Players Toggle */}
          <div className="xl:hidden">
            <button
              type="button"
              onClick={() => setMobilePlayersOpen((v) => !v)}
              className="btn btn-sm w-full rounded-xl bg-[#211B31] border border-[#352B50] text-white justify-between"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <Users className="w-4 h-4 text-[#8E6FF7]" />
                Players ({gameState.playerOrder.length})
              </span>
              {mobilePlayersOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className={mobilePlayersOpen ? 'block' : 'hidden xl:block'}>
            <PlayerDashboard
              gameState={gameState}
              map={map}
              myPlayerId={resolvedPlayerId}
              onInspectPlayer={(pid) => setInspectedPlayerId(pid)}
              onTradeWithPlayer={(pid) => openTradeModal(pid)}
            />
          </div>

          <ActionPanel
            gameState={gameState}
            myPlayerId={resolvedPlayerId}
            isAnimationBusy={isAnimationBusy}
            onPayBail={() => emitAction('game:pay_bail')}
            onUseReleaseCard={() => emitAction('game:use_release_card')}
            onSettleDebt={() => emitAction('game:settle_debt')}
            onDeclareBankruptcy={() => emitAction('game:declare_bankruptcy')}
          />

          {/* Trades Bar (matches Screenshot 2: "Trades" + "+ Create") */}
          {myPlayer && !myPlayer.isBankrupt && gameState.phase !== 'GAME_OVER' && (
            <div className="mv-panel rounded-xl px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">Trades</span>
                {pendingTradeCount > 0 && (
                  <span className="badge badge-xs bg-[#39C982] text-[#091B12] border-none font-bold">
                    {pendingTradeCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => openTradeModal(null)}
                className="btn btn-xs rounded-lg bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Create
              </button>
            </div>
          )}

          {/* My Properties Panel (matches Screenshot 2: "My properties (N)") */}
          <div className="mv-panel rounded-xl p-3 space-y-2">
            <div className="text-xs font-bold text-white text-center">
              My properties ({myProperties.length})
            </div>

            {myProperties.length === 0 ? (
              <div className="rounded-lg bg-[#181326] py-6 text-center text-xs text-[#9D94B3]">
                No properties owned yet
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto mv-scrollbar">
                {myProperties.map((prop) => {
                  const sp = map.spaces[prop.spaceIndex];
                  if (!sp?.property) return null;
                  return (
                    <button
                      key={prop.spaceIndex}
                      type="button"
                      onClick={() => setSelectedSpaceIndex(prop.spaceIndex)}
                      className="w-full flex items-center justify-between rounded-lg bg-[#181326] hover:bg-[#2A223F] border border-[#33294D] px-2.5 py-1.5 text-xs transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: COLOR_GROUP_HEX[sp.property.colorGroup],
                          }}
                        />
                        <span className="font-semibold text-white truncate">{sp.name}</span>
                      </span>
                      <span className="text-[11px] text-[#9D94B3] shrink-0">
                        {prop.isMortgaged
                          ? 'Mortgaged'
                          : prop.houses === 5
                          ? '🏨'
                          : prop.houses > 0
                          ? `🏠x${prop.houses}`
                          : `$${sp.property.price}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Chat Drawer */}
      {mobileChatOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#14101D] h-full p-3 flex flex-col">
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setMobileChatOpen(false)}
                aria-label="Close chat drawer"
                className="btn btn-sm btn-ghost text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ChatPanel
              messages={chatMessages}
              onSendMessage={(content) =>
                getSocket().emit('chat:send', { roomCode: room.code, content })
              }
              disabled={!resolvedPlayerId}
              className="flex-1"
            />
          </div>
        </div>
      )}

      {/* Active Room Rules Quick Modal */}
      {settingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="mv-panel w-full max-w-sm rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">Room Rules</h3>
              <button
                onClick={() => setSettingsModalOpen(false)}
                className="rounded-lg p-1 text-[#9D94B3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {[
                ['Map', map.name],
                ['Starting Cash', `$${room.settings.startingCash}`],
                ['x2 Rent Full Set', room.settings.doubleRentFullSet ? 'Enabled' : 'Disabled'],
                ['Vacation Cash Pool', room.settings.vacationCash ? 'Enabled' : 'Disabled'],
                ['Auctions', room.settings.auctionEnabled ? 'Enabled' : 'Disabled'],
                ['No Rent in Prison', room.settings.noRentInPrison ? 'Enabled' : 'Disabled'],
                ['Mortgages', room.settings.mortgageEnabled ? 'Enabled' : 'Disabled'],
                ['Even Build', room.settings.evenBuild ? 'Enabled' : 'Disabled'],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between rounded-lg bg-[#14101D] px-3 py-1.5"
                >
                  <span className="text-[#9D94B3]">{k}</span>
                  <span className="font-bold text-white">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Game Modals */}
      <PropertyDetailModal
        spaceIndex={selectedSpaceIndex}
        map={map}
        gameState={gameState}
        settings={room.settings}
        myPlayerId={resolvedPlayerId}
        onClose={() => setSelectedSpaceIndex(null)}
        onBuild={(idx) => emitAction('game:build', { spaceIndex: idx })}
        onSellBuilding={(idx) => emitAction('game:sell_building', { spaceIndex: idx })}
        onMortgage={(idx) => emitAction('game:mortgage', { spaceIndex: idx })}
        onUnmortgage={(idx) => emitAction('game:unmortgage', { spaceIndex: idx })}
      />

      <PlayerInspectModal
        playerId={inspectedPlayerId}
        gameState={gameState}
        map={map}
        onClose={() => setInspectedPlayerId(null)}
        onSelectSpace={(idx) => setSelectedSpaceIndex(idx)}
      />

      {!isAnimationBusy && (
        <AuctionModal
          auction={gameState.activeAuction}
          gameState={gameState}
          myPlayerId={resolvedPlayerId}
          onBid={(amount) => emitAction('game:auction_bid', { amount })}
          onPass={() => emitAction('game:auction_pass')}
        />
      )}

      <TradeModal
        open={tradeModalOpen}
        initialTargetPlayerId={tradeTargetPlayerId}
        map={map}
        gameState={gameState}
        myPlayerId={resolvedPlayerId}
        onClose={closeTradeModal}
        onProposeTrade={(toPlayerId, offer: TradeOfferItems, request: TradeOfferItems) =>
          emitAction('game:trade_propose', { toPlayerId, offer, request })
        }
        onRespondTrade={(tradeId, action, counterOffer) =>
          emitAction('game:trade_respond', { tradeId, action, counterOffer })
        }
      />

      <CardPopup
        drawn={drawnCardVisible}
        onDismiss={() =>
          setDismissedCardTs(gameState.lastDrawnCard?.timestamp ?? Date.now())
        }
      />

      <VictoryModal
        gameState={gameState}
        isHost={isHost}
        onPlayAgain={() => emitAction('room:play_again')}
        onReturnToLobby={() => emitAction('room:return_to_lobby')}
      />
    </div>
  );
}
