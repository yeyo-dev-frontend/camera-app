import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

export interface CornerMarksProps {
  /** Lit corners turn to blood and drip; idle corners are faint bone. */
  readonly active?: boolean;
  /** Draw all four corners (containers) instead of two (buttons). */
  readonly fourCorners?: boolean;
  readonly size?: number;
  readonly thickness?: number;
  readonly idleColor?: string;
  readonly activeColor?: string;
  /** Blood drips on active corners (off for non-horror tints like night vision). */
  readonly bleed?: boolean;
}

type Corner = "tl" | "tr" | "bl" | "br";

const FRESH_BLOOD = "#b5101e";
const BLOOD_SHINE = "#ff7a85";

// One wobbly drip with a drop at its tip. Drawn hanging from y=0.
function DripSvg({ length, width }: { length: number; width: number }) {
  const w = width;
  const l = length;
  const d = `M0 0 L${w} 0 L${w * 0.82} ${l * 0.55} Q${w * 0.95} ${l * 0.82} ${w * 0.5} ${l} Q${w * 0.05} ${l * 0.82} ${w * 0.18} ${l * 0.55} Z`;
  return (
    <Svg width={w} height={l} viewBox={`0 0 ${w} ${l}`}>
      <Path d={d} fill={FRESH_BLOOD} />
      <Path
        d={`M${w * 0.42} ${l * 0.2} L${w * 0.42} ${l * 0.6}`}
        stroke={BLOOD_SHINE}
        strokeWidth={0.8}
        strokeLinecap="round"
        opacity={0.7}
      />
    </Svg>
  );
}

// Surveillance-camera corner brackets that replace full square borders.
// When a control is selected, the corners fill with blood and a drip runs
// down once (no loop, so it costs nothing while idle). Purely decorative.
function CornerMarksImpl({
  active = false,
  fourCorners = false,
  size = 8,
  thickness = 1.5,
  idleColor = "rgba(255,255,255,0.42)",
  activeColor,
  bleed = true,
}: CornerMarksProps) {
  const bloody = active && bleed;
  const color = active
    ? (activeColor ?? (bleed ? FRESH_BLOOD : "#ff2b2b"))
    : idleColor;
  const stroke = bloody ? thickness + 1.5 : thickness;
  const arm = bloody ? size + 2 : size;
  const [drip] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!bloody) {
      drip.setValue(0);
      return;
    }
    drip.setValue(0);
    const run = Animated.timing(drip, {
      toValue: 1,
      duration: 650,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [bloody, drip]);

  const corners: Corner[] = fourCorners
    ? ["tl", "tr", "bl", "br"]
    : ["tl", "br"];
  const dripLength = Math.max(14, Math.round(arm * 2));
  const dripWidth = 5;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {corners.map((corner) => {
        const top = corner[0] === "t";
        const left = corner[1] === "l";
        return (
          <View
            key={corner}
            style={[
              styles.corner,
              {
                width: arm,
                height: arm,
                borderColor: color,
                [top ? "top" : "bottom"]: 0,
                [left ? "left" : "right"]: 0,
                [top ? "borderTopWidth" : "borderBottomWidth"]: stroke,
                [left ? "borderLeftWidth" : "borderRightWidth"]: stroke,
              },
            ]}
          />
        );
      })}
      {bloody &&
        corners.flatMap((corner) => {
          const top = corner[0] === "t";
          const left = corner[1] === "l";
          const side = left ? "left" : "right";
          // Main drip runs down the vertical arm; a thinner one falls from
          // the horizontal arm. Bottom corners drip out below the control.
          const main = top ? Math.round(dripLength * 0.6) : dripLength;
          const minor = Math.round(main * 0.55);
          const drips = [
            {
              key: `${corner}-main`,
              length: main,
              width: dripWidth,
              offset: stroke / 2 - dripWidth / 2,
              top: arm - 1,
            },
            {
              key: `${corner}-minor`,
              length: minor,
              width: 4,
              offset: arm - 4,
              top: stroke - 1,
            },
          ];
          return drips.map((d) => (
            <Animated.View
              key={d.key}
              style={[
                styles.corner,
                {
                  [side]: d.offset,
                  top: top ? d.top : undefined,
                  bottom: top ? undefined : -d.length + 1,
                  transformOrigin: "top",
                  opacity: drip.interpolate({
                    inputRange: [0, 0.15, 1],
                    outputRange: [0, 1, 1],
                  }),
                  transform: [{ scaleY: drip }],
                },
              ]}
            >
              <DripSvg length={d.length} width={d.width} />
            </Animated.View>
          ));
        })}
    </View>
  );
}

const styles = StyleSheet.create({ corner: { position: "absolute" } });

export const CornerMarks = React.memo(CornerMarksImpl);
