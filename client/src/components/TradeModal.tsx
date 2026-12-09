import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, RefreshCw, X } from 'lucide-react';
import {
  BoardMapConfig,
  COLOR_GROUP_HEX,
  GameState,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B46]/50 p-4 backdrop-blur-[2px]">
      <div className="mv-panel w-full max-w-2xl rounded-3xl p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto mv-scrollbar">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A994F5]/20">
              <ArrowLeftRight className="w-5 h-5 text-[#202B46]" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#202B46]">Trade Center</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close trade center"
            className="rounded-xl p-1.5 text-[#788095] hover:bg-[#F8F5EC] hover:text-[#202B46]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Trades */}
        {activeTrades.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#1B7D6A]">
              Active Offers
            </div>
            {activeTrades.map((t) => {
              const from = gameState.players[t.fromPlayerId];
              const to = gameState.players[t.toPlayerId];
              const isRecipient = t.toPlayerId === myPlayerId;
              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#202B46]">
                      {from?.name} → {to?.name}
                    </span>
                    <span className="rounded-full bg-[#A994F5]/25 px-2.5 py-0.5 text-[10px] font-bold text-[#202B46]">
                      {t.status}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#FFFFFF] border border-[#E6DFCE] p-2.5">
                      <div className="text-[#788095] font-semibold mb-1">{from?.name} offers:</div>
                      <div className="text-[#202B46] font-bold">
                        ${t.offer.cash}{' '}
                        {t.offer.propertyIndices.length > 0 &&
                          `+ ${t.offer.propertyIndices
                            .map((i) => map.spaces[i]?.name)
                            .join(', ')}`}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FFFFFF] border border-[#E6DFCE] p-2.5">
                      <div className="text-[#788095] font-semibold mb-1">For {to?.name}'s:</div>
                      <div className="text-[#202B46] font-bold">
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
                          className="btn btn-xs rounded-lg bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold gap-1"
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
                          className="btn btn-xs rounded-lg bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Counteroffer
                        </button>
                        <button
                          onClick={() => onRespondTrade(t.id, 'REJECT')}
                          className="btn btn-xs rounded-lg bg-[#FF806B] hover:bg-[#ea6b56] border-none text-white font-bold"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => onRespondTrade(t.id, 'CANCEL')}
                        className="btn btn-xs rounded-lg bg-[#FFFFFF] border border-[#DCD4C0] text-[#788095] hover:text-[#202B46]"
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

        {/* New / Counter Trade Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs font-extrabold uppercase tracking-wider text-[#202B46]">
              {counterTradeId ? 'Send Counteroffer To' : 'Trade Partner'}
            </label>
            <select
              value={targetId}
              disabled={Boolean(counterTradeId)}
              onChange={(e) => {
                setTargetId(e.target.value);
                setRequestProps([]);
              }}
              className="select select-sm rounded-xl bg-[#F8F5EC] border-[#DCD4C0] text-[#202B46] font-bold"
            >
              {otherPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.avatar} {p.name} (${p.cash})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 space-y-3">
              <div className="text-xs font-extrabold text-[#1B7D6A]">
                You Offer ({myPlayer?.name})
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#788095]">
                  Cash (max ${myPlayer?.cash ?? 0})
                </label>
                <input
                  type="number"
                  min={0}
                  max={myPlayer?.cash ?? 0}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  className="input input-sm w-full rounded-xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-bold mt-1"
                />
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto mv-scrollbar">
                {myProperties.length === 0 ? (
                  <div className="text-[11px] text-[#788095]">No properties owned</div>
                ) : (
                  myProperties.map((prop) => {
                    const sp = map.spaces[prop.spaceIndex];
                    const selected = offerProps.includes(prop.spaceIndex);
                    return (
                      <button
                        key={prop.spaceIndex}
                        type="button"
                        onClick={() => toggleProp(offerProps, setOfferProps, prop.spaceIndex)}
                        className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition ${
                          selected
                            ? 'bg-[#39BFA5]/18 border-[#39BFA5] text-[#202B46]'
                            : 'bg-[#FFFFFF] border-[#E6DFCE] text-[#788095]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.property
                                ? COLOR_GROUP_HEX[sp.property.colorGroup]
                                : '#A994F5',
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

            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 space-y-3">
              <div className="text-xs font-extrabold text-[#202B46]">
                You Request ({targetPlayer?.name ?? 'Partner'})
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#788095]">
                  Cash (max ${targetPlayer?.cash ?? 0})
                </label>
                <input
                  type="number"
                  min={0}
                  max={targetPlayer?.cash ?? 0}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  className="input input-sm w-full rounded-xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-bold mt-1"
                />
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto mv-scrollbar">
                {targetProperties.length === 0 ? (
                  <div className="text-[11px] text-[#788095]">No properties owned</div>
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
                        className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition ${
                          selected
                            ? 'bg-[#A994F5]/25 border-[#A994F5] text-[#202B46]'
                            : 'bg-[#FFFFFF] border-[#E6DFCE] text-[#788095]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.property
                                ? COLOR_GROUP_HEX[sp.property.colorGroup]
                                : '#A994F5',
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
                className="btn btn-sm rounded-xl bg-[#F8F5EC] border border-[#DCD4C0] text-[#202B46]"
              >
                Cancel Counter
              </button>
            )}
            <button
              type="submit"
              disabled={!targetId}
              className="btn btn-sm flex-1 rounded-xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold"
            >
              {counterTradeId ? 'Send Counteroffer' : 'Send Trade Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
