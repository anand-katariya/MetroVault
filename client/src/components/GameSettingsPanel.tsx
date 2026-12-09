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
      className={`flex items-center justify-between gap-3 rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-3.5 py-2.5 transition-colors ${
        disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:border-[#39BFA5]'
      }`}
    >
      <div>
        <div className="text-sm font-bold text-[#202B46]">{label}</div>
        <div className="text-xs text-[#788095]">{description}</div>
      </div>
      <input
        type="checkbox"
        className="toggle toggle-secondary toggle-sm"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
      />
    </label>
  );
}

export function GameSettingsPanel({ settings, isHost, onChange }: GameSettingsPanelProps) {
  return (
    <div className="mv-panel rounded-3xl p-5 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#A994F5]/20 text-[#202B46]">
            <Settings2 className="w-4 h-4" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#202B46]">Room Settings</h2>
        </div>
        {!isHost && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F5EC] border border-[#E6DFCE] px-2.5 py-1 text-xs font-semibold text-[#788095]">
            <Lock className="w-3 h-3" />
            Host Only
          </span>
        )}
      </div>

      {/* GAME SETTINGS */}
      <div className="space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#202B46]">
          Game Settings
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-3.5 py-2.5">
          <div>
            <div className="text-sm font-bold text-[#202B46]">Maximum players</div>
            <div className="text-xs text-[#788095]">2 to 8 seats in this room</div>
          </div>
          <select
            disabled={!isHost}
            value={settings.maxPlayers}
            onChange={(e) => onChange({ maxPlayers: Number(e.target.value) })}
            className="select select-sm rounded-xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-semibold"
          >
            {MAX_PLAYERS_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} Players
              </option>
            ))}
          </select>
        </div>

        <ToggleRow
          label="Private room"
          description="Only accessible via invite link or room code"
          checked={settings.isPrivate}
          disabled={!isHost}
          onToggle={(v) => onChange({ isPrivate: v })}
        />

        <ToggleRow
          label="Allow bots to join"
          description="Fill open seats with automated AI players"
          checked={settings.allowBots}
          disabled={!isHost}
          onToggle={(v) => onChange({ allowBots: v })}
        />

        <ToggleRow
          label="Only logged-in users"
          description="Block guest accounts from joining this room"
          checked={settings.onlyLoggedIn}
          disabled={!isHost}
          onToggle={(v) => onChange({ onlyLoggedIn: v })}
        />

        <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-3.5 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#202B46]">Board map</div>
              <div className="text-xs text-[#788095]">Select the city & property circuit</div>
            </div>
            <Link
              to="/maps"
              className="btn btn-xs rounded-lg bg-[#FFFFFF] hover:bg-[#EDE8DA] border border-[#DCD4C0] text-[#202B46] gap-1"
            >
              <Globe className="w-3 h-3 text-[#39BFA5]" />
              Browse Maps
            </Link>
          </div>
          <select
            disabled={!isHost}
            value={settings.mapId}
            onChange={(e) => onChange({ mapId: e.target.value })}
            className="select select-sm w-full rounded-xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-semibold"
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
      <div className="space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#39BFA5]">
          Gameplay Rules
        </div>

        <ToggleRow
          label="x2 rent on full-set properties"
          description="Double base rent when owning an entire color group"
          checked={settings.doubleRentFullSet}
          disabled={!isHost}
          onToggle={(v) => onChange({ doubleRentFullSet: v })}
        />

        <ToggleRow
          label="Vacation cash"
          description="Taxes & fines accumulate on Vacation for the next visitor"
          checked={settings.vacationCash}
          disabled={!isHost}
          onToggle={(v) => onChange({ vacationCash: v })}
        />

        <ToggleRow
          label="Auction"
          description="Declined unowned properties go to live player bidding"
          checked={settings.auctionEnabled}
          disabled={!isHost}
          onToggle={(v) => onChange({ auctionEnabled: v })}
        />

        <ToggleRow
          label="Don't collect rent while in prison"
          description="Imprisoned owners collect $0 rent until released"
          checked={settings.noRentInPrison}
          disabled={!isHost}
          onToggle={(v) => onChange({ noRentInPrison: v })}
        />

        <ToggleRow
          label="Mortgage"
          description="Mortgage properties for 50% value; mortgaged tiles earn no rent"
          checked={settings.mortgageEnabled}
          disabled={!isHost}
          onToggle={(v) => onChange({ mortgageEnabled: v })}
        />

        <ToggleRow
          label="Even build"
          description="Distribute houses & hotels evenly across a color group"
          checked={settings.evenBuild}
          disabled={!isHost}
          onToggle={(v) => onChange({ evenBuild: v })}
        />

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-3.5 py-2.5">
          <div>
            <div className="text-sm font-bold text-[#202B46]">Starting cash</div>
            <div className="text-xs text-[#788095]">Initial balance for each player</div>
          </div>
          <select
            disabled={!isHost}
            value={settings.startingCash}
            onChange={(e) => onChange({ startingCash: Number(e.target.value) })}
            className="select select-sm rounded-xl bg-[#FFFFFF] border-[#DCD4C0] text-[#202B46] font-semibold"
          >
            {STARTING_CASH_OPTIONS.map((amt) => (
              <option key={amt} value={amt}>
                ${amt}
              </option>
            ))}
          </select>
        </div>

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
