import React, { type ReactNode } from "react";

import { GLOW_SHADOWS, MONO_FONT_STYLE } from "../../../constants/shadows";
import { Box, Paragraph } from "../../atoms";

export interface OpticsPopoverContainerProps {
  readonly title: string;
  readonly children: ReactNode;
}

function OpticsPopoverContainerImpl({
  title,
  children,
}: OpticsPopoverContainerProps) {
  return (
    <Box
      style={GLOW_SHADOWS.thumb}
      className="mt-1.5 px-2.5 py-2 rounded-[3px] bg-[#080102]/95 border border-crimson-500/80 items-end gap-1.5"
    >
      <Paragraph
        style={MONO_FONT_STYLE}
        className="text-[#a1a1aa] text-[8px] font-bold tracking-[1.4px]"
      >
        {title}
      </Paragraph>
      <Box className="flex-row items-center gap-1.5">{children}</Box>
    </Box>
  );
}

export const OpticsPopoverContainer = React.memo(OpticsPopoverContainerImpl);
