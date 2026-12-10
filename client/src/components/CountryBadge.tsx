const COUNTRY_COLORS: Record<string, [string, string, string]> = {
  BR: ['#009C3B', '#FFDF00', '#002776'],
  IL: ['#FFFFFF', '#0038B8', '#FFFFFF'],
  IN: ['#FF9933', '#FFFFFF', '#138808'],
  IT: ['#009246', '#FFFFFF', '#CE2B37'],
  US: ['#B22234', '#FFFFFF', '#3C3B6E'],
  GB: ['#012169', '#FFFFFF', '#C8102E'],
  JP: ['#FFFFFF', '#BC002D', '#FFFFFF'],
  FR: ['#0055A4', '#FFFFFF', '#EF4135'],
  CN: ['#DE2910', '#FFDE00', '#DE2910'],
  PT: ['#006600', '#FF0000', '#FFCC00'],
  DE: ['#111111', '#DD0000', '#FFCE00'],
  NL: ['#AE1C28', '#FFFFFF', '#21468B'],
  AT: ['#ED2939', '#FFFFFF', '#ED2939'],
  SE: ['#006AA7', '#FECC00', '#006AA7'],
  CH: ['#D52B1E', '#FFFFFF', '#D52B1E'],
  ES: ['#AA151B', '#F1BF00', '#AA151B'],
  PH: ['#0038A8', '#CE1126', '#FCD116'],
  TH: ['#A51931', '#FFFFFF', '#2D2A4A'],
  KR: ['#FFFFFF', '#CD2E3A', '#0047A0'],
  TW: ['#FE0000', '#000095', '#FFFFFF'],
  CA: ['#FF0000', '#FFFFFF', '#FF0000'],
  AU: ['#00008B', '#FFFFFF', '#FF0000'],
  HK: ['#DE2910', '#FFFFFF', '#DE2910'],
  SG: ['#EF3340', '#FFFFFF', '#EF3340'],
};

export function CountryBadge({
  code,
  size = 'sm',
}: {
  code?: string;
  size?: 'xs' | 'sm' | 'md';
}) {
  if (!code) return null;
  const palette = COUNTRY_COLORS[code] ?? ['#714BE4', '#8E6FF7', '#39C982'];
  const dim =
    size === 'md'
      ? 'w-6 h-6'
      : size === 'xs'
      ? 'w-3.5 h-3.5 sm:w-5 sm:h-5'
      : 'w-4 h-4 sm:w-5 sm:h-5';

  return (
    <span
      title={code}
      className={`inline-flex ${dim} overflow-hidden rounded-full border-2 border-[#14101D] ring-1 ring-white/30 shrink-0 shadow`}
    >
      <span className="flex-1" style={{ backgroundColor: palette[0] }} />
      <span className="flex-1" style={{ backgroundColor: palette[1] }} />
      <span className="flex-1" style={{ backgroundColor: palette[2] }} />
    </span>
  );
}
