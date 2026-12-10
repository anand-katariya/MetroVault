import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, Globe, X } from 'lucide-react';
import { BOARD_MAPS, BoardMapConfig, getMapColorGroupHex } from '@metrovault/shared';
import { api } from '../services/api';
import { useRoomStore } from '../stores/roomStore';
import { Navbar } from '../components/Navbar';
import { BoardSpaceTile } from '../components/BoardSpaceTile';
import { IndiaBoardCenterpiece, IndiaLandmarkArt } from '../components/IndiaArtwork';
import { sound } from '../services/sound';

interface BrowseMapsPageProps {
  onOpenAuth: () => void;
}

function getPreviewPlacement(index: number): {
  gridStyle: React.CSSProperties;
  edge: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (index === 0) return { gridStyle: { gridColumn: 1, gridRow: 1 }, edge: 'corner' };
  if (index > 0 && index < 10) {
    return { gridStyle: { gridColumn: 1 + index, gridRow: 1 }, edge: 'top' };
  }
  if (index === 10) return { gridStyle: { gridColumn: 11, gridRow: 1 }, edge: 'corner' };
  if (index > 10 && index < 20) {
    return { gridStyle: { gridColumn: 11, gridRow: 1 + (index - 10) }, edge: 'right' };
  }
  if (index === 20) return { gridStyle: { gridColumn: 11, gridRow: 11 }, edge: 'corner' };
  if (index > 20 && index < 30) {
    return { gridStyle: { gridColumn: 11 - (index - 20), gridRow: 11 }, edge: 'bottom' };
  }
  if (index === 30) return { gridStyle: { gridColumn: 1, gridRow: 11 }, edge: 'corner' };
  return { gridStyle: { gridColumn: 1, gridRow: 11 - (index - 30) }, edge: 'left' };
}

export function BrowseMapsPage({ onOpenAuth }: BrowseMapsPageProps) {
  const navigate = useNavigate();
  const { draftSettings, setDraftSettings } = useRoomStore();
  const [maps, setMaps] = useState<BoardMapConfig[]>(BOARD_MAPS);
  const [previewMap, setPreviewMap] = useState<BoardMapConfig>(BOARD_MAPS[0]);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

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
    <div className="min-h-screen bg-[#14101D] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 space-y-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
            <Globe className="w-4 h-4" />
            Board Circuits
          </div>
          <h1 className="font-display text-3xl font-bold text-white mt-1">
            Browse Board Maps
          </h1>
          <p className="text-sm text-[#9D94B3] mt-1">
            Preview the full square board layout or select a circuit for your next room.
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
                className={`mv-panel rounded-2xl p-5 cursor-pointer transition-all flex flex-col justify-between ${
                  previewMap.id === m.id
                    ? 'ring-2 ring-[#714BE4]'
                    : 'hover:border-[#714BE4]/60'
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
                    <span className="text-xs text-[#9D94B3]">
                      {m.spaceCount} Spaces • 2–8 Players
                    </span>
                  </div>

                  {m.id === 'india' && (
                    <div className="mt-3">
                      <IndiaLandmarkArt cityName="Agra" accentColor="#FF9933" />
                    </div>
                  )}

                  <h2 className="mt-3 font-display text-xl font-bold text-white">{m.name}</h2>
                  <p className="mt-1.5 text-sm text-[#9D94B3] leading-relaxed">
                    {m.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {cities.slice(0, 8).map((c) => (
                      <span
                        key={c.index}
                        className="inline-flex items-center gap-1 rounded-md bg-[#14101D] px-2 py-0.5 text-[11px] text-white border border-[#352B50]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: c.property
                              ? getMapColorGroupHex(m.id, c.property.colorGroup)
                              : '#8E6FF7',
                          }}
                        />
                        {c.name}
                      </span>
                    ))}
                    {cities.length > 8 && (
                      <span className="text-[11px] text-[#9D94B3] self-center">
                        +{cities.length - 8} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#33294D] flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewMap(m);
                      setFullPreviewOpen(true);
                    }}
                    className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#3A2F58] border-[#352B50] text-white gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectMap(m.id);
                    }}
                    className={`btn btn-sm flex-1 rounded-xl border-none text-white gap-1.5 ${
                      isSelected
                        ? 'bg-[#39C982] text-[#091B12] hover:bg-[#2eb372]'
                        : 'bg-[#714BE4] hover:bg-[#8561F2]'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Selected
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

        {/* Inline Live Square Board Preview (Screenshot 1 Style!) */}
        <div className="mv-panel rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {previewMap.name} — Interactive Board Preview
              </h3>
              <p className="text-xs text-[#9D94B3]">
                Clockwise square board with flags, prices, airports, utilities & special spaces
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFullPreviewOpen(true)}
                className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#3A2F58] border-[#352B50] text-white gap-1.5"
              >
                <Eye className="w-4 h-4" />
                Expand Preview
              </button>
              <button
                onClick={() => handleSelectMap(previewMap.id)}
                className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold"
              >
                Use This Map
              </button>
            </div>
          </div>

          <div className="w-full max-w-[740px] mx-auto aspect-square rounded-2xl border border-[#352B50] bg-[#181326] p-1.5 sm:p-2">
            <div
              className="grid h-full w-full gap-0.5 sm:gap-1"
              style={{
                gridTemplateColumns: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
                gridTemplateRows: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
              }}
            >
              {previewMap.spaces.map((space) => {
                const { gridStyle, edge } = getPreviewPlacement(space.index);
                return (
                  <BoardSpaceTile
                    key={space.index}
                    mapId={previewMap.id}
                    space={space}
                    playersHere={[]}
                    movingPlayerId={null}
                    edge={edge}
                    gridStyle={gridStyle}
                    onSelect={() => {}}
                  />
                );
              })}

              {/* Screenshot 1 Center Preview */}
              <div
                style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
                className="mv-board-felt flex flex-col items-center justify-center rounded-xl border border-[#2C2443] p-6 text-center gap-4"
              >
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9D94B3]">
                  BOARD PREVIEW
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  {previewMap.name}
                </div>
                {previewMap.id === 'india' ? (
                  <IndiaBoardCenterpiece />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-[#714BE4]/60 bg-[#211B31] shadow-glow">
                    <Globe className="w-10 h-10 text-[#8E6FF7]" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectMap(previewMap.id)}
                  className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold px-5"
                >
                  Play {previewMap.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Fullscreen Board Preview Modal (matches Screenshot 1) */}
      {fullPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-sm">
          <div className="w-full max-w-[760px] aspect-square rounded-2xl border border-[#352B50] bg-[#181326] p-1.5 sm:p-2 relative">
            <div
              className="grid h-full w-full gap-0.5 sm:gap-1"
              style={{
                gridTemplateColumns: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
                gridTemplateRows: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
              }}
            >
              {previewMap.spaces.map((space) => {
                const { gridStyle, edge } = getPreviewPlacement(space.index);
                return (
                  <BoardSpaceTile
                    key={space.index}
                    mapId={previewMap.id}
                    space={space}
                    playersHere={[]}
                    movingPlayerId={null}
                    edge={edge}
                    gridStyle={gridStyle}
                    onSelect={() => {}}
                  />
                );
              })}

              <div
                style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
                className="mv-board-felt flex flex-col items-center justify-center rounded-xl border border-[#2C2443] p-6 text-center gap-4"
              >
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9D94B3]">
                  BOARD PREVIEW
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  {previewMap.name}
                </div>
                {previewMap.id === 'india' ? (
                  <IndiaBoardCenterpiece />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-[#714BE4]/60 bg-[#211B31] shadow-glow">
                    <Globe className="w-10 h-10 text-[#8E6FF7]" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(false)}
                  className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#3A2F58] border border-[#352B50] text-white gap-1.5"
                >
                  <X className="w-4 h-4" />
                  Close preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
