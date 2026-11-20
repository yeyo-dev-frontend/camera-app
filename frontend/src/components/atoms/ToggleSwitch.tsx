import React from "react";
import { Switch, type SwitchProps } from "react-native";

const TRACK_COLORS = { false: "#232329", true: "#7a0e0e" };

export interface ToggleSwitchProps extends SwitchProps {
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
}

function ToggleSwitchImpl({
  value,
  onValueChange,
  ...props
}: ToggleSwitchProps) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={TRACK_COLORS}
      thumbColor={value ? "#ff2e2e" : "#8e8e96"}
      {...props}
    />
  );
}

export const ToggleSwitch = React.memo(ToggleSwitchImpl);
