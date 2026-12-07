import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useIsConnectionUnstable } from "@/services/network/connectionStatus.service";

interface UnstableConnectionBannerProps {
  visible?: boolean;
  message?: string;
  style?: any;
}

export const UnstableConnectionBanner: React.FC<UnstableConnectionBannerProps> = ({
  visible: overrideVisible,
  message = "Unstable Connection. Try a new location.",
  style,
}) => {
  const isAutoUnstable = useIsConnectionUnstable();
  const shouldShow = overrideVisible !== undefined ? overrideVisible : isAutoUnstable;

  const anim = useRef(new Animated.Value(shouldShow ? 1 : 0)).current;
  const iconBlinkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: shouldShow ? 1 : 0,
      duration: 280,
      useNativeDriver: false,
    }).start();
  }, [shouldShow]);

  useEffect(() => {
    let blinkLoop: Animated.CompositeAnimation | null = null;
    if (shouldShow) {
      blinkLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(iconBlinkAnim, {
            toValue: 1,
            duration: 750,
            useNativeDriver: true,
          }),
          Animated.timing(iconBlinkAnim, {
            toValue: 0,
            duration: 750,
            useNativeDriver: true,
          }),
        ])
      );
      blinkLoop.start();
    } else {
      iconBlinkAnim.setValue(0);
    }
    return () => {
      if (blinkLoop) {
        blinkLoop.stop();
      }
    };
  }, [shouldShow]);

  if (!shouldShow && (anim as any)._value === 0) {
    return null;
  }

  const maxHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 56],
  });

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-10, 0],
  });

  const iconOpacity = iconBlinkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          maxHeight,
          opacity: anim,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <View style={styles.pillContainer}>
        {/* Blinking Warning Icon Only */}
        <Animated.View style={{ opacity: iconOpacity }}>
          <Ionicons
            name="warning"
            size={16}
            color="#FF9A00"
            style={styles.icon}
          />
        </Animated.View>

        {/* Refined clean text */}
        <Text style={styles.text} numberOfLines={1}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    paddingHorizontal: 16,
    paddingTop: 3,
    paddingBottom: 5,
  },
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#181D24",
    borderRadius: 9999,
    paddingHorizontal: 15,
    paddingVertical: 8,
    maxWidth: "100%",
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 12.2,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
});

export default UnstableConnectionBanner;
