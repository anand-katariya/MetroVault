export function IndianRailwayIcon({ className = 'w-5 h-5 sm:w-6 sm:h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="6" y="5" width="20" height="19" rx="5" fill="#FF9933" />
      <rect x="9" y="8" width="14" height="7" rx="2" fill="#14101D" />
      <circle cx="11" cy="19.5" r="2" fill="#FFFFFF" />
      <circle cx="21" cy="19.5" r="2" fill="#FFFFFF" />
      <path d="M9 24L6 28M23 24L26 28M10 26.5H22" stroke="#D6DDF5" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IndiaBoardCenterpiece() {
  return (
    <div className="pointer-events-none flex flex-col items-center opacity-25 select-none">
      <svg viewBox="0 0 220 74" className="w-40 sm:w-52 h-auto" fill="none">
        {/* Decorative lotus/arch halo */}
        <circle cx="110" cy="40" r="32" stroke="#FF9933" strokeWidth="1.2" strokeDasharray="3 3" />
        {/* Taj Mahal inspired silhouette */}
        <path d="M36 66H184" stroke="#FFC857" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="44" y="34" width="5" height="32" rx="2" fill="#FFFFFF" />
        <rect x="171" y="34" width="5" height="32" rx="2" fill="#FFFFFF" />
        <rect x="62" y="42" width="4" height="24" rx="1.5" fill="#FFC857" />
        <rect x="154" y="42" width="4" height="24" rx="1.5" fill="#FFC857" />
        <path
          d="M74 66V38H146V66H74Z"
          fill="#FFFFFF"
          fillOpacity="0.85"
        />
        <path
          d="M90 38C90 25 99 16 110 10C121 16 130 25 130 38H90Z"
          fill="#FF9933"
        />
        <path d="M110 6V10" stroke="#FFC857" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M101 66V51C101 46 105 42 110 42C115 42 119 46 119 51V66H101Z"
          fill="#14101D"
        />
        <path
          d="M80 66V54C80 51 82.5 49 85 49C87.5 49 90 51 90 54V66H80Z"
          fill="#14101D"
        />
        <path
          d="M130 66V54C130 51 132.5 49 135 49C137.5 49 140 51 140 54V66H130Z"
          fill="#14101D"
        />
      </svg>
    </div>
  );
}

export function IndiaLandmarkArt({
  cityName,
  accentColor,
}: {
  cityName: string;
  accentColor: string;
}) {
  const key = cityName.toLowerCase();

  if (key.includes('agra')) {
    // Taj Mahal
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <circle cx="234" cy="24" r="14" fill="#FF9933" fillOpacity="0.25" />
        <path d="M18 74H262" stroke="#352B50" strokeWidth="2" strokeLinecap="round" />
        <rect x="64" y="34" width="6" height="40" rx="2" fill="#E9E4F5" />
        <rect x="210" y="34" width="6" height="40" rx="2" fill="#E9E4F5" />
        <rect x="96" y="42" width="88" height="32" rx="3" fill="#F8F5EC" />
        <path d="M116 42C116 26 127 16 140 10C153 16 164 26 164 42H116Z" fill={accentColor} />
        <path d="M128 74V54C128 48 133 44 140 44C147 44 152 48 152 54V74H128Z" fill="#211B31" />
        <rect x="105" y="52" width="12" height="22" rx="6" fill="#211B31" />
        <rect x="163" y="52" width="12" height="22" rx="6" fill="#211B31" />
      </svg>
    );
  }

  if (key.includes('mumbai')) {
    // Gateway of India
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M18 74H262" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="2" />
        <rect x="82" y="30" width="116" height="44" rx="4" fill="#E8B87D" />
        <rect x="94" y="18" width="14" height="12" rx="3" fill={accentColor} />
        <rect x="172" y="18" width="14" height="12" rx="3" fill={accentColor} />
        <path d="M118 28C118 17 128 11 140 11C152 11 162 17 162 28H118Z" fill="#FF9933" />
        <path d="M122 74V46C122 39 130 34 140 34C150 34 158 39 158 46V74H122Z" fill="#14101D" />
        <rect x="92" y="48" width="16" height="26" rx="8" fill="#14101D" />
        <rect x="172" y="48" width="16" height="26" rx="8" fill="#14101D" />
      </svg>
    );
  }

  if (key.includes('delhi')) {
    // India Gate
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <circle cx="140" cy="24" r="20" fill="#FF9933" fillOpacity="0.2" />
        <path d="M22 74H258" stroke="#352B50" strokeWidth="2" />
        <rect x="96" y="16" width="88" height="58" rx="3" fill="#E6BE8A" />
        <rect x="90" y="12" width="100" height="8" rx="2" fill={accentColor} />
        <path d="M122 74V42C122 33 130 28 140 28C150 28 158 33 158 42V74H122Z" fill="#14101D" />
        <circle cx="140" cy="64" r="4" fill="#FF9933" />
      </svg>
    );
  }

  if (key.includes('jaipur') || key.includes('udaipur')) {
    // Hawa Mahal
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M22 74H258" stroke="#352B50" strokeWidth="2" />
        <rect x="86" y="48" width="108" height="26" rx="3" fill="#EC4899" fillOpacity="0.8" />
        <rect x="98" y="30" width="84" height="18" rx="3" fill="#F472B6" />
        <rect x="114" y="15" width="52" height="15" rx="3" fill="#F9A8D4" />
        {[100, 120, 140, 160, 178].map((x) => (
          <circle key={x} cx={x} cy="58" r="3" fill="#14101D" />
        ))}
        {[112, 130, 148, 166].map((x) => (
          <circle key={x} cx={x} cy="39" r="2.5" fill="#14101D" />
        ))}
      </svg>
    );
  }

  if (key.includes('hyderabad')) {
    // Charminar
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M22 74H258" stroke="#352B50" strokeWidth="2" />
        <rect x="88" y="14" width="12" height="60" rx="3" fill="#E9D8A6" />
        <rect x="180" y="14" width="12" height="60" rx="3" fill="#E9D8A6" />
        <rect x="100" y="34" width="80" height="40" fill={accentColor} fillOpacity="0.8" />
        <path d="M124 74V50C124 42 131 38 140 38C149 38 156 42 156 50V74H124Z" fill="#14101D" />
        <circle cx="94" cy="12" r="5" fill="#FFC857" />
        <circle cx="186" cy="12" r="5" fill="#FFC857" />
      </svg>
    );
  }

  if (key.includes('kolkata')) {
    // Howrah Bridge + Victoria Memorial
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M20 66H260" stroke="#38BDF8" strokeWidth="2.5" strokeOpacity="0.5" />
        <path d="M52 66L76 20L100 66M180 66L204 20L228 66" stroke={accentColor} strokeWidth="3.5" />
        <path d="M76 20Q140 52 204 20" stroke="#FFC857" strokeWidth="2.5" />
        <path d="M76 20L140 42L204 20" stroke="#9D94B3" strokeWidth="1.5" />
      </svg>
    );
  }

  if (key.includes('mysuru')) {
    // Mysore Palace
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M22 74H258" stroke="#352B50" strokeWidth="2" />
        <rect x="64" y="40" width="152" height="34" rx="4" fill="#FDE68A" fillOpacity="0.9" />
        <path d="M120 40C120 26 129 18 140 12C151 18 160 26 160 40H120Z" fill="#DE7448" />
        <rect x="82" y="28" width="14" height="12" rx="4" fill="#FFC857" />
        <rect x="184" y="28" width="14" height="12" rx="4" fill="#FFC857" />
        {[84, 112, 140, 168, 196].map((x) => (
          <rect key={x} x={x - 6} y="54" width="12" height="20" rx="6" fill="#211B31" />
        ))}
      </svg>
    );
  }

  if (key.includes('madurai')) {
    // Meenakshi Temple Gopuram
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <path d="M22 74H258" stroke="#352B50" strokeWidth="2" />
        <path d="M96 74L114 18H166L184 74H96Z" fill={accentColor} />
        <rect x="106" y="54" width="68" height="6" fill="#FFC857" />
        <rect x="112" y="38" width="56" height="6" fill="#4ADE80" />
        <rect x="118" y="24" width="44" height="6" fill="#EC4899" />
        <rect x="130" y="58" width="20" height="16" rx="3" fill="#14101D" />
      </svg>
    );
  }

  if (key.includes('ahmedabad')) {
    // Statue of Unity silhouette
    return (
      <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
        <circle cx="195" cy="26" r="14" fill="#FF9933" fillOpacity="0.28" />
        <path d="M22 74H258" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="2" />
        <rect x="122" y="60" width="36" height="14" rx="2" fill="#352B50" />
        <path d="M130 60L133 24H147L150 60H130Z" fill={accentColor} />
        <circle cx="140" cy="17" r="5.5" fill="#E9D8A6" />
      </svg>
    );
  }

  // Default India metro skyline with tricolor sun motif
  return (
    <svg viewBox="0 0 280 86" className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]" fill="none">
      <circle cx="230" cy="24" r="14" fill="#FF9933" fillOpacity="0.28" />
      <path d="M18 74H262" stroke="#138808" strokeOpacity="0.6" strokeWidth="2" />
      <rect x="40" y="40" width="24" height="34" rx="4" fill="#2A223F" />
      <rect x="72" y="24" width="32" height="50" rx="4" fill={accentColor} fillOpacity="0.85" />
      <rect x="112" y="16" width="38" height="58" rx="5" fill="#352B50" />
      <rect x="120" y="24" width="8" height="8" rx="1.5" fill="#FFC857" />
      <rect x="134" y="24" width="8" height="8" rx="1.5" fill="#4ADE80" />
      <rect x="158" y="30" width="28" height="44" rx="4" fill="#FF9933" fillOpacity="0.75" />
      <rect x="194" y="22" width="30" height="52" rx="4" fill="#2A223F" />
    </svg>
  );
}
