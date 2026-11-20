import React from "react";

import { Box, Paragraph, ToggleSwitch } from "../../atoms";

export interface SettingToggleItemProps {
  readonly title: string;
  readonly subtitle: string;
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
}

function SettingToggleItemImpl({
  title,
  subtitle,
  value,
  onValueChange,
}: SettingToggleItemProps) {
  return (
    <Box className="flex-row items-center justify-between py-[10px] border-t border-white/[0.06]">
      <Box className="flex-1 pr-3">
        <Paragraph className="text-bone-300 text-[13px] font-semibold">
          {title}
        </Paragraph>
        <Paragraph className="text-[#73737d] text-[11px] mt-[2px]">
          {subtitle}
        </Paragraph>
      </Box>
      <ToggleSwitch value={value} onValueChange={onValueChange} />
    </Box>
  );
}

export const SettingToggleItem = React.memo(SettingToggleItemImpl);
