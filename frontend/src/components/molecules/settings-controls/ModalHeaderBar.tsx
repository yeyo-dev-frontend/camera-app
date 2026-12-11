import React from "react";

import { Box, Btn, CornerMarks, Paragraph, Title } from "../../atoms";

export interface ModalHeaderBarProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly showDot?: boolean;
}

function ModalHeaderBarImpl({
  title,
  onClose,
  showDot = false,
}: ModalHeaderBarProps) {
  return (
    <Box className="flex-row items-center justify-between">
      <Box className="flex-row items-center">
        {showDot && (
          <Box className="w-2 h-2 rounded-[3px] bg-crimson-500 mr-2" />
        )}
        <Title className="text-[#ffe4e4] text-xs font-extrabold tracking-[1.8px]">
          {title}
        </Title>
      </Box>
      <Btn
        onPress={onClose}
        accessibilityLabel="Cerrar ventana"
        className="w-[36px] h-[36px] bg-[#ff1e1e]/15 items-center justify-center"
      >
        <CornerMarks active size={7} />
        <Paragraph className="text-[#ffdada] text-[13px] font-bold">
          ✕
        </Paragraph>
      </Btn>
    </Box>
  );
}

export const ModalHeaderBar = React.memo(ModalHeaderBarImpl);
