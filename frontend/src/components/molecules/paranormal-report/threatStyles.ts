export interface ThreatStyleConfig {
  readonly badgeBox: string;
  readonly badgeText: string;
  readonly barActive: string;
  readonly level: number;
}

export const THREAT_STYLES: Record<string, ThreatStyleConfig> = {
  CRÍTICO: {
    badgeBox: "border-[#ff2b2b]/75 bg-[#36040a]",
    badgeText: "text-[#ff6b6b]",
    barActive: "bg-[#ff2b2b]",
    level: 4,
  },
  ALTO: {
    badgeBox: "border-[#f97316]/70 bg-[#2d1004]",
    badgeText: "text-[#fdba74]",
    barActive: "bg-[#f97316]",
    level: 3,
  },
  MODERADO: {
    badgeBox: "border-[#facc15]/55 bg-[#261f05]",
    badgeText: "text-[#fde047]",
    barActive: "bg-[#facc15]",
    level: 2,
  },
  LATENTE: {
    badgeBox: "border-white/25 bg-white/[0.06]",
    badgeText: "text-[#d4d4d8]",
    barActive: "bg-[#a1a1aa]",
    level: 1,
  },
};

export const THREAT_SEGMENTS = [1, 2, 3, 4] as const;

export function resolveThreatStyle(threatLevel: string): ThreatStyleConfig {
  return THREAT_STYLES[threatLevel] || THREAT_STYLES.MODERADO;
}
