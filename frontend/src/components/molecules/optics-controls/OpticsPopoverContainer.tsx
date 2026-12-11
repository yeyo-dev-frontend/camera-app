import React, { type ReactNode } from "react";

import { GLOW_SHADOWS, MONO_FONT_STYLE } from "../../../constants/shadows";
import { Box, CornerMarks, Paragraph } from "../../atoms";

const TEXT_SHADOW = {
  textShadowColor: "rgba(0,0,0,0.9)",
  textShadowRadius: 4,
  textShadowOffset: { width: 0, height: 1 },
};

export interface OpticsPopoverContainerProps {
  readonly title: string;
  readonly children: ReactNode;
  /** No panel background or frame: only the controls float over the feed. */
  readonly transparent?: boolean;
}

function OpticsPopoverContainerImpl({
  title,
  children,
  transparent = false,
}: OpticsPopoverContainerProps) {
  return (
    <Box
      style={transparent ? undefined : GLOW_SHADOWS.thumb}
      className={`mt-1.5 px-2.5 py-2 items-end gap-1.5 ${
        transparent ? "" : "bg-[#080102]/85"
      }`}
    >
      <Paragraph
        style={[MONO_FONT_STYLE, transparent && TEXT_SHADOW]}
        className="text-[#d4d4d8] text-[8px] font-bold tracking-[1.4px]"
      >
        {title}
      </Paragraph>
      <Box className="flex-row items-center gap-1.5">{children}</Box>
      {!transparent && <CornerMarks fourCorners active size={10} />}
    </Box>
  );
}

export const OpticsPopoverContainer = React.memo(OpticsPopoverContainerImpl);
