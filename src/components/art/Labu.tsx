// Labu ("pumpkin" in Malay), Pasar's mascot. Drawn as inline SVG, so there is nothing to license.
// The mood follows the risk level: LOW happy, MEDIUM watchful, HIGH rain. "sorry" is for errors, "celebrate" for a saved listing.

export type LabuMood = "happy" | "watchful" | "rain" | "celebrate" | "sorry";

const INK = "#2b2118";
const BODY = "#e8a020";
const BODY_SIDE = "#d4860f";
const BODY_LIGHT = "#f3b84a";
const LEAF = "#27ae60";
const FOREST = "#1b6b3a";

const LABEL: Record<LabuMood, string> = {
  happy: "Labu the pumpkin, smiling",
  watchful: "Labu the pumpkin, watching the sky",
  rain: "Labu the pumpkin, sheltering from rain under a leaf",
  celebrate: "Labu the pumpkin, celebrating",
  sorry: "Labu the pumpkin, looking sorry",
};

function Face({ mood }: { mood: LabuMood }) {
  const lookX = mood === "watchful" ? 1.6 : 0;
  const lookY = mood === "watchful" || mood === "rain" ? -2 : mood === "sorry" ? 1.6 : 0;
  return (
    <g>
      {mood === "celebrate" ? (
        <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round">
          <path d="M43 75 q6 -8 12 0" />
          <path d="M65 75 q6 -8 12 0" />
        </g>
      ) : (
        [49, 71].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="74" rx="6.6" ry="7.6" fill="#fff" />
            <circle cx={x + lookX} cy={74.6 + lookY} r="4" fill={INK} />
            <circle cx={x - 1.4 + lookX} cy={72.6 + lookY} r="1.4" fill="#fff" />
          </g>
        ))
      )}
      {mood === "sorry" && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
          <path d="M42 64 l9 -3" />
          <path d="M78 64 l-9 -3" />
        </g>
      )}
      <ellipse cx="38.5" cy="84" rx="4.6" ry="3" fill="#e0603a" opacity="0.55" />
      <ellipse cx="81.5" cy="84" rx="4.6" ry="3" fill="#e0603a" opacity="0.55" />
      {mood === "happy" && <path d="M53.5 84.5 q6.5 7 13 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />}
      {mood === "celebrate" && <path d="M52 83 q8 13 16 0 z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />}
      {mood === "watchful" && <path d="M55 87 h10" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />}
      {mood === "rain" && <ellipse cx="60" cy="87.5" rx="3.2" ry="3.8" fill={INK} />}
      {mood === "sorry" && <path d="M54 89.5 q6 -6 12 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />}
    </g>
  );
}

/** The pumpkin itself, in a 120 x 120 space. Also used by the logo. */
export function LabuBody({ mood = "happy", stem = true }: { mood?: LabuMood; stem?: boolean }) {
  return (
    <g>
      <ellipse cx="46" cy="110" rx="9" ry="5" fill={BODY_SIDE} />
      <ellipse cx="74" cy="110" rx="9" ry="5" fill={BODY_SIDE} />
      {stem && (
        <g>
          <path d="M57 53 q-1 -11 -7 -15 l8 -3 q7 7 7 18 z" fill={FOREST} />
          <path d="M64 43 q9 -14 24 -9 q-6 14 -24 9 z" fill={LEAF} />
          <path d="M66 42.5 q9 -3 17 -6" fill="none" stroke={FOREST} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      <ellipse cx="31" cy="80" rx="18" ry="25" fill={BODY_SIDE} />
      <ellipse cx="89" cy="80" rx="18" ry="25" fill={BODY_SIDE} />
      <ellipse cx="44" cy="79" rx="20" ry="29" fill={BODY} />
      <ellipse cx="76" cy="79" rx="20" ry="29" fill={BODY} />
      <ellipse cx="60" cy="79" rx="18" ry="31" fill={BODY_LIGHT} />
      <Face mood={mood} />
    </g>
  );
}

export function Labu({ mood = "happy", size = 96, className }: { mood?: LabuMood; size?: number; className?: string }) {
  const up = mood === "celebrate";
  return (
    <svg role="img" aria-label={LABEL[mood]} viewBox="0 0 120 120" width={size} height={size} className={className}>
      {mood === "rain" && (
        <g>
          <g stroke="#5b9bd5" strokeWidth="3" strokeLinecap="round">
            <path d="M10 34 l-3 8 M22 8 l-3 8 M101 8 l-3 8 M113 36 l-3 8 M8 62 l-3 8 M115 64 l-3 8" />
          </g>
          <path d="M104 88 Q108 54 62 26" fill="none" stroke={FOREST} strokeWidth="4" strokeLinecap="round" />
          <path d="M13 43 Q22 10 62 9 Q100 10 108 43 Q96 36 85 43 Q73 35 61 43 Q48 35 36 43 Q25 36 13 43 z" fill={LEAF} />
          <path d="M61 11 V40 M61 14 Q42 20 36 40 M61 14 Q80 20 85 40" fill="none" stroke={FOREST} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {up && (
        <g>
          <path d="M16 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill={BODY} />
          <path d="M104 22 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" fill={LEAF} />
          <circle cx="33" cy="16" r="2.6" fill="#c0392b" />
          <circle cx="98" cy="46" r="2.4" fill="#c0392b" />
        </g>
      )}
      <ellipse cx="11" cy={up ? 62 : 86} rx="8" ry="5" fill={BODY_SIDE} transform={`rotate(${up ? 50 : -35} 11 ${up ? 62 : 86})`} />
      <ellipse cx="109" cy={up ? 62 : 86} rx="8" ry="5" fill={BODY_SIDE} transform={`rotate(${up ? -50 : 35} 109 ${up ? 62 : 86})`} />
      <LabuBody mood={mood} stem={mood !== "rain"} />
    </svg>
  );
}
