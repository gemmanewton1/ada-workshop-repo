import { useId } from "react";

// Client-side layered Bitmoji renderer. Only compact config strings (~190 B) are stored in Atlas.
export const SKIN_TONES = {
  pale: { base: "#f8d9c9", light: "#fde8dd", shade: "#dfae96" },
  fair: { base: "#f2c6a8", light: "#f9d9c2", shade: "#d49b76" },
  warm: { base: "#e2ae82", light: "#efc49e", shade: "#be8356" },
  olive: { base: "#d09c70", light: "#dfb28b", shade: "#a8744b" },
  tan: { base: "#be8152", light: "#cf976b", shade: "#955d34" },
  brown: { base: "#8d552c", light: "#a46a40", shade: "#683b1a" },
  deep: { base: "#5b351c", light: "#734628", shade: "#3f2210" },
  // Legacy alias
  dark: { base: "#5b351c", light: "#734628", shade: "#3f2210" },
};

export const HAIR_COLORS = {
  black: { base: "#232120", hi: "#3c3937", shade: "#141312" },
  brown: { base: "#5c3b24", hi: "#7a5235", shade: "#3e2615" },
  auburn: { base: "#7d3523", hi: "#9c4a34", shade: "#582114" },
  blonde: { base: "#cfa44b", hi: "#e3bd69", shade: "#a37b2d" },
  gray: { base: "#8e9299", hi: "#aeb2b9", shade: "#686c73" },
  red: { base: "#a6482b", hi: "#c45f3f", shade: "#7d311a" },
};

export const BACKGROUNDS = {
  blue: { top: "#dce9f8", bottom: "#c4daf2" },
  sage: { top: "#dceee2", bottom: "#c3dfcc" },
  sand: { top: "#f5ead8", bottom: "#e8d7bc" },
  lavender: { top: "#e7e2f5", bottom: "#d2cae9" },
  slate: { top: "#e6e8eb", bottom: "#d2d6dc" },
  // Legacy aliases
  green: { top: "#dceee2", bottom: "#c3dfcc" },
  orange: { top: "#f5ead8", bottom: "#e8d7bc" },
  purple: { top: "#e7e2f5", bottom: "#d2cae9" },
  gray: { top: "#e6e8eb", bottom: "#d2d6dc" },
};

export const OUTFIT_COLORS = {
  slate: { base: "#4c535d", light: "#616975", shade: "#363b42" },
  navy: { base: "#2b4c78", light: "#3a6297", shade: "#1d3556" },
  forest: { base: "#2f6149", light: "#3d7a5d", shade: "#204533" },
  terracotta: { base: "#a9553c", light: "#c26a4f", shade: "#823c28" },
  plum: { base: "#67486d", light: "#805c87", shade: "#4a324f" },
  ochre: { base: "#9e7330", light: "#b88a40", shade: "#78551f" },
};

export const AVATAR_OPTIONS = {
  skin: ["pale", "fair", "warm", "olive", "tan", "brown", "deep"],
  faceShape: ["oval", "round", "square", "heart"],
  hair: ["short", "wavy", "curly", "long", "bob", "buzz", "none"],
  hairColor: ["black", "brown", "auburn", "blonde", "gray", "red"],
  brows: ["natural", "arched", "thick"],
  eyes: ["happy", "calm", "wink", "wide"],
  nose: ["soft", "button", "bridge"],
  mouth: ["smile", "grin", "smirk", "calm", "flat"],
  outfit: ["crew", "hoodie", "sweater", "collar", "jacket"],
  outfitColor: ["slate", "navy", "forest", "terracotta", "plum", "ochre"],
  accessory: ["none", "glasses", "round-glasses", "sunglasses", "hat", "headphones"],
  pose: ["portrait", "wave", "coffee", "think", "read"],
  background: ["blue", "sage", "sand", "lavender", "slate"],
};

export const DEFAULT_AVATAR = {
  skin: "warm",
  hair: "short",
  hairColor: "black",
  eyes: "happy",
  mouth: "smile",
  accessory: "v2:none:crew:navy",
  expression: "v2:oval:natural:soft:portrait",
  background: "blue",
  style: "custom",
};

const LEGACY_BG_MAP = {
  green: "sage",
  orange: "sand",
  purple: "lavender",
  gray: "slate",
};

function pick(value, list, fallback) {
  return list.includes(value) ? value : fallback;
}

/** Decode stored Atlas avatar config (supports both v1 legacy and packed v2 fields). */
export function decodeAvatarConfig(raw = {}) {
  const src = { ...DEFAULT_AVATAR, ...(raw || {}) };

  const skin = src.skin === "dark" ? "deep" : pick(src.skin, AVATAR_OPTIONS.skin, "warm");
  const hair = pick(src.hair, AVATAR_OPTIONS.hair, "short");
  const hairColor = pick(src.hairColor, AVATAR_OPTIONS.hairColor, "black");
  const eyes = src.eyes === "neutral" ? "calm" : pick(src.eyes, AVATAR_OPTIONS.eyes, "happy");
  const mouth = pick(src.mouth, AVATAR_OPTIONS.mouth, "smile");
  const rawBg = LEGACY_BG_MAP[src.background] || src.background;
  const background = pick(rawBg, AVATAR_OPTIONS.background, "blue");

  let faceShape = "oval";
  let brows = "natural";
  let nose = "soft";
  let pose = "portrait";
  if (typeof src.expression === "string" && src.expression.startsWith("v2:")) {
    const [, f, b, n, p] = src.expression.split(":");
    faceShape = pick(f, AVATAR_OPTIONS.faceShape, "oval");
    brows = pick(b, AVATAR_OPTIONS.brows, "natural");
    nose = pick(n, AVATAR_OPTIONS.nose, "soft");
    pose = pick(p, AVATAR_OPTIONS.pose, "portrait");
  }

  let accessory = "none";
  let outfit = "crew";
  let outfitColor = "navy";
  if (typeof src.accessory === "string" && src.accessory.startsWith("v2:")) {
    const [, acc, out, col] = src.accessory.split(":");
    accessory = pick(acc, AVATAR_OPTIONS.accessory, "none");
    outfit = pick(out, AVATAR_OPTIONS.outfit, "crew");
    outfitColor = pick(col, AVATAR_OPTIONS.outfitColor, "navy");
  } else if (typeof src.accessory === "string") {
    accessory = pick(src.accessory, AVATAR_OPTIONS.accessory, "none");
  }

  return {
    skin,
    faceShape,
    hair,
    hairColor,
    brows,
    eyes,
    nose,
    mouth,
    outfit,
    outfitColor,
    accessory,
    pose,
    background,
  };
}

/** Pack rich Bitmoji traits into the compact existing Atlas Avatar schema (~190 bytes). */
export function encodeAvatarConfig(traits) {
  return {
    skin: traits.skin,
    hair: traits.hair,
    hairColor: traits.hairColor,
    eyes: traits.eyes,
    mouth: traits.mouth,
    accessory: `v2:${traits.accessory}:${traits.outfit}:${traits.outfitColor}`,
    expression: `v2:${traits.faceShape}:${traits.brows}:${traits.nose}:${traits.pose}`,
    background: traits.background,
    style: "custom",
  };
}

const HEAD_PATHS = {
  oval: "M27 40 C27 21 69 21 69 40 C69 55 59 64 48 64 C37 64 27 55 27 40 Z",
  round: "M25 41 C25 22 71 22 71 41 C71 56 61 63 48 63 C35 63 25 56 25 41 Z",
  square: "M26 39 C26 22 70 22 70 39 L68 54 C67 60 58 64 48 64 C38 64 29 60 28 54 Z",
  heart: "M26 38 C26 22 70 22 70 38 C69 51 56 64 48 65 C40 64 27 51 26 38 Z",
};

const Avatar = ({ config = {}, size = 56, label = "Avatar", pose: poseOverride }) => {
  const uid = useId().replace(/:/g, "");
  const a = decodeAvatarConfig(config);
  const activePose = pick(poseOverride, AVATAR_OPTIONS.pose, a.pose);

  const skin = SKIN_TONES[a.skin] || SKIN_TONES.warm;
  const hair = HAIR_COLORS[a.hairColor] || HAIR_COLORS.black;
  const bg = BACKGROUNDS[a.background] || BACKGROUNDS.blue;
  const outfit = OUTFIT_COLORS[a.outfitColor] || OUTFIT_COLORS.navy;

  const bgId = `bg-${uid}`;
  const skinId = `sk-${uid}`;
  const outfitId = `of-${uid}`;
  const hairId = `hr-${uid}`;
  const clipId = `cp-${uid}`;

  const showTopHair = a.accessory !== "hat";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={label}
      className="avatar"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="48" cy="48" r="48" />
        </clipPath>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bg.top} />
          <stop offset="100%" stopColor={bg.bottom} />
        </linearGradient>
        <radialGradient id={skinId} cx="42%" cy="34%" r="65%">
          <stop offset="0%" stopColor={skin.light} />
          <stop offset="65%" stopColor={skin.base} />
          <stop offset="100%" stopColor={skin.shade} />
        </radialGradient>
        <linearGradient id={outfitId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={outfit.light} />
          <stop offset="100%" stopColor={outfit.shade} />
        </linearGradient>
        <linearGradient id={hairId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hair.hi} />
          <stop offset="55%" stopColor={hair.base} />
          <stop offset="100%" stopColor={hair.shade} />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect width="96" height="96" fill={`url(#${bgId})`} />

        {/* Back hair */}
        {a.hair === "long" && (
          <path
            d="M22 40 C20 58 21 76 26 88 L70 88 C75 76 76 58 74 40 C72 22 24 22 22 40 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {a.hair === "bob" && (
          <path
            d="M22 40 C20 55 24 66 32 67 L64 67 C72 66 76 55 74 40 C72 22 24 22 22 40 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {a.hair === "wavy" && (
          <path
            d="M23 39 C19 49 23 58 21 67 C24 72 30 74 34 72 L62 72 C66 74 72 72 75 67 C73 58 77 49 73 39 C71 21 25 21 23 39 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {a.hair === "curly" && (
          <g fill={`url(#${hairId})`}>
            <circle cx="24" cy="37" r="9" />
            <circle cx="72" cy="37" r="9" />
            <circle cx="22" cy="49" r="8" />
            <circle cx="74" cy="49" r="8" />
            <circle cx="27" cy="27" r="9" />
            <circle cx="69" cy="27" r="9" />
            <circle cx="48" cy="21" r="11" />
          </g>
        )}

        {/* Shoulders & Clothing */}
        <path d="M14 98 C16 74 28 66 48 66 C68 66 80 74 82 98 Z" fill={`url(#${outfitId})`} />

        {/* Jacket inner tee + lapels */}
        {a.outfit === "jacket" && (
          <>
            <path d="M38 66 L58 66 L54 98 L42 98 Z" fill="#f3f2ee" />
            <path d="M37 66 L44 82 L35 84 Z" fill={outfit.shade} />
            <path d="M59 66 L52 82 L61 84 Z" fill={outfit.shade} />
          </>
        )}

        {/* Neck */}
        <path d="M41 58 L41 69 C41 73 55 73 55 69 L55 58 Z" fill={skin.base} />
        <path d="M41 60 Q48 66 55 60 L55 64 Q48 68 41 64 Z" fill={skin.shade} opacity="0.6" />

        {/* Outfit neckline details */}
        {a.outfit === "crew" && (
          <path d="M38 67 Q48 76 58 67" fill="none" stroke={outfit.shade} strokeWidth="2.4" strokeLinecap="round" />
        )}
        {a.outfit === "hoodie" && (
          <>
            <path d="M29 69 Q48 79 67 69" fill="none" stroke={outfit.shade} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="42" y1="74" x2="41" y2="87" stroke="#eceae4" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="54" y1="74" x2="55" y2="87" stroke="#eceae4" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {a.outfit === "sweater" && (
          <>
            <path d="M37 66 L48 77 L59 66" fill="none" stroke={outfit.shade} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M30 82 Q48 86 66 82" fill="none" stroke={outfit.light} strokeWidth="1.2" opacity="0.45" />
          </>
        )}
        {a.outfit === "collar" && (
          <>
            <path d="M38 66 L45 75 L48 70 L51 75 L58 66 Z" fill="#f3f2ee" />
            <line x1="48" y1="71" x2="48" y2="96" stroke={outfit.shade} strokeWidth="1.2" opacity="0.5" />
          </>
        )}

        {/* Ears */}
        <ellipse cx="26" cy="44" rx="3.8" ry="5.5" fill={skin.base} />
        <ellipse cx="70" cy="44" rx="3.8" ry="5.5" fill={skin.base} />
        <path d="M26 42 Q24.5 44 26 46.5" fill="none" stroke={skin.shade} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M70 42 Q71.5 44 70 46.5" fill="none" stroke={skin.shade} strokeWidth="1.2" strokeLinecap="round" />

        {/* Head */}
        <path d={HEAD_PATHS[a.faceShape] || HEAD_PATHS.oval} fill={`url(#${skinId})`} />

        {/* Cheek warmth */}
        <ellipse cx="34.5" cy="48.5" rx="4.2" ry="2.2" fill="#dc7d6f" opacity="0.18" />
        <ellipse cx="61.5" cy="48.5" rx="4.2" ry="2.2" fill="#dc7d6f" opacity="0.18" />

        {/* Eyebrows */}
        <g
          fill="none"
          stroke={hair.shade}
          strokeWidth={a.brows === "thick" ? "2.5" : "1.8"}
          strokeLinecap="round"
        >
          {a.brows === "arched" ? (
            <>
              <path d="M33 35 Q38 30.5 43 34" />
              <path d="M53 34 Q58 30.5 63 35" />
            </>
          ) : (
            <>
              <path d="M33 34.5 Q38 32.5 43 34" />
              <path d="M53 34 Q58 32.5 63 34.5" />
            </>
          )}
        </g>

        {/* Eyes */}
        {a.eyes === "happy" && (
          <g fill="none" stroke="#221e1b" strokeWidth="2.1" strokeLinecap="round">
            <path d="M34 42 Q38 37.5 42 42" />
            <path d="M54 42 Q58 37.5 62 42" />
          </g>
        )}
        {a.eyes === "calm" && (
          <g>
            <ellipse cx="38" cy="41.5" rx="3.4" ry="2.7" fill="#ffffff" />
            <ellipse cx="58" cy="41.5" rx="3.4" ry="2.7" fill="#ffffff" />
            <circle cx="38" cy="41.5" r="2.1" fill="#231f1c" />
            <circle cx="58" cy="41.5" r="2.1" fill="#231f1c" />
            <circle cx="38.8" cy="40.7" r="0.7" fill="#ffffff" />
            <circle cx="58.8" cy="40.7" r="0.7" fill="#ffffff" />
          </g>
        )}
        {a.eyes === "wink" && (
          <g>
            <ellipse cx="38" cy="41.5" rx="3.4" ry="2.9" fill="#ffffff" />
            <circle cx="38" cy="41.5" r="2.2" fill="#231f1c" />
            <circle cx="38.8" cy="40.7" r="0.7" fill="#ffffff" />
            <path d="M54 42 Q58 38 62 42" fill="none" stroke="#221e1b" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        )}
        {a.eyes === "wide" && (
          <g>
            <circle cx="38" cy="41" r="3.6" fill="#ffffff" />
            <circle cx="58" cy="41" r="3.6" fill="#ffffff" />
            <circle cx="38" cy="41.2" r="2.4" fill="#231f1c" />
            <circle cx="58" cy="41.2" r="2.4" fill="#231f1c" />
            <circle cx="38.9" cy="40.2" r="0.9" fill="#ffffff" />
            <circle cx="58.9" cy="40.2" r="0.9" fill="#ffffff" />
          </g>
        )}

        {/* Nose */}
        <g fill="none" stroke={skin.shade} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {a.nose === "button" && <path d="M46 48.5 Q48 50.2 50 48.5" />}
          {a.nose === "bridge" && <path d="M47.5 41 L46.8 48.5 Q48.5 50 51 48.5" />}
          {a.nose === "soft" && <path d="M48 43.5 L47.2 48 Q48.2 49.6 50.2 48.5" />}
        </g>

        {/* Mouth */}
        {a.mouth === "smile" && (
          <path d="M41.5 53.5 Q48 59 54.5 53.5" fill="none" stroke="#2b1e1a" strokeWidth="2" strokeLinecap="round" />
        )}
        {a.mouth === "grin" && (
          <g>
            <path d="M40.5 53 Q48 61.5 55.5 53 Z" fill="#ffffff" stroke="#2b1e1a" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        )}
        {a.mouth === "smirk" && (
          <path d="M42.5 55 Q49 57.5 55 52.5" fill="none" stroke="#2b1e1a" strokeWidth="2" strokeLinecap="round" />
        )}
        {a.mouth === "calm" && (
          <path d="M43 54.5 Q48 57 53 54.5" fill="none" stroke="#2b1e1a" strokeWidth="1.8" strokeLinecap="round" />
        )}
        {a.mouth === "flat" && (
          <line x1="43" y1="55" x2="53" y2="55" stroke="#2b1e1a" strokeWidth="1.8" strokeLinecap="round" />
        )}

        {/* Front hair */}
        {showTopHair && a.hair === "short" && (
          <path
            d="M25 40 C24 22 40 16 51 17 C64 18 72 26 71 40 C69 31 62 28 54 29 C46 30 37 26 30 32 C27 35 26 37 25 40 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {showTopHair && a.hair === "wavy" && (
          <path
            d="M25 40 C24 20 42 15 53 17 C66 19 72 28 71 40 C68 30 59 27 50 31 C42 34 34 28 28 35 C26 37 25 38 25 40 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {showTopHair && a.hair === "curly" && (
          <g fill={`url(#${hairId})`}>
            <circle cx="34" cy="24" r="7.5" />
            <circle cx="45" cy="21" r="8" />
            <circle cx="57" cy="22" r="8" />
            <circle cx="65" cy="28" r="6.5" />
            <circle cx="30" cy="30" r="6" />
          </g>
        )}
        {showTopHair && a.hair === "long" && (
          <path
            d="M25 41 C25 22 39 17 48 17 C57 17 71 22 71 41 C67 30 56 26 48 29 C40 26 29 30 25 41 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {showTopHair && a.hair === "bob" && (
          <path
            d="M25 40 C25 21 39 17 48 17 C57 17 71 21 71 40 C67 32 58 30 48 30 C38 30 29 32 25 40 Z"
            fill={`url(#${hairId})`}
          />
        )}
        {showTopHair && a.hair === "buzz" && (
          <path
            d="M27 37 C27 21 69 21 69 37 C64 29 56 26 48 26 C40 26 32 29 27 37 Z"
            fill={hair.base}
            opacity="0.88"
          />
        )}

        {/* Accessories */}
        {a.accessory === "glasses" && (
          <g fill="rgba(255,255,255,0.16)" stroke="#2c2927" strokeWidth="1.8">
            <rect x="30.5" y="36.5" width="14.5" height="10" rx="2.5" />
            <rect x="51" y="36.5" width="14.5" height="10" rx="2.5" />
            <line x1="45" y1="41" x2="51" y2="41" />
            <line x1="27" y1="40.5" x2="30.5" y2="40.5" />
            <line x1="65.5" y1="40.5" x2="69" y2="40.5" />
          </g>
        )}
        {a.accessory === "round-glasses" && (
          <g fill="rgba(255,255,255,0.16)" stroke="#3d3834" strokeWidth="1.7">
            <circle cx="38" cy="41.5" r="6.5" />
            <circle cx="58" cy="41.5" r="6.5" />
            <path d="M44.5 41.5 Q48 39.5 51.5 41.5" fill="none" />
            <line x1="27" y1="40.5" x2="31.5" y2="41" />
            <line x1="64.5" y1="41" x2="69" y2="40.5" />
          </g>
        )}
        {a.accessory === "sunglasses" && (
          <g stroke="#1d1c1a" strokeWidth="1.6">
            <rect x="30.5" y="36.5" width="15" height="10" rx="3" fill="#262523" />
            <rect x="50.5" y="36.5" width="15" height="10" rx="3" fill="#262523" />
            <line x1="45.5" y1="40" x2="50.5" y2="40" />
            <line x1="33" y1="38.5" x2="37" y2="44" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
            <line x1="53" y1="38.5" x2="57" y2="44" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
          </g>
        )}
        {a.accessory === "hat" && (
          <g>
            <path d="M24 34 C24 14 72 14 72 34 Z" fill={outfit.base} />
            <rect x="22" y="29" width="52" height="7" rx="3.5" fill={outfit.shade} />
            <circle cx="48" cy="14" r="4" fill={outfit.light} />
          </g>
        )}
        {a.accessory === "headphones" && (
          <g>
            <path d="M23 42 C23 16 73 16 73 42" fill="none" stroke="#363532" strokeWidth="3.6" strokeLinecap="round" />
            <rect x="19.5" y="37" width="6.5" height="14" rx="3" fill="#262523" />
            <rect x="70" y="37" width="6.5" height="14" rx="3" fill="#262523" />
          </g>
        )}

        {/* On-the-fly pose layers */}
        {activePose === "wave" && (
          <g>
            <path
              d="M71 88 L76 66 C76.5 63.5 80 63.5 80.5 66 L79 74 L82.5 65 C83 63 86 63.5 85.5 66 L82 77 L86 69 C87 67.5 89.5 68.5 88.5 70.5 L83 83 C81 88 76 92 71 92 Z"
              fill={skin.base}
              stroke={skin.shade}
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M84 58 Q88 54 89 59" fill="none" stroke={outfit.light} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          </g>
        )}

        {activePose === "coffee" && (
          <g>
            <path d="M62 72 C61 68 63.5 65 62 62" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <path d="M67 71 C66 67.5 68.5 65 67 62" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <rect x="57" y="75" width="15" height="14" rx="2.5" fill="#f7f6f2" stroke="#c9c5bc" strokeWidth="1.2" />
            <path d="M72 78 C76.5 78 76.5 85 72 85" fill="none" stroke="#c9c5bc" strokeWidth="2" />
            <ellipse cx="64.5" cy="76.5" rx="6" ry="1.6" fill="#6f482f" />
            <circle cx="57" cy="83" r="3.8" fill={skin.base} stroke={skin.shade} strokeWidth="0.9" />
          </g>
        )}

        {activePose === "think" && (
          <g>
            <path
              d="M54 96 L56 71 C56 64 59 60 61.5 60.5 C64 61 63.5 66 62 71 L67 71 C69 71 70 74 68 76 L64 81 L62 96 Z"
              fill={skin.base}
              stroke={skin.shade}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        )}

        {activePose === "read" && (
          <g>
            <path d="M26 78 L48 82 L48 96 L26 94 Z" fill="#f7f6f2" stroke="#c9c5bc" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M70 78 L48 82 L48 96 L70 94 Z" fill="#eceae3" stroke="#c9c5bc" strokeWidth="1.2" strokeLinejoin="round" />
            <line x1="31" y1="84" x2="43" y2="86" stroke="#b8b4aa" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="31" y1="88" x2="42" y2="90" stroke="#b8b4aa" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="27" cy="87" r="3.4" fill={skin.base} stroke={skin.shade} strokeWidth="0.9" />
            <circle cx="69" cy="87" r="3.4" fill={skin.base} stroke={skin.shade} strokeWidth="0.9" />
          </g>
        )}
      </g>
    </svg>
  );
};

export const DEFAULT_AVATAR_VALUE = DEFAULT_AVATAR;
export default Avatar;
