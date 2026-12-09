import { Link } from 'react-router-dom';
import { Globe, Lock, Settings2 } from 'lucide-react';
import {
  BOARD_MAPS,
  GameSettings,
  MAX_PLAYERS_OPTIONS,
  STARTING_CASH_OPTIONS,
} from '@metrovault/shared';

interface GameSettingsPanelProps {
  settings: GameSettings;
  isHost: boolean;
  onChange: (patch: Partial<GameSettings>) => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onToggle: (val: boolean) => void;
}

function ToggleRow({ label, description, checked, disabled, onToggle }: ToggleRowProps) {
  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-xl bg-[#130F1D]/70 border border-[#8B70E8]/15 px-3.5 py-2.5 ${
        disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:border-[#8B70E8]/40'
      }`}
    >
      <div>
        <div className="text-sm font-medium text-white">{label}</div>
        <div className="text-xs text-[#AAA0BB]">{description}</div>
      </div>
      <input
        type="checkbox"
        className="toggle toggle-primary toggle-sm"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
      />
    </label>
  );
}

export function GameSettingsPanel({ settings, isHost, onChange }: GameSettingsPanelProps) {
  return (
    <div className="mv-panel rounded-2xl p-5 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-[#8B70E8]" />
          <h2 className="font-display text-lg font-bold text-white">Room Settings</h2>
        </div>
        {!isHost && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#302448] px-2.5 py-1 text-xs text-[#AAA0BB]">
            <Lock className="w-3 h-3" />
            Host Only
          </span>
        )}
      </div>

      {/* GAME SETTINGS */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#8B70E8]">
          Game Settings
        </div>

        {/* 1. Maximum players */}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#130F1D]/70 border border-[#8B70E8]/15 px-3.5 py-2.5">
          <div>
            <div className="text-sm font-medium text-white">Maximum players</div>
            <div className="text-xs text-[#AAA0BB]">2 to 8 seats in this room</div>
          </div>
          <select
            disabled={!isHost}
            value={settings.maxPlayers}
            onChange={(e) => onChange({ maxPlayers: Number(e.target.value) })}
            className="select select-sm bg-[#211A32] border-[#8B70E8]/30 text-white"
          >
            {MAX_PLAYERS_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} Players
              </option>
            ))}
          </select>
        </div>

        {/* 2. Private room */}
        <ToggleRow
          label="Private room"
          description="Only accessible via invite link or room code"
          checked={settings.isPrivate}
          disabled={!isHost}
          onToggle={(v) => onChange({ isPrivate: v })}
        />

        {/* 3. Allow bots to join */}
        <ToggleRow
          label="Allow bots to join"
          description="Fill open seats with automated AI players"
          checked={settings.allowBots}
          disabled={!isHost}
          onToggle={(v) => onChange({ allowBots: v })}
        />

        {/* 4. Only logged-in users */}
        <ToggleRow
          label="Only logged-in users"
          description="Block guest accounts from joining this room"
          checked={settings.onlyLoggedIn}
          disabled={!isHost}
          onToggle={(v) => onChange({ onlyLoggedIn: v })}
        />

        {/* 5. Board map */}
        <div className="rounded-xl bg-[#130F1D]/70 border border-[#8B70E8]/15 px-3.5 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-white">Board map</div>
              <div className="text-xs text-[#AAA0BB]">Select the city & property circuit</div>
            </div>
            <Link
              to="/maps"
              className="btn btn-xs bg-[#302448] hover:bg-[#6542C7] border-[#8B70E8]/30 text-white gap-1"
            >
              <Globe className="w-3 h-3" />
              Browse Maps
            </Link>
          </div>
          <select
            disabled={!isHost}
            value={settings.mapId}
            onChange={(e) => onChange({ mapId: e.target.value })}
            className="select select-sm w-full bg-[#211A32] border-[#8B70E8]/30 text-white"
          >
            {BOARD_MAPS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.difficulty})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* GAMEPLAY RULES */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#39C982]">
          Gameplay Rules
        </div>

        {/* 6. x2 rent on full-set properties */}
        <ToggleRow
          label="x2 rent on full-set properties"
          description="Double base rent when owning an entire color group"
          checked={settings.doubleRentFullSet}
          disabled={!isHost}
          onToggle={(v) => onChange({ doubleRentFullSet: v })}
        />

        {/* 7. Vacation cash */}
        <ToggleRow
          label="Vacation cash"
          description="Taxes & fines accumulate on Vacation for the next visitor"
          checked={settings.vacationCash}
          disabled={!isHost}
          onToggle={(v) => onChange({ vacationCash: v })}
        />

        {/* 8. Auction */}
        <ToggleRow
          label="Auction"
          description="Declined unowned properties go to live player bidding"
          checked={settings.auctionEnabled}
          disabled={!isHost}
          onToggle={(v) => onChange({ auctionEnabled: v })}
        />

        {/* 9. Don't collect rent while in prison */}
        <ToggleRow
          label="Don't collect rent while in prison"
          description="Imprisoned owners collect $0 rent until released"
          checked={settings.noRentInPrison}
          disabled={!isHost}
          onToggle={(v) => onChange({ noRentInPrison: v })}
        />

        {/* 10. Mortgage */}
        <ToggleRow
          label="Mortgage"
          description="Mortgage properties for 50% value; mortgaged tiles earn no rent"
          checked={settings.mortgageEnabled}
          disabled={!isHost}
          onToggle={(v) => onChange({ mortgageEnabled: v })}
        />

        {/* 11. Even build */}
        <ToggleRow
          label="Even build"
          description="Distribute houses & hotels evenly across a color group"
          checked={settings.evenBuild}
          disabled={!isHost}
          onToggle={(v) => onChange({ evenBuild: v })}
        />

        {/* 12. Starting cash */}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#130F1D]/70 border border-[#8B70E8]/15 px-3.5 py-2.5">
          <div>
            <div className="text-sm font-medium text-white">Starting cash</div>
            <div className="text-xs text-[#AAA0BB]">Initial balance for each player</div>
          </div>
          <select
            disabled={!isHost}
            value={settings.startingCash}
            onChange={(e) => onChange({ startingCash: Number(e.target.value) })}
            className="select select-sm bg-[#211A32] border-[#8B70E8]/30 text-white"
          >
            {STARTING_CASH_OPTIONS.map((amt) => (
              <option key={amt} value={amt}>
                ${amt}
              </option>
            ))}
          </select>
        </div>

        {/* 13. Randomize player order */}
        <ToggleRow
          label="Randomize player order"
          description="Shuffle turn order when the match begins"
          checked={settings.randomizeOrder}
          disabled={!isHost}
          onToggle={(v) => onChange({ randomizeOrder: v })}
        />
      </div>
    </div>
  );
}
