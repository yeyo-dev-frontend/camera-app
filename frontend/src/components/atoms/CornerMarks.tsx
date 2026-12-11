import React from "react";
import { StyleSheet, View } from "react-native";

export interface CornerMarksProps {
  /** Lit corners glow red; idle corners are faint bone. */
  readonly active?: boolean;
  /** Draw all four corners (containers) instead of two (buttons). */
  readonly fourCorners?: boolean;
  readonly size?: number;
  readonly thickness?: number;
  readonly idleColor?: string;
  readonly activeColor?: string;
}

// Surveillance-camera corner brackets that replace full square borders.
// Purely decorative: no touch handling, no layout impact.
function CornerMarksImpl({
  active = false,
  fourCorners = false,
  size = 8,
  thickness = 1.5,
  idleColor = "rgba(255,255,255,0.42)",
  activeColor = "#ff2b2b",
}: CornerMarksProps) {
  const color = active ? activeColor : idleColor;
  const base = {
    width: size,
    height: size,
    borderColor: color,
    ...(active && {
      shadowColor: activeColor,
      shadowOpacity: 0.9,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 0 },
    }),
  };
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.corner,
          base,
          {
            top: 0,
            left: 0,
            borderTopWidth: thickness,
            borderLeftWidth: thickness,
          },
        ]}
      />
      <View
        style={[
          styles.corner,
          base,
          {
            bottom: 0,
            right: 0,
            borderBottomWidth: thickness,
            borderRightWidth: thickness,
          },
        ]}
      />
      {fourCorners && (
        <>
          <View
            style={[
              styles.corner,
              base,
              {
                top: 0,
                right: 0,
                borderTopWidth: thickness,
                borderRightWidth: thickness,
              },
            ]}
          />
          <View
            style={[
              styles.corner,
              base,
              {
                bottom: 0,
                left: 0,
                borderBottomWidth: thickness,
                borderLeftWidth: thickness,
              },
            ]}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ corner: { position: "absolute" } });

export const CornerMarks = React.memo(CornerMarksImpl);
