import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

export interface LoopingParticleTiming {
  durationMs: number;
  delayMs: number;
}

/**
 * Creates and runs native-driver linear looping `Animated.Value`s for particle overlays.
 */
export function useLoopingProgress(
  configs: readonly LoopingParticleTiming[],
): Animated.Value[] {
  const animsRef = useRef<Animated.Value[]>([]);
  if (animsRef.current.length !== configs.length) {
    animsRef.current = configs.map(() => new Animated.Value(0));
  }

  useEffect(() => {
    const anims = animsRef.current;
    const loops = anims.map((anim, idx) => {
      const cfg = configs[idx];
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

    loops.forEach((loop) => loop.start());
    return () => {
      loops.forEach((loop) => loop.stop());
    };
  }, [configs]);

  return animsRef.current;
}
