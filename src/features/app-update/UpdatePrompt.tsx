import { useEffect, useState } from "react";
import { Modal, Platform, Pressable, Text, View, useColorScheme, Dimensions } from "react-native";
import LottieView from "lottie-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import type { UpdateMessages } from "./updatePolicy";

const { width } = Dimensions.get("window");

const DEFAULT_TEXT: Required<UpdateMessages> = {
  softTitle: "New Version Available!",
  softMessage:
    "A new version of Polygon is ready with improved features, faster performance, and bug fixes.",
  forceTitle: "Update Required",
  forceMessage:
    "Your current app version is out of date and no longer supported. Please update to continue using Polygon.",
  updateButton: "Update Now",
  laterButton: "Update Later",
};

export interface UpdatePromptProps {
  visible: boolean;
  mode: "soft" | "force";
  installedVersion: string;
  latestVersion: string;
  messages?: UpdateMessages;
  onUpdate: () => void;
  onLater: () => void;
}

export function UpdatePrompt({
  visible,
  mode,
  installedVersion,
  latestVersion,
  messages,
  onUpdate,
  onLater,
}: UpdatePromptProps) {
  const isDark = useColorScheme() === "dark";
  const text = { ...DEFAULT_TEXT, ...messages };
  const isForce = mode === "force";
  const [allowBypass, setAllowBypass] = useState(false);

  useEffect(() => {
    if (!isForce || !visible) {
      setAllowBypass(false);
      return;
    }
    const timer = setTimeout(() => setAllowBypass(true), 10000);
    return () => clearTimeout(timer);
  }, [isForce, visible]);

  const cardBg = isDark ? "#1F242C" : "#FFFFFF";
  const primaryTextColor = isDark ? "#F9FAFB" : "#181A20";
  const secondaryTextColor = isDark ? "#9CA3AF" : "#64748B";
  const chipBg = isDark ? "#2B323D" : "#F8FAFC";
  const chipBorder = isDark ? "#3E4756" : "#E2E8F0";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={isForce && !allowBypass ? () => {} : onLater}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(10, 15, 26, 0.75)",
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 20,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: Math.min(width - 32, 380),
            borderRadius: 24,
            borderWidth: 1,
            paddingHorizontal: 24,
            paddingTop: 18,
            paddingBottom: 26,
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.25,
            shadowRadius: 18,
            elevation: 14,
            backgroundColor: cardBg,
            borderColor: isDark ? "#333B48" : "#F0F2F5",
          }}
        >
          {/* Lottie Animation Header */}
          <View
            style={{
              width: 105,
              height: 105,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 10,
            }}
          >
            <LottieView
              source={require("@/assets/json/app-update/new-update.json")}
              autoPlay
              loop
              style={{ width: "100%", height: "100%" }}
            />
          </View>

          {/* NEW RELEASE Tag / Badge */}
          <View style={{ marginBottom: 8 }}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: "800",
                letterSpacing: 0.8,
                paddingHorizontal: 12,
                paddingVertical: 3,
                borderRadius: 8,
                overflow: "hidden",
                color: "#FF9114",
                backgroundColor: "#FFF7EB",
              }}
            >
              NEW RELEASE
            </Text>
          </View>

          {/* Title & Description */}
          <View style={{ alignItems: "center", marginBottom: 14 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "800",
                textAlign: "center",
                letterSpacing: -0.2,
                marginBottom: 6,
                color: primaryTextColor,
              }}
            >
              {isForce ? text.forceTitle : text.softTitle}
            </Text>

            <Text
              style={{
                fontSize: 13.5,
                lineHeight: 19,
                textAlign: "center",
                paddingHorizontal: 6,
                color: secondaryTextColor,
              }}
            >
              {isForce ? text.forceMessage : text.softMessage}
            </Text>
          </View>

          {/* Version Transition Chip */}
          <View
            style={{
              width: "100%",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-around",
              borderWidth: 1,
              borderRadius: 14,
              paddingVertical: 10,
              paddingHorizontal: 16,
              marginBottom: 14,
              backgroundColor: chipBg,
              borderColor: chipBorder,
            }}
          >
            <View style={{ alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: "#94A3B8",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 2,
                }}
              >
                Current
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: secondaryTextColor,
                }}
              >
                v{installedVersion}
              </Text>
            </View>

            <View style={{ paddingHorizontal: 8 }}>
              <Ionicons name="arrow-forward" size={18} color="#FF9114" />
            </View>

            <View style={{ alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: "#94A3B8",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 2,
                }}
              >
                Latest
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "800",
                  color: "#FF9114",
                }}
              >
                v{latestVersion}
              </Text>
            </View>
          </View>

          {/* Feature Highlights */}
          <View
            style={{
              width: "100%",
              gap: 8,
              marginBottom: 18,
              paddingHorizontal: 4,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: "500",
                  color: secondaryTextColor,
                }}
              >
                Enhanced delivery workflow & speed
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: "500",
                  color: secondaryTextColor,
                }}
              >
                Important bug fixes & system improvements
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View
            style={{
              width: "100%",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 6,
            }}
          >
            {/* Primary Gradient Update Button */}
            <Pressable
              accessibilityRole="button"
              onPress={onUpdate}
              style={({ pressed }) => ({
                width: "100%",
                borderRadius: 9999,
                shadowColor: "#FFB700",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.35,
                shadowRadius: 10,
                elevation: 6,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <LinearGradient
                colors={["#000000", "#000000"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  width: "100%",
                  minHeight: 52,
                  borderRadius: 9999,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 20,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <FontAwesome5
                    name={Platform.OS === "ios" ? "app-store-ios" : "google-play"}
                    size={19}
                    color="#FFFFFF"
                  />
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: "#ffffff",
                      letterSpacing: 0.2,
                      textAlign: "center",
                    }}
                  >
                    {isForce ? "Update Now to Continue" : "Update Now"}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </View>
              </LinearGradient>
            </Pressable>

            {/* Clickable Underlined Update Later Text (Shown when not mandatory, or after 10s fallback) */}
            {(!isForce || allowBypass) && (
              <Pressable
                accessibilityRole="button"
                onPress={onLater}
                hitSlop={10}
                style={({ pressed }) => ({
                  marginTop: 20,
                  paddingVertical: 10,
                  paddingHorizontal: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.6 : 1,
                })}
                className="mt-4"
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: "#494A65",
                    textDecorationLine: "underline",
                    textAlign: "center",
                    letterSpacing: 0.2,
                  }}
                >
                  {text.laterButton}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}