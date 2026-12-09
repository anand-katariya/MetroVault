import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe } from 'lucide-react';
import { BOARD_MAPS, BoardMapConfig, COLOR_GROUP_HEX } from '@metrovault/shared';
import { api } from '../services/api';
import { useRoomStore } from '../stores/roomStore';
import { Navbar } from '../components/Navbar';
import { sound } from '../services/sound';

interface BrowseMapsPageProps {
  onOpenAuth: () => void;
}

export function BrowseMapsPage({ onOpenAuth }: BrowseMapsPageProps) {
  const navigate = useNavigate();
  const { draftSettings, setDraftSettings } = useRoomStore();
  const [maps, setMaps] = useState<BoardMapConfig[]>(BOARD_MAPS);
  const [previewMap, setPreviewMap] = useState<BoardMapConfig>(BOARD_MAPS[0]);

  useEffect(() => {
    api
      .getMaps()
      .then((res) => {
        if (res.maps?.length) {
          setMaps(res.maps);
          setPreviewMap(res.maps[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectMap = (mapId: string) => {
    sound.click();
    setDraftSettings({ mapId });
    navigate(`/lobby?map=${encodeURIComponent(mapId)}`);
  };

  return (
    <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 space-y-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#39BFA5]">
            <Globe className="w-4 h-4" />
            Tabletop Circuits
          </div>
          <h1 className="font-display text-3xl font-bold text-[#202B46] mt-1">
            Browse Board Maps
          </h1>
          <p className="text-sm text-[#788095] mt-1">
            Inspect city portfolios, rent tiers, and pick the board for your next room.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {maps.map((m) => {
            const isSelected = draftSettings.mapId === m.id;
            const cities = m.spaces.filter((s) => s.type === 'PROPERTY');
            return (
              <div
                key={m.id}
                onClick={() => setPreviewMap(m)}
                className={`mv-panel rounded-3xl p-6 cursor-pointer transition-all flex flex-col justify-between ${
                  previewMap.id === m.id
                    ? 'ring-2 ring-[#39BFA5]'
                    : 'hover:border-[#39BFA5]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-0.5 text-xs font-bold text-white"
                      style={{ backgroundColor: m.themeColor }}
                    >
                      {m.difficulty}
                    </span>
                    <span className="text-xs font-bold text-[#788095]">
                      {m.spaceCount} Spaces
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-bold text-[#202B46]">{m.name}</h2>
                  <p className="mt-1.5 text-sm text-[#788095] leading-relaxed">
                    {m.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {cities.slice(0, 8).map((c) => (
                      <span
                        key={c.index}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F8F5EC] px-2 py-0.5 text-[11px] font-semibold text-[#202B46] border border-[#E6DFCE]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: c.property
                              ? COLOR_GROUP_HEX[c.property.colorGroup]
                              : '#A994F5',
                          }}
                        />
                        {c.name}
                      </span>
                    ))}
                    {cities.length > 8 && (
                      <span className="text-[11px] font-semibold text-[#788095] self-center">
                        +{cities.length - 8} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EAE4D5]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectMap(m.id);
                    }}
                    className={`btn btn-sm w-full rounded-xl border-none text-white font-bold gap-1.5 ${
                      isSelected
                        ? 'bg-[#39BFA5] hover:bg-[#2fa890]'
                        : 'bg-[#202B46] hover:bg-[#2f3e63]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Selected — Open Lobby
                      </>
                    ) : (
                      <>
                        Select Map
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Map Space Preview Grid */}
        <div className="mv-panel rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-xl font-bold text-[#202B46]">
                {previewMap.name} — All {previewMap.spaceCount} Spaces
              </h3>
              <p className="text-xs text-[#788095]">
                Cities, Airports, Utilities, Taxes, Treasure, Surprise & Special Events
              </p>
            </div>
            <button
              onClick={() => handleSelectMap(previewMap.id)}
              className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
            >
              Play This Map
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-2.5">
            {previewMap.spaces.map((s) => (
              <div
                key={s.index}
                className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-2.5 flex flex-col justify-between"
              >
                {s.property ? (
                  <div
                    className="h-1.5 w-full rounded-full mb-1.5"
                    style={{ backgroundColor: COLOR_GROUP_HEX[s.property.colorGroup] }}
                  />
                ) : (
                  <div className="text-sm mb-1">{s.icon || '✦'}</div>
                )}
                <div className="text-xs font-bold text-[#202B46] truncate">{s.name}</div>
                <div className="text-[11px] font-semibold text-[#788095]">
                  {s.property
                    ? `$${s.property.price}`
                    : s.taxAmount
                    ? `Tax $${s.taxAmount}`
                    : s.subtitle}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
