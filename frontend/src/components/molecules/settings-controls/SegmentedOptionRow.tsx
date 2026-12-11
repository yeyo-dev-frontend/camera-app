import React from "react";

import type { SegmentedOption } from "../../../types/camera";
import { Box, Btn, Paragraph } from "../../atoms";

export interface SegmentedOptionRowProps<T = string | number> {
  readonly title: string;
  readonly options: readonly SegmentedOption<T>[];
  readonly value: T;
  readonly onSelect: (value: T) => void;
}

function SegmentedOptionRowImpl<T extends string | number>({
  title,
  options,
  value,
  onSelect,
}: SegmentedOptionRowProps<T>) {
  return (
    <Box className="mb-2.5">
      <Paragraph className="text-[#9e9ea8] text-[11px] font-bold tracking-[1.4px] mb-1.5">
        {title}
      </Paragraph>
      <Box className="flex-row bg-obsidian-800 rounded-[3px] p-[3px] border border-white/[0.08]">
        {options.map((opt) => {
          const active = value === opt.key;
          return (
            <Btn
              key={String(opt.key)}
              onPress={() => onSelect(opt.key)}
              accessibilityRole="button"
              accessibilityLabel={`${title} ${opt.label}`}
              accessibilityState={{ selected: active }}
              className={`flex-1 min-h-[44px] py-[7px] rounded-[3px] items-center justify-center ${
                active
                  ? "bg-[#8c0e0e]/50 border border-crimson-500"
                  : "border border-transparent"
              }`}
            >
              <Paragraph
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`text-[10px] font-bold tracking-[0.8px] px-1 ${
                  active ? "text-bone-100" : "text-[#6e717a]"
                }`}
              >
                {opt.label}
              </Paragraph>
            </Btn>
          );
        })}
      </Box>
    </Box>
  );
}

export const SegmentedOptionRow = React.memo(
  SegmentedOptionRowImpl,
) as typeof SegmentedOptionRowImpl;
