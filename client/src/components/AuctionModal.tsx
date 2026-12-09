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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B46]/50 p-4 backdrop-blur-[2px]">
      <div className="mv-panel w-full max-w-md rounded-3xl p-6 space-y-5 border-2 border-[#FFC857]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#202B46]">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFC857]/35">
              <Gavel className="w-4 h-4 text-[#202B46]" />
            </div>
            <span className="font-display text-sm font-bold uppercase tracking-wider">
              Live Property Auction
            </span>
          </div>
          <span className="rounded-full bg-[#FF806B]/18 border border-[#FF806B]/45 px-3 py-0.5 text-xs font-extrabold text-[#C9432F]">
            {secondsLeft}s
          </span>
        </div>

        <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-4 text-center space-y-1">
          <div className="text-xs font-bold text-[#788095]">Property on the Block</div>
          <div className="font-display text-2xl font-bold text-[#202B46]">
            {auction.propertyName}
          </div>
          <div className="text-xs font-semibold text-[#788095]">
            Starting Price: ${auction.startingPrice}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-2xl bg-[#E9F9F5] p-3 border border-[#39BFA5]/35">
            <div className="text-[11px] font-bold text-[#788095]">Highest Bid</div>
            <div className="text-xl font-extrabold text-[#1B7D6A]">
              {auction.highestBid > 0 ? `$${auction.highestBid}` : 'No Bids'}
            </div>
          </div>
          <div className="rounded-2xl bg-[#F8F5EC] p-3 border border-[#E6DFCE]">
            <div className="text-[11px] font-bold text-[#788095]">Leading Bidder</div>
            <div className="text-sm font-extrabold text-[#202B46] truncate mt-1">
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
                  className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
                >
                  Bid ${amt}
                </button>
              ))}
            </div>
            <button
              onClick={onPass}
              className="btn btn-sm w-full rounded-xl bg-[#F8F5EC] hover:bg-[#FF806B]/18 border border-[#E0D9C8] text-[#202B46] font-bold gap-1.5"
            >
              <SkipForward className="w-4 h-4" />
              Pass Auction
            </button>
          </div>
        ) : (
          <div className="text-center text-xs font-semibold text-[#788095]">
            {hasPassed ? 'You passed this auction.' : 'Spectating auction...'}
          </div>
        )}
      </div>
    </div>
  );
}
