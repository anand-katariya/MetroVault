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
      <div className="mv-panel w-full max-w-md rounded-2xl p-6 space-y-5 border-[#8E6FF7]/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#8E6FF7]">
            <Gavel className="w-5 h-5" />
            <span className="font-display text-sm font-bold uppercase tracking-wider">
              Live Property Auction
            </span>
          </div>
          <span className="rounded-full bg-[#DE7448]/20 border border-[#DE7448]/40 px-3 py-0.5 text-xs font-extrabold text-[#FF9B7D]">
            {secondsLeft}s
          </span>
        </div>

        <div className="rounded-2xl bg-[#14101D] border border-[#352B50] p-4 text-center space-y-1">
          <div className="text-xs text-[#9D94B3]">Property on the Block</div>
          <div className="font-display text-2xl font-bold text-white">
            {auction.propertyName}
          </div>
          <div className="text-xs text-[#9D94B3]">
            Starting Price: ${auction.startingPrice}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-[#181326] p-3 border border-[#352B50]">
            <div className="text-[11px] text-[#9D94B3]">Highest Bid</div>
            <div className="text-xl font-extrabold text-[#39C982]">
              {auction.highestBid > 0 ? `$${auction.highestBid}` : 'No Bids'}
            </div>
          </div>
          <div className="rounded-xl bg-[#181326] p-3 border border-[#352B50]">
            <div className="text-[11px] text-[#9D94B3]">Leading Bidder</div>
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
                  className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold"
                >
                  Bid ${amt}
                </button>
              ))}
            </div>
            <button
              onClick={onPass}
              className="btn btn-sm w-full rounded-xl bg-[#2A223F] hover:bg-[#DE7448]/80 border border-[#352B50] text-white gap-1.5"
            >
              <SkipForward className="w-4 h-4" />
              Pass Auction
            </button>
          </div>
        ) : (
          <div className="text-center text-xs text-[#9D94B3]">
            {hasPassed ? 'You passed this auction.' : 'Spectating auction...'}
          </div>
        )}
      </div>
    </div>
  );
}
