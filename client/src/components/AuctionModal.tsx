import { useEffect, useState } from 'react';
import { Gavel, SkipForward } from 'lucide-react';
import type { AuctionState, GameState } from '@metrovault/shared';

interface AuctionModalProps {
  auction: AuctionState | null;
  gameState: GameState;
  myPlayerId: string | null;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export function AuctionModal({
  auction,
  gameState,
  myPlayerId,
  onBid,
  onPass,
}: AuctionModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!auction) return;
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000)));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [auction?.endsAt, auction?.id]);

  if (!auction || auction.status !== 'ACTIVE') return null;

  const myPlayer = myPlayerId ? gameState.players[myPlayerId] : null;
  const hasPassed = myPlayerId ? auction.passedPlayerIds.includes(myPlayerId) : true;
  const isEligible =
    Boolean(myPlayer && !myPlayer.isBankrupt) &&
    Boolean(myPlayerId && auction.eligiblePlayerIds.includes(myPlayerId));
  const minBid = auction.highestBid > 0 ? auction.highestBid + 10 : auction.startingPrice;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="mv-panel w-full max-w-md rounded-2xl p-6 space-y-5 border-[#8B70E8]/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#8B70E8]">
            <Gavel className="w-5 h-5" />
            <span className="font-display text-sm font-bold uppercase tracking-wider">
              Live Property Auction
            </span>
          </div>
          <span className="rounded-full bg-[#ED5B70]/20 border border-[#ED5B70]/40 px-3 py-0.5 text-xs font-extrabold text-[#ED5B70]">
            {secondsLeft}s
          </span>
        </div>

        <div className="rounded-2xl bg-[#130F1D] border border-white/10 p-4 text-center space-y-1">
          <div className="text-xs text-[#AAA0BB]">Property on the Block</div>
          <div className="font-display text-2xl font-bold text-white">
            {auction.propertyName}
          </div>
          <div className="text-xs text-[#AAA0BB]">
            Starting Price: ${auction.startingPrice}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-[#211A32] p-3 border border-[#8B70E8]/20">
            <div className="text-[11px] text-[#AAA0BB]">Highest Bid</div>
            <div className="text-xl font-extrabold text-[#39C982]">
              {auction.highestBid > 0 ? `$${auction.highestBid}` : 'No Bids'}
            </div>
          </div>
          <div className="rounded-xl bg-[#211A32] p-3 border border-[#8B70E8]/20">
            <div className="text-[11px] text-[#AAA0BB]">Leading Bidder</div>
            <div className="text-sm font-bold text-white truncate mt-1">
              {auction.highestBidderName ?? '—'}
            </div>
          </div>
        </div>

        {isEligible && !hasPassed && myPlayer ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              {[minBid, minBid + 20, minBid + 50].map((amt) => (
                <button
                  key={amt}
                  disabled={myPlayer.cash < amt || auction.highestBidderId === myPlayerId}
                  onClick={() => onBid(amt)}
                  className="btn btn-sm bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white font-bold"
                >
                  Bid ${amt}
                </button>
              ))}
            </div>
            <button
              onClick={onPass}
              className="btn btn-sm w-full bg-[#302448] hover:bg-[#ED5B70]/80 border border-white/10 text-white gap-1.5"
            >
              <SkipForward className="w-4 h-4" />
              Pass Auction
            </button>
          </div>
        ) : (
          <div className="text-center text-xs text-[#AAA0BB]">
            {hasPassed ? 'You passed this auction.' : 'Spectating auction...'}
          </div>
        )}
      </div>
    </div>
  );
}
