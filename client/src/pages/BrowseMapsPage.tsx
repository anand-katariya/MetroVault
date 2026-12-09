import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe } from 'lucide-react';
import { BOARD_MAPS, BoardMapConfig, COLOR_GROUP_HEX } from '@metrovault/shared';
import { api } from '../services/api';
import { useRoomStore } from '../stores/roomStore';
import { Navbar } from '../components/Navbar';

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
    setDraftSettings({ mapId });
    navigate(`/lobby?map=${encodeURIComponent(mapId)}`);
  };

  return (
    <div className="min-h-screen bg-[#130F1D] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8B70E8]">
              <Globe className="w-4 h-4" />
              Board Circuits
            </div>
            <h1 className="font-display text-3xl font-bold text-white mt-1">
              Browse Board Maps
            </h1>
            <p className="text-sm text-[#AAA0BB] mt-1">
              Inspect city portfolios, rent scales, and select a map for your next room.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {maps.map((m) => {
            const isSelected = draftSettings.mapId === m.id;
            const cities = m.spaces.filter((s) => s.type === 'PROPERTY');
            return (
              <div
                key={m.id}
                onClick={() => setPreviewMap(m)}
                className={`mv-panel rounded-2xl p-5 cursor-pointer transition-all flex flex-col justify-between ${
                  previewMap.id === m.id
                    ? 'ring-2 ring-[#8B70E8]'
                    : 'hover:border-[#8B70E8]/45'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                      style={{ backgroundColor: m.themeColor }}
                    >
                      {m.difficulty}
                    </span>
                    <span className="text-xs text-[#AAA0BB]">{m.spaceCount} Spaces</span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-bold text-white">{m.name}</h2>
                  <p className="mt-1.5 text-sm text-[#AAA0BB] leading-relaxed">
                    {m.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {cities.slice(0, 8).map((c) => (
                      <span
                        key={c.index}
                        className="inline-flex items-center gap-1 rounded-md bg-[#130F1D] px-2 py-0.5 text-[11px] text-white border border-white/10"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: c.property
                              ? COLOR_GROUP_HEX[c.property.colorGroup]
                              : '#8B70E8',
                          }}
                        />
                        {c.name}
                      </span>
                    ))}
                    {cities.length > 8 && (
                      <span className="text-[11px] text-[#AAA0BB] self-center">
                        +{cities.length - 8} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectMap(m.id);
                    }}
                    className={`btn btn-sm w-full border-none text-white gap-1.5 ${
                      isSelected
                        ? 'bg-[#39C982] text-[#091B12] hover:bg-[#2eb372]'
                        : 'bg-[#6542C7] hover:bg-[#8B70E8]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Selected — Create Room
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
        <div className="mv-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {previewMap.name} — All {previewMap.spaceCount} Spaces
              </h3>
              <p className="text-xs text-[#AAA0BB]">
                Cities, Airports, Utilities, Taxes, Treasure, Surprise & Special Events
              </p>
            </div>
            <button
              onClick={() => handleSelectMap(previewMap.id)}
              className="btn btn-sm bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white"
            >
              Use This Map
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-2">
            {previewMap.spaces.map((s) => (
              <div
                key={s.index}
                className="rounded-xl bg-[#130F1D] border border-[#8B70E8]/20 p-2.5 flex flex-col justify-between"
              >
                {s.property ? (
                  <div
                    className="h-1.5 w-full rounded-full mb-1.5"
                    style={{ backgroundColor: COLOR_GROUP_HEX[s.property.colorGroup] }}
                  />
                ) : (
                  <div className="text-sm mb-1">{s.icon || '✦'}</div>
                )}
                <div className="text-xs font-semibold text-white truncate">{s.name}</div>
                <div className="text-[10px] text-[#AAA0BB]">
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
