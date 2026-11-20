import "./global.css";
import "./src/config/nativewindInterop";

import React from "react";
import type { ViewStyle } from "react-native";
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";

import { Box } from "./src/components/atoms";
import { DarkCameraScreen } from "./src/screens/camera/DarkCameraScreen";

const ROOT_STYLE: ViewStyle = { flex: 1, backgroundColor: "#000000" };

export default function App() {
  return (
    <Box className="flex-1 bg-obsidian-950" style={ROOT_STYLE}>
      <SafeAreaProvider
        initialMetrics={initialWindowMetrics}
        style={ROOT_STYLE}
      >
        <DarkCameraScreen />
      </SafeAreaProvider>
    </Box>
  );
}
