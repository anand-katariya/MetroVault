import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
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
  const prevVersionRef = useRef<number | null>(null);

  const animation = useBoardAnimation(gameState);
  const isAnimationBusy = animation.isDiceRolling || animation.isTokenMoving;

  // Fetch room on reload & resolve playerId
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

  // Connect & listen to Socket.IO game events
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

  // Trigger contextual tabletop sound effects on authoritative transitions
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
      <div className="min-h-screen bg-[#F8F5EC] flex flex-col items-center justify-center gap-4 p-4">
        <span className="loading loading-spinner loading-lg text-[#39BFA5]" />
        <p className="text-sm font-semibold text-[#788095]">Synchronizing tabletop state...</p>
      </div>
    );
  }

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
    <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
      {/* Tabletop Top Bar */}
      <header className="border-b border-[#E6DFCE] bg-[#FFFFFF]/95 px-4 py-2.5 sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/room/${room.code}`)}
              className="btn btn-xs sm:btn-sm btn-ghost rounded-xl text-[#788095] hover:text-[#202B46] gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Lobby</span>
            </button>
            <div className="flex items-center gap-2">
              <MetroVaultLogo size={28} />
              <span className="font-display text-base font-bold text-[#202B46]">MetroVault</span>
              <span className="rounded-lg bg-[#202B46] px-2 py-0.5 text-xs font-extrabold text-white">
                {room.code}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
              className="btn btn-xs sm:btn-sm btn-ghost rounded-xl text-[#788095] hover:text-[#202B46]"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {myPlayer && (
              <div className="rounded-xl bg-[#E9F9F5] border border-[#39BFA5]/40 px-3 py-1 text-xs font-extrabold text-[#1B7D6A]">
                {myPlayer.avatar} ${myPlayer.cash}
              </div>
            )}
            <button
              onClick={() => setMobileChatOpen(true)}
              className="xl:hidden btn btn-xs sm:btn-sm rounded-xl bg-[#202B46] border-none text-white font-bold gap-1"
            >
              <MessageSquare className="w-4 h-4" />
              Chat
            </button>
          </div>
        </div>
      </header>

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed top-16 right-4 z-50 space-y-2 max-w-xs">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`cursor-pointer rounded-2xl border px-3.5 py-2.5 text-xs font-bold shadow-tabletop ${
                t.tone === 'error'
                  ? 'border-[#FF806B] bg-[#FFF0ED] text-[#C9432F]'
                  : 'border-[#39BFA5] bg-[#FFFFFF] text-[#202B46]'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}

      {/* Main Responsive Layout */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-2.5 sm:p-4 grid gap-4 xl:grid-cols-12 items-start">
        {/* Left Sidebar: Action Panel + Collapsible Players on Mobile */}
        <div className="xl:col-span-3 space-y-4 order-2 xl:order-1">
          <ActionPanel
            gameState={gameState}
            map={map}
            settings={room.settings}
            myPlayerId={resolvedPlayerId}
            isAnimationBusy={isAnimationBusy}
            rollPending={rollPending}
            onRollDice={() => emitAction('game:roll')}
            onBuyProperty={() => emitAction('game:buy')}
            onDeclineProperty={() => emitAction('game:decline')}
            onEndTurn={() => emitAction('game:end_turn')}
            onPayBail={() => emitAction('game:pay_bail')}
            onUseReleaseCard={() => emitAction('game:use_release_card')}
            onSettleDebt={() => emitAction('game:settle_debt')}
            onDeclareBankruptcy={() => emitAction('game:declare_bankruptcy')}
            onOpenTrade={() => openTradeModal(null)}
            onInspectSpace={(idx) => setSelectedSpaceIndex(idx)}
          />

          {/* Mobile collapsible toggle for players list */}
          <div className="xl:hidden">
            <button
              type="button"
              onClick={() => setMobilePlayersOpen((v) => !v)}
              className="btn btn-sm w-full rounded-2xl bg-[#FFFFFF] border border-[#E6DFCE] text-[#202B46] font-bold justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-[#39BFA5]" />
                Players & Balances ({gameState.playerOrder.length})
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
        </div>

        {/* Center: Square Board */}
        <div className="xl:col-span-6 order-1 xl:order-2">
          <GameBoard
            map={map}
            gameState={gameState}
            settings={room.settings}
            myPlayerId={resolvedPlayerId}
            animation={animation}
            rollPending={rollPending}
            onRollDice={() => emitAction('game:roll')}
            onSelectSpace={(idx) => setSelectedSpaceIndex(idx)}
          />
        </div>

        {/* Right Sidebar (Desktop): Integrated Chat */}
        <div className="hidden xl:block xl:col-span-3 order-3 h-[760px]">
          <ChatPanel
            messages={chatMessages}
            onSendMessage={(content) =>
              getSocket().emit('chat:send', { roomCode: room.code, content })
            }
            disabled={!resolvedPlayerId}
            className="h-full"
          />
        </div>
      </main>

      {/* Mobile Collapsible Chat Drawer */}
      {mobileChatOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end bg-[#202B46]/50 backdrop-blur-[2px]">
          <div className="w-full max-w-sm bg-[#F8F5EC] h-full p-3 flex flex-col">
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setMobileChatOpen(false)}
                aria-label="Close chat drawer"
                className="btn btn-sm btn-ghost text-[#202B46]"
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

      {/* Modals */}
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
