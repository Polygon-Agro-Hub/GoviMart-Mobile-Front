import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Dimensions,
  Easing,
  StyleSheet,
  View,
} from "react-native";
import Svg, { Circle, G, Line } from "react-native-svg";

interface SnowFlakeConfig {
  id: number;
  startX: number;
  swayX: number;
  size: number;
  durationMs: number;
  delayMs: number;
  spinDir: number;
  opacity: number;
  isCrystal: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const FLAKE_COUNT = 22;

/**
 * Active throughout December up to and including December 30.
 * Returns false from December 31 onward (and for all other months).
 */
export const isGlobalSnowActive = (now: Date = new Date()): boolean =>
  now.getMonth() === 11 && now.getDate() <= 30;

const SnowFlakeGlyph: React.FC<{ size: number; isCrystal: boolean }> = ({
  size,
  isCrystal,
}) => {
  if (!isCrystal) {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16">
        <Circle cx="8" cy="8" r="6" fill="#BAE6FD" opacity={0.45} />
        <Circle cx="8" cy="8" r="4" fill="#7DD3FC" />
        <Circle cx="8" cy="8" r="2.2" fill="#FFFFFF" />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G stroke="#7DD3FC" strokeWidth={1.8} strokeLinecap="round">
        <Line x1="12" y1="2" x2="12" y2="22" />
        <Line x1="3.3" y1="7" x2="20.7" y2="17" />
        <Line x1="20.7" y1="7" x2="3.3" y2="17" />
        <Line x1="9.5" y1="4.5" x2="12" y2="7" />
        <Line x1="14.5" y1="4.5" x2="12" y2="7" />
        <Line x1="9.5" y1="19.5" x2="12" y2="17" />
        <Line x1="14.5" y1="19.5" x2="12" y2="17" />
      </G>
      <Circle cx="12" cy="12" r="2.4" fill="#E0F2FE" />
    </Svg>
  );
};

const GlobalSnowOverlay: React.FC = () => {
  const [active, setActive] = useState<boolean>(() => isGlobalSnowActive());

  useEffect(() => {
    const syncActive = () => {
      const next = isGlobalSnowActive();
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
  }, []);

  const flakes = useMemo<SnowFlakeConfig[]>(() => {
    return Array.from({ length: FLAKE_COUNT }, (_, idx) => ({
      id: idx,
      startX: ((idx * 59 + 14) % Math.max(120, SCREEN_WIDTH - 24)) + 8,
      swayX: (idx % 2 === 0 ? 1 : -1) * (14 + (idx % 4) * 8),
      size: idx % 3 === 0 ? 15 + (idx % 2) * 3 : 9 + (idx % 3) * 2,
      durationMs: 5600 + (idx % 5) * 950,
      delayMs: (idx % 8) * 650,
      spinDir: idx % 2 === 0 ? 1 : -1,
      opacity: 0.45 + (idx % 4) * 0.1,
      isCrystal: idx % 3 === 0,
    }));
  }, []);

  const progressAnims = useRef(
    flakes.map(() => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (!active) return;

    const loops = progressAnims.map((anim, idx) => {
      const cfg = flakes[idx];
      anim.setValue(0);
      return Animated.sequence([
        Animated.delay(cfg.delayMs),
        Animated.loop(
          Animated.timing(anim, {
            toValue: 1,
            duration: cfg.durationMs,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ),
      ]);
    });

    loops.forEach((l) => l.start());

    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [active, flakes, progressAnims]);

  if (!active) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 9999,
          elevation: 9999,
          overflow: "hidden",
        },
      ]}
    >
      {flakes.map((flake, idx) => {
        const anim = progressAnims[idx];
        const translateY = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [-28, SCREEN_HEIGHT + 28],
        });
        const translateX = anim.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [
            flake.startX,
            flake.startX + flake.swayX,
            flake.startX,
            flake.startX - flake.swayX,
            flake.startX,
          ],
        });
        const rotate = anim.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", `${360 * flake.spinDir}deg`],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 0.08, 0.9, 1],
          outputRange: [0, flake.opacity, flake.opacity, 0],
        });

        return (
          <Animated.View
            key={`global-snow-${flake.id}`}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              opacity,
              transform: [{ translateX }, { translateY }, { rotate }],
            }}
          >
            <SnowFlakeGlyph size={flake.size} isCrystal={flake.isCrystal} />
          </Animated.View>
        );
      })}
    </View>
  );
};

export default GlobalSnowOverlay;
