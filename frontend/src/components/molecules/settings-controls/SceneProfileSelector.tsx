import React from "react";

import type { SceneProfile } from "../../../types/camera";
import { Box, Btn, Paragraph } from "../../atoms";

export interface SceneProfileSelectorProps {
  readonly profiles?: SceneProfile[];
  readonly activeProfileId: string;
  readonly onSelectProfile: (profileId: string) => void;
}

function SceneProfileSelectorImpl({
  profiles = [],
  activeProfileId,
  onSelectProfile,
}: SceneProfileSelectorProps) {
  if (!profiles.length) return null;
  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  return (
    <Box className="mb-4">
      <Paragraph className="text-[#9e9ea8] text-[11px] font-bold tracking-[1.4px] mb-2">
        ATMÓSFERA
      </Paragraph>
      <Box className="flex-row flex-wrap gap-1.5">
        {profiles.map((profile) => {
          const active = profile.id === activeProfileId;
          return (
            <Btn
              key={profile.id}
              onPress={() => onSelectProfile(profile.id)}
              accessibilityRole="button"
              accessibilityLabel={`Escena ${profile.label}`}
              accessibilityState={{ selected: active }}
              className={`px-3 min-h-[44px] justify-center rounded-[3px] border ${
                active
                  ? "bg-[#8c0e0e]/50 border-crimson-500"
                  : "bg-obsidian-800 border-white/[0.08]"
              }`}
            >
              <Paragraph
                className={`text-[10px] font-bold tracking-[1.1px] ${
                  active ? "text-bone-100" : "text-[#8e9099]"
                }`}
              >
                {profile.label}
              </Paragraph>
            </Btn>
          );
        })}
      </Box>
      {activeProfile?.description && (
        <Paragraph className="text-[#73737d] text-[10px] mt-1.5">
          {activeProfile.description}
        </Paragraph>
      )}
    </Box>
  );
}

export const SceneProfileSelector = React.memo(SceneProfileSelectorImpl);
