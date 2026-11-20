import Constants from "expo-constants";
import React, { type ComponentType } from "react";
import { Platform } from "react-native";

import { CameraStatusMessage } from "../../molecules/viewfinder-status/CameraStatusMessage";
import type { NativeFilterCameraProps } from "./NativeFilterCamera";

export const supportsLiveFilters =
  Platform.OS !== "web" && Constants.executionEnvironment !== "storeClient";

const NativeCamera: ComponentType<NativeFilterCameraProps> | null =
  supportsLiveFilters
    ? (
        require("./NativeFilterCamera") as {
          NativeFilterCamera: ComponentType<NativeFilterCameraProps>;
        }
      ).NativeFilterCamera
    : null;

export type FilterCameraProps = NativeFilterCameraProps;

export function FilterCamera(props: FilterCameraProps) {
  if (NativeCamera) return <NativeCamera {...props} />;
  return (
    <CameraStatusMessage
      message={
        Platform.OS === "web"
          ? "Abre la app en Android o iOS para usar la cámara."
          : "Abre la versión de desarrollo instalada para usar la cámara."
      }
    />
  );
}
