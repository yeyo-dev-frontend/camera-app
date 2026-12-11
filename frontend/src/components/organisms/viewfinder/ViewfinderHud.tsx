import React from "react";

import { Box } from "../../atoms";
import { HudCenterReticle } from "../../molecules/hud-guides/HudCenterReticle";
import { HudCornerBracket } from "../../molecules/hud-guides/HudCornerBracket";

export interface ViewfinderHudProps {
  readonly showGuides?: boolean;
}

function ViewfinderHudImpl({ showGuides = true }: ViewfinderHudProps) {
  if (!showGuides) return null;

  return (
    <Box className="absolute inset-0" pointerEvents="none">
      <HudCornerBracket position="tl" className="top-[7px] left-[7px]" />
      <HudCornerBracket position="tr" className="top-[7px] right-[7px]" />
      <HudCornerBracket position="bl" className="bottom-[7px] left-[7px]" />
      <HudCornerBracket position="br" className="bottom-[7px] right-[7px]" />
      <HudCenterReticle />
    </Box>
  );
}

export const ViewfinderHud = React.memo(ViewfinderHudImpl);
