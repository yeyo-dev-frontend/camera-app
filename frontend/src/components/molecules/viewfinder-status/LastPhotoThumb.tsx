import React from "react";

import { GLOW_SHADOWS } from "../../../constants/shadows";
import type { CapturedPhotoInfo } from "../../../types/camera";
import { Box, Btn, Img, Paragraph } from "../../atoms";

export interface LastPhotoThumbProps {
  readonly lastPhoto: CapturedPhotoInfo | null;
  readonly isRecording: boolean;
  readonly onOpenPhotoPreview: () => void;
}

function LastPhotoThumbImpl({
  lastPhoto,
  isRecording,
  onOpenPhotoPreview,
}: LastPhotoThumbProps) {
  if (!lastPhoto?.uri || isRecording) return null;

  return (
    <Btn
      activeOpacity={0.85}
      onPress={onOpenPhotoPreview}
      accessibilityLabel="Ver última foto capturada"
      style={GLOW_SHADOWS.thumb}
      className="absolute top-[58px] left-[20px] w-[46px] h-[58px] rounded-[2px] overflow-hidden bg-obsidian-950 border border-crimson-500/80"
    >
      <Img
        source={{ uri: lastPhoto.uri }}
        className="w-full h-full"
        resizeMode="cover"
      />
      <Box className="absolute bottom-0 left-0 right-0 bg-black/75 py-[1.5px] items-center">
        <Paragraph
          numberOfLines={1}
          className="text-bone-100 text-[6.5px] font-extrabold tracking-[0.7px]"
        >
          EVIDENCIA
        </Paragraph>
      </Box>
    </Btn>
  );
}

export const LastPhotoThumb = React.memo(LastPhotoThumbImpl);
