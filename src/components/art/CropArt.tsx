import type { ReactNode } from "react";
import type { CropId } from "@/lib/types";

// Flat produce illustrations in a 160 x 120 space, one per crop, in the same style as Labu.

const G = "#27ae60";
const GD = "#1b6b3a";
const GL = "#7ccf8f";

const leaf = (x: number, y: number, r: number, s = 1, fill = G) => (
  <path d="M0 0 Q12 -16 34 -8 Q22 10 0 0 Z" fill={fill} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
);

const calyx = (x: number, y: number, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -10 V2" stroke={GD} strokeWidth="4" strokeLinecap="round" />
    <path d="M0 0 L-17 4 L-6 5 L-10 15 L0 7 L10 15 L6 5 L17 4 Z" fill={G} stroke={G} strokeWidth="2" strokeLinejoin="round" />
  </g>
);

const tomato = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="0" rx="28" ry="24" fill="#d9402f" />
    <path d="M-19 -6 Q-15 -16 -5 -18" fill="none" stroke="#f58a7a" strokeWidth="4" strokeLinecap="round" />
    {calyx(0, -21, 0.9)}
  </g>
);

const chilli = (x: number, y: number, r: number, fill: string) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-9 -30 Q-13 6 8 36 Q14 4 9 -30 Z" fill={fill} stroke={fill} strokeWidth="3" strokeLinejoin="round" />
    <path d="M-4 -22 Q-6 -4 1 12" fill="none" stroke="#fff" opacity="0.45" strokeWidth="3" strokeLinecap="round" />
    <path d="M-11 -30 Q0 -38 11 -30 Q0 -25 -11 -30 Z" fill={G} />
    <path d="M0 -33 Q1 -42 7 -45" fill="none" stroke={GD} strokeWidth="4" strokeLinecap="round" />
  </g>
);

const cob = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-15" y="-42" width="30" height="76" rx="15" fill="#f2c230" />
    {[-30, -19, -8, 3, 14].map((cy) =>
      [-8, 0, 8].map((cx) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="3.3" fill="#dba413" />),
    )}
    <path d="M-20 -8 Q-26 30 0 46 Q-2 18 -20 -8 Z" fill={G} />
    <path d="M20 -8 Q26 30 0 46 Q2 18 20 -8 Z" fill={GD} />
  </g>
);

const brinjal = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-9 -26 Q-26 6 -18 24 Q-9 40 6 36 Q24 30 19 8 Q16 -10 9 -26 Z" fill="#6b3a86" />
    <path d="M-9 -8 Q-15 8 -11 20" fill="none" stroke="#a777c2" strokeWidth="4.5" strokeLinecap="round" />
    {calyx(0, -27, 0.85)}
  </g>
);

const okra = (x: number, y: number, r: number, fill = "#5aa845") => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-9 -28 L9 -28 Q11 8 0 40 Q-11 8 -9 -28 Z" fill={fill} stroke={fill} strokeWidth="3" strokeLinejoin="round" />
    <path d="M-3 -24 Q-4 6 0 30 M4 -24 Q5 2 1 26" fill="none" stroke="#a8d98d" strokeWidth="2" strokeLinecap="round" />
    <path d="M-10 -28 Q0 -36 10 -28 Z M0 -30 V-40" fill={GD} stroke={GD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const cucumber = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-46" y="-14" width="92" height="28" rx="14" fill="#3c9a4e" />
    <path d="M-34 -5 H26 M-28 5 H34" stroke="#8fd19a" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="12 7" />
  </g>
);

const ART: Record<CropId, { bg: string; art: ReactNode }> = {
  tomato: { bg: "#fde9e4", art: <>{tomato(52, 72, 0.95)}{tomato(108, 70, 1)}{tomato(80, 84, 1.05)}</> },
  chilli: { bg: "#fdebe3", art: <>{chilli(48, 64, 18, "#c0392b")}{chilli(82, 62, -8, "#d9402f")}{chilli(114, 66, -28, "#3c9a4e")}</> },
  corn: { bg: "#fdf5d9", art: <>{cob(58, 60, -18)}{cob(102, 60, 16)}</> },
  kangkung: {
    bg: "#e4f5e8",
    art: (
      <g transform="translate(12 16) scale(0.85)">
        <path d="M72 104 Q66 66 44 34 M78 104 Q78 62 78 24 M86 104 Q92 66 116 36 M75 104 Q68 78 34 62 M84 104 Q94 80 126 66" fill="none" stroke={GL} strokeWidth="5" strokeLinecap="round" />
        {leaf(44, 36, -125, 1.05)}{leaf(48, 42, 160, 0.9, GD)}{leaf(78, 28, -85, 1.1)}{leaf(78, 44, -20, 0.85, GD)}{leaf(77, 50, -150, 0.85)}
        {leaf(116, 38, -50, 1.05)}{leaf(108, 48, 10, 0.9, GD)}{leaf(36, 64, -170, 0.85)}{leaf(124, 67, -12, 0.85)}
        <rect x="62" y="84" width="34" height="10" rx="5" fill="#e8a020" />
      </g>
    ),
  },
  banana: {
    bg: "#fef6d8",
    art: (
      <>
        <path d="M74 22 Q30 48 36 92 Q44 100 52 92 Q52 56 84 30 Z" fill="#e6b422" />
        <path d="M78 22 Q54 58 70 98 Q80 104 86 95 Q76 60 90 28 Z" fill="#f4cb3c" />
        <path d="M82 22 Q82 64 110 92 Q121 93 122 83 Q98 58 94 26 Z" fill="#f9d95c" />
        <path d="M70 26 Q80 8 98 26 Q84 34 70 26 Z" fill="#7a5a1e" />
        <path d="M37 91 l6 5 M71 98 l8 2 M112 92 l9 -5" stroke="#7a5a1e" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  brinjal: { bg: "#f1e8f6", art: <>{brinjal(56, 64, 22)}{brinjal(104, 66, -16)}</> },
  pumpkin: {
    bg: "#fdf0d8",
    art: (
      <>
        <path d="M76 36 q-1 -12 -8 -16 l9 -3 q8 8 8 19 z" fill={GD} />
        {leaf(84, 27, -12, 0.9)}
        <ellipse cx="46" cy="68" rx="22" ry="27" fill="#c9780c" /><ellipse cx="114" cy="68" rx="22" ry="27" fill="#c9780c" />
        <ellipse cx="61" cy="67" rx="23" ry="32" fill="#de8f14" /><ellipse cx="99" cy="67" rx="23" ry="32" fill="#de8f14" />
        <ellipse cx="80" cy="67" rx="20" ry="34" fill="#eeaa35" />
      </>
    ),
  },
  cucumber: { bg: "#e6f5ea", art: <>{cucumber(76, 44, -14)}{cucumber(84, 74, 10)}</> },
  okra: { bg: "#ebf6e4", art: <>{okra(46, 62, 14)}{okra(80, 62, -2, "#4d9a3b")}{okra(114, 62, -18)}</> },
  pineapple: {
    bg: "#fef3d6",
    art: (
      <>
        <path d="M80 46 Q60 34 58 12 Q72 20 76 34 Q74 16 80 4 Q86 16 84 34 Q88 20 102 12 Q100 34 80 46 Z" fill={G} />
        <path d="M80 44 Q72 28 80 10 Q88 28 80 44 Z" fill={GD} />
        <ellipse cx="80" cy="76" rx="28" ry="35" fill="#e5a11c" />
        <path d="M58 56 L98 102 M54 72 L84 110 M68 44 L107 88 M102 56 L62 102 M106 72 L76 110 M92 44 L53 88" stroke="#b97908" strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
  },
  durian: {
    bg: "#eff4da",
    art: (
      <>
        <path d="M80 26 V14" stroke="#7a5a1e" strokeWidth="7" strokeLinecap="round" />
        <path d="M80 20 L89 29 L101 26 L105 37 L118 39 L118 51 L129 58 L123 69 L130 80 L119 86 L118 98 L105 97 L98 107 L87 101 L80 110 L73 101 L62 107 L55 97 L42 98 L41 86 L30 80 L37 69 L31 58 L42 51 L42 39 L55 37 L59 26 L71 29 Z" fill="#8ea63a" stroke="#8ea63a" strokeWidth="3" strokeLinejoin="round" />
        <g fill="#6d8427">
          {[[62, 46], [80, 42], [98, 46], [52, 62], [70, 60], [90, 60], [108, 62], [60, 78], [80, 78], [100, 78], [70, 93], [90, 93]].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x - 6} ${y + 5} L${x} ${y - 7} L${x + 6} ${y + 5} Z`} />
          ))}
        </g>
      </>
    ),
  },
  cabbage: {
    bg: "#e9f6e2",
    art: (
      <>
        <path d="M80 24 Q112 16 124 46 Q138 72 114 92 Q98 108 80 102 Q62 108 46 92 Q22 72 36 46 Q48 16 80 24 Z" fill="#6fbf63" />
        <path d="M80 32 Q104 28 112 52 Q120 76 100 90 Q80 102 60 90 Q40 76 48 52 Q56 28 80 32 Z" fill="#9bd889" />
        <path d="M80 42 Q97 42 100 60 Q102 80 80 88 Q58 80 60 60 Q63 42 80 42 Z" fill="#c4ecb2" />
        <path d="M80 100 V50 M80 84 Q62 74 56 54 M80 84 Q98 74 104 54 M80 68 Q71 62 69 52 M80 68 Q89 62 91 52" fill="none" stroke="#f2fbe9" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
};

export function CropArt({ crop, className }: { crop: CropId; className?: string }) {
  const { bg, art } = ART[crop];
  return (
    <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" className={className} style={{ background: bg }} aria-hidden="true">
      <ellipse cx="80" cy="108" rx="56" ry="5" fill="#000" opacity="0.07" />
      {art}
    </svg>
  );
}
