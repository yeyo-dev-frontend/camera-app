import * as Haptics from "expo-haptics";

export interface HapticsServiceContract {
  selection(): void;
  lightImpact(): void;
  mediumImpact(): void;
  heavyImpact(): void;
}

export const hapticsService: HapticsServiceContract = {
  selection() {
    Haptics.selectionAsync().catch(() => {});
  },
  lightImpact() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  mediumImpact() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  heavyImpact() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  },
};
