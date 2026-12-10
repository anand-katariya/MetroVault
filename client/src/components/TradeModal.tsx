import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, RefreshCw, X } from 'lucide-react';
import {
  BoardMapConfig,
  GameState,
  getMapColorGroupHex,
  TradeOfferItems,
} from '@metrovault/shared';

interface TradeModalProps {
  open: boolean;
  initialTargetPlayerId: string | null;
  map: BoardMapConfig;
  gameState: GameState;
  myPlayerId: string | null;
  onClose: () => void;
  onProposeTrade: (
    toPlayerId: string,
    offer: TradeOfferItems,
    request: TradeOfferItems
  ) => void;
  onRespondTrade: (
    tradeId: string,
    action: 'ACCEPT' | 'REJECT' | 'COUNTER' | 'CANCEL',
    counterOffer?: { offer: TradeOfferItems; request: TradeOfferItems }
  ) => void;
}

export function TradeModal({
  open,
  initialTargetPlayerId,
  map,
  gameState,
  myPlayerId,
  onClose,
  onProposeTrade,
  onRespondTrade,
}: TradeModalProps) {
  const otherPlayers = gameState.playerOrder
    .map((id) => gameState.players[id])
    .filter((p) => p && p.id !== myPlayerId && !p.isBankrupt);

  const [targetId, setTargetId] = useState<string>(
    initialTargetPlayerId || otherPlayers[0]?.id || ''
  );
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [counterTradeId, setCounterTradeId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTargetPlayerId) {
      setTargetId(initialTargetPlayerId);
    } else if (!targetId && otherPlayers[0]) {
      setTargetId(otherPlayers[0].id);
    }
  }, [initialTargetPlayerId, open]);

  if (!open || !myPlayerId) return null;

  const myPlayer = gameState.players[myPlayerId];
  const targetPlayer = gameState.players[targetId];

  const myProperties = Object.values(gameState.properties).filter(
    (p) => p.ownerId === myPlayerId
  );
  const targetProperties = Object.values(gameState.properties).filter(
    (p) => p.ownerId === targetId
  );

  const activeTrades = gameState.activeTrades.filter(
    (t) =>
      (t.status === 'PENDING' || t.status === 'COUNTERED') &&
      (t.fromPlayerId === myPlayerId || t.toPlayerId === myPlayerId)
  );

  const toggleProp = (list: number[], setList: (v: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId) return;
    const offer: TradeOfferItems = {
      cash: Math.max(0, Math.floor(offerCash)),
      propertyIndices: offerProps,
    };
    const request: TradeOfferItems = {
      cash: Math.max(0, Math.floor(requestCash)),
      propertyIndices: requestProps,
    };
    if (counterTradeId) {
      onRespondTrade(counterTradeId, 'COUNTER', { offer, request });
      setCounterTradeId(null);
    } else {
      onProposeTrade(targetId, offer, request);
    }
    setOfferCash(0);
    setRequestCash(0);
    setOfferProps([]);
    setRequestProps([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="mv-panel w-full max-w-2xl rounded-2xl p-5 space-y-5 max-h-[90vh] overflow-y-auto mv-scrollbar">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#8E6FF7]" />
            <h2 className="font-display text-xl font-bold text-white">Trade Center</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close trade center"
            className="rounded-lg p-1.5 text-[#9D94B3] hover:bg-[#2A223F] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {activeTrades.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#39C982]">
              Active Offers
            </div>
            {activeTrades.map((t) => {
              const from = gameState.players[t.fromPlayerId];
              const to = gameState.players[t.toPlayerId];
              const isRecipient = t.toPlayerId === myPlayerId;
              return (
                <div
                  key={t.id}
                  className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">
                      {from?.name} → {to?.name}
                    </span>
                    <span className="rounded bg-[#714BE4]/30 px-2 py-0.5 text-[10px] text-[#8E6FF7]">
                      {t.status}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-[#211B31] p-2">
                      <div className="text-[#9D94B3] mb-1">{from?.name} offers:</div>
                      <div className="text-white font-semibold">
                        ${t.offer.cash}{' '}
                        {t.offer.propertyIndices.length > 0 &&
                          `+ ${t.offer.propertyIndices
                            .map((i) => map.spaces[i]?.name)
                            .join(', ')}`}
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#211B31] p-2">
                      <div className="text-[#9D94B3] mb-1">For {to?.name}'s:</div>
                      <div className="text-white font-semibold">
                        ${t.request.cash}{' '}
                        {t.request.propertyIndices.length > 0 &&
                          `+ ${t.request.propertyIndices
                            .map((i) => map.spaces[i]?.name)
                            .join(', ')}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isRecipient ? (
                      <>
                        <button
                          onClick={() => onRespondTrade(t.id, 'ACCEPT')}
                          className="btn btn-xs bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept
                        </button>
                        <button
                          onClick={() => {
                            setCounterTradeId(t.id);
                            setTargetId(t.fromPlayerId);
                            setOfferCash(t.request.cash);
                            setRequestCash(t.offer.cash);
                            setOfferProps(t.request.propertyIndices);
                            setRequestProps(t.offer.propertyIndices);
                          }}
                          className="btn btn-xs bg-[#714BE4] hover:bg-[#8561F2] border-none text-white gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Counteroffer
                        </button>
                        <button
                          onClick={() => onRespondTrade(t.id, 'REJECT')}
                          className="btn btn-xs bg-[#DE7448] hover:bg-[#c86239] border-none text-white"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => onRespondTrade(t.id, 'CANCEL')}
                        className="btn btn-xs bg-[#2A223F] text-[#9D94B3] hover:text-white border-none"
                      >
                        Cancel Offer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
              {counterTradeId ? 'Send Counteroffer To' : 'Trade Partner'}
            </label>
            <select
              value={targetId}
              disabled={Boolean(counterTradeId)}
              onChange={(e) => {
                setTargetId(e.target.value);
                setRequestProps([]);
              }}
              className="select select-sm bg-[#14101D] border-[#352B50] text-white"
            >
              {otherPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.avatar} {p.name} (${p.cash})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 space-y-3">
              <div className="text-xs font-bold text-[#39C982]">
                You Offer ({myPlayer?.name})
              </div>
              <div>
                <label className="text-[11px] text-[#9D94B3]">
                  Cash (max ${myPlayer?.cash ?? 0})
                </label>
                <input
                  type="number"
                  min={0}
                  max={myPlayer?.cash ?? 0}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  className="input input-sm w-full bg-[#211B31] border-[#352B50] text-white mt-1"
                />
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto mv-scrollbar">
                {myProperties.length === 0 ? (
                  <div className="text-[11px] text-[#9D94B3]">No properties owned</div>
                ) : (
                  myProperties.map((prop) => {
                    const sp = map.spaces[prop.spaceIndex];
                    const selected = offerProps.includes(prop.spaceIndex);
                    return (
                      <button
                        key={prop.spaceIndex}
                        type="button"
                        onClick={() => toggleProp(offerProps, setOfferProps, prop.spaceIndex)}
                        className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs border ${
                          selected
                            ? 'bg-[#714BE4]/35 border-[#8E6FF7] text-white'
                            : 'bg-[#211B31] border-[#33294D] text-[#9D94B3]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.property
                                ? getMapColorGroupHex(map.id, sp.property.colorGroup)
                                : '#8E6FF7',
                            }}
                          />
                          {sp?.name}
                        </span>
                        <span>${sp?.property?.price}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 space-y-3">
              <div className="text-xs font-bold text-[#8E6FF7]">
                You Request ({targetPlayer?.name ?? 'Partner'})
              </div>
              <div>
                <label className="text-[11px] text-[#9D94B3]">
                  Cash (max ${targetPlayer?.cash ?? 0})
                </label>
                <input
                  type="number"
                  min={0}
                  max={targetPlayer?.cash ?? 0}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  className="input input-sm w-full bg-[#211B31] border-[#352B50] text-white mt-1"
                />
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto mv-scrollbar">
                {targetProperties.length === 0 ? (
                  <div className="text-[11px] text-[#9D94B3]">No properties owned</div>
                ) : (
                  targetProperties.map((prop) => {
                    const sp = map.spaces[prop.spaceIndex];
                    const selected = requestProps.includes(prop.spaceIndex);
                    return (
                      <button
                        key={prop.spaceIndex}
                        type="button"
                        onClick={() =>
                          toggleProp(requestProps, setRequestProps, prop.spaceIndex)
                        }
                        className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs border ${
                          selected
                            ? 'bg-[#714BE4]/35 border-[#8E6FF7] text-white'
                            : 'bg-[#211B31] border-[#33294D] text-[#9D94B3]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.property
                                ? getMapColorGroupHex(map.id, sp.property.colorGroup)
                                : '#8E6FF7',
                            }}
                          />
                          {sp?.name}
                        </span>
                        <span>${sp?.property?.price}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {counterTradeId && (
              <button
                type="button"
                onClick={() => setCounterTradeId(null)}
                className="btn btn-sm bg-[#2A223F] border-none text-white"
              >
                Cancel Counter
              </button>
            )}
            <button
              type="submit"
              disabled={!targetId}
              className="btn btn-sm flex-1 rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold"
            >
              {counterTradeId ? 'Send Counteroffer' : 'Send Trade Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
