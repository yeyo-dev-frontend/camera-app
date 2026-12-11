import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { RedAuraSvg } from "./RedAuraSvg";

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

const FRESH_BLOOD = "#dd2222";

// Thin hanging drips with a drop at the tip, the same look as the drips
// under the settings/flip buttons. Drawn hanging from y=0.
function DripLines({ length }: { length: number }) {
  const l = length;
  return (
    <Svg width={18} height={l + 3} viewBox={`0 0 18 ${l + 3}`} fill="none">
      <Path
        d={`M15 0 L15 ${l} M8 0 L8 ${l * 0.6} M2 0 L2 ${l * 0.3}`}
        stroke="#990d0d"
        strokeWidth={1.3}
        strokeLinecap="round"
        opacity={0.8}
      />
      <Circle cx={15} cy={l + 1} r={1.6} fill="#b31212" opacity={0.85} />
      <Circle cx={8} cy={l * 0.6 + 1} r={1.2} fill="#8f0b0b" opacity={0.7} />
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
  const stroke = bloody ? thickness + 0.5 : thickness;
  const arm = size;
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
  const dripLength = Math.max(12, Math.round(arm * 1.8));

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
        corners.map((corner) => {
          const top = corner[0] === "t";
          const left = corner[1] === "l";
          const side = left ? "left" : "right";
          const aura = arm * 4;
          return (
            <View
              key={`aura-${corner}`}
              style={[
                styles.corner,
                {
                  [side]: -aura / 2 + stroke,
                  [top ? "top" : "bottom"]: -aura / 2 + stroke,
                },
              ]}
            >
              <RedAuraSvg size={aura} intensity={0.45} />
            </View>
          );
        })}
      {bloody &&
        corners
          .filter((corner) => corner[0] === "b")
          .map((corner) => {
            const left = corner[1] === "l";
            return (
              <Animated.View
                key={`drip-${corner}`}
                style={[
                  styles.corner,
                  {
                    [left ? "left" : "right"]: -2,
                    bottom: -dripLength - 3,
                    transformOrigin: "top",
                    transform: [{ scaleX: left ? -1 : 1 }, { scaleY: drip }],
                    opacity: drip.interpolate({
                      inputRange: [0, 0.15, 1],
                      outputRange: [0, 1, 1],
                    }),
                  },
                ]}
              >
                <DripLines length={dripLength} />
              </Animated.View>
            );
          })}
    </View>
  );
}

const styles = StyleSheet.create({ corner: { position: "absolute" } });

export const CornerMarks = React.memo(CornerMarksImpl);
