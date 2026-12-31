import React, { useMemo } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { useLoopingProgress } from "./useLoopingProgress";

interface ConfettiPieceConfig {
  id: number;
  startX: number;
  swayX: number;
  width: number;
  height: number;
  durationMs: number;
  delayMs: number;
  spinDir: number;
  opacity: number;
  color: string;
}

export interface ColorfulConfettiDecorationProps {
  /** Number of simultaneously animated multicolored confetti chips (default: 44). */
  count?: number;
}

const CONFETTI_COLORS: readonly string[] = [
  "#FFE600", // Bright Yellow
  "#00A8E8", // Cyan Blue
  "#E84A27", // Coral Red
  "#86BF84", // Sage Green
  "#7298D4", // Periwinkle Blue
  "#EC7FB0", // Soft Pink
  "#D8B4FE", // Pastel Lavender
  "#BFDDF7", // Pale Sky Blue
];

/**
 * Whole-app falling minimal multicolored confetti chips overlay.
 * Non-interactive (`pointerEvents="none"`) so UI touches pass straight through.
 */
const ColorfulConfettiDecoration: React.FC<
  ColorfulConfettiDecorationProps
> = ({ count = 44 }) => {
  const { width, height } = useWindowDimensions();
  const screenWidth = Math.max(width, 320);
  const screenHeight = Math.max(height, 640);

  const pieces = useMemo<ConfettiPieceConfig[]>(() => {
    return Array.from({ length: count }, (_, idx) => {
      const sizeTier = idx % 4;
      const w = sizeTier === 0 ? 4 : sizeTier === 1 ? 6 : sizeTier === 2 ? 8 : 5;
      const h = sizeTier === 0 ? 4 : sizeTier === 1 ? 7 : sizeTier === 2 ? 9 : 8;
      return {
        id: idx,
        startX: ((idx * 43 + 9) % Math.max(120, screenWidth - 20)) + 6,
        swayX: (idx % 2 === 0 ? 1 : -1) * (10 + (idx % 3) * 6),
        width: w,
        height: h,
        durationMs: 5600 + (idx % 6) * 800,
        delayMs: (idx % 14) * 420,
        spinDir: idx % 2 === 0 ? 1 : -1,
        opacity: 0.65 + (idx % 3) * 0.1,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      };
    });
  }, [count, screenWidth]);

  const progressAnims = useLoopingProgress(pieces);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.container]}>
      {pieces.map((piece, idx) => {
        const anim = progressAnims[idx];
        const translateY = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [-24, screenHeight + 24],
        });
        const translateX = anim.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [
            piece.startX,
            piece.startX + piece.swayX,
            piece.startX,
            piece.startX - piece.swayX,
            piece.startX,
          ],
        });
        const rotate = anim.interpolate({
          inputRange: [0, 1],
          outputRange: ["0deg", `${360 * piece.spinDir}deg`],
        });
        const scaleX = anim.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [1, 0.45, -0.85, 0.45, 1],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 0.08, 0.9, 1],
          outputRange: [0, piece.opacity, piece.opacity, 0],
        });

        return (
          <Animated.View
            key={`newyear-confetti-${piece.id}`}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: piece.width,
              height: piece.height,
              borderRadius: 1,
              backgroundColor: piece.color,
              opacity,
              transform: [
                { translateX },
                { translateY },
                { rotate },
                { scaleX },
              ],
            }}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
});

export default ColorfulConfettiDecoration;
