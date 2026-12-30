import React, { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import {
  NEW_YEAR_DECORATION_TYPE,
  NewYearDecorationType,
  isNewYearDecorationActive,
} from "@/constants/seasonalDecoration";
import ColorfulConfettiDecoration from "./decorations/ColorfulConfettiDecoration";

export interface GlobalNewYearOverlayProps {
  /** Optional override; defaults to `NEW_YEAR_DECORATION_TYPE` from config. */
  variant?: NewYearDecorationType;
}

/**
 * Root-level New Year decoration overlay covering the entire app.
 * Automatically active from Dec 31 through Jan 10 (comment out `<GlobalNewYearOverlay />` in App.tsx to disable)
 * without blocking user touches (`pointerEvents="none"`).
 */
const GlobalNewYearOverlay: React.FC<GlobalNewYearOverlayProps> = ({
  variant = NEW_YEAR_DECORATION_TYPE,
}) => {
  const [active, setActive] = useState<boolean>(() =>
    variant !== "none" && isNewYearDecorationActive(),
  );

  useEffect(() => {
    const syncActive = () => {
      const next = variant !== "none" && isNewYearDecorationActive();
      setActive((prev) => (prev === next ? prev : next));
    };

    syncActive();
    const interval = setInterval(syncActive, 60 * 1000);
    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncActive();
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [variant]);

  if (!active || variant === "none") {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 9998,
          elevation: 9998,
          overflow: "hidden",
        },
      ]}
    >
      <ColorfulConfettiDecoration />
    </View>
  );
};

export default GlobalNewYearOverlay;
