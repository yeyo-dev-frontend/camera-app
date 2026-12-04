import React from "react";

import { MONO_FONT_STYLE } from "../../../constants/shadows";
import { Box, Btn, Img, Paragraph } from "../../atoms";
import { BloodButton } from "../blood-button/BloodButton";

export interface HorrorCardPreviewViewProps {
  readonly cardUri: string;
  readonly sharing: boolean;
  readonly saving: boolean;
  readonly onBack: () => void;
  readonly onSave: () => void;
  readonly onShare: () => void;
}

function HorrorCardPreviewViewImpl({
  cardUri,
  sharing,
  saving,
  onBack,
  onSave,
  onShare,
}: HorrorCardPreviewViewProps) {
  return (
    <Box className="w-full bg-obsidian-950">
      <Box className="w-full aspect-[1080/1560] max-h-[470px] bg-black items-center justify-center p-2">
        <Img
          source={{ uri: cardUri }}
          className="w-full h-full"
          resizeMode="contain"
        />
      </Box>

      <Box className="px-4 py-3 border-t border-crimson-500/45 gap-2">
        <BloodButton
          bloodVariant="corner"
          disabled={sharing}
          onPress={onShare}
          accessibilityLabel="Compartir tarjeta de horror con texto"
          className="w-full py-2.5 px-4 rounded-[3px] border border-crimson-500 bg-[#2a060b] items-center justify-center"
        >
          <Paragraph
            style={MONO_FONT_STYLE}
            className="text-[#fff3ec] text-[10px] font-bold tracking-[1.4px]"
          >
            {sharing ? "ABRIENDO COMPARTIR..." : "COMPARTIR TARJETA + TEXTO"}
          </Paragraph>
        </BloodButton>

        <Box className="flex-row items-center gap-2">
          <Btn
            onPress={onBack}
            disabled={sharing || saving}
            accessibilityLabel="Volver al reporte"
            className="flex-1 py-2 px-3 rounded-[3px] border border-white/15 bg-obsidian-900 items-center"
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#a1a1aa] text-[9.5px] font-bold tracking-[1.1px]"
            >
              VOLVER
            </Paragraph>
          </Btn>
          <Btn
            onPress={onSave}
            disabled={sharing || saving}
            accessibilityLabel="Guardar tarjeta en galería"
            className="flex-1 py-2 px-3 rounded-[3px] border border-crimson-500/45 bg-[#160508] items-center"
          >
            <Paragraph
              style={MONO_FONT_STYLE}
              className="text-[#fecaca] text-[9.5px] font-bold tracking-[1.1px]"
            >
              {saving ? "GUARDANDO..." : "GUARDAR TARJETA"}
            </Paragraph>
          </Btn>
        </Box>
      </Box>
    </Box>
  );
}

export const HorrorCardPreviewView = React.memo(HorrorCardPreviewViewImpl);
