import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  networkSimulator,
  NETWORK_PROFILES,
  NetworkProfileId,
  ENABLE_NETWORK_SIMULATOR,
} from "@/services/network/networkSimulator.service";

const NetworkSpeedControlBar: React.FC = () => {
  if (!ENABLE_NETWORK_SIMULATOR) return null;

  const [currentProfile, setCurrentProfile] = useState(
    networkSimulator.getCurrentProfile()
  );
  const [activeRequests, setActiveRequests] = useState(
    networkSimulator.getActiveRequestsCount()
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubscribe = networkSimulator.subscribe(() => {
      setCurrentProfile(networkSimulator.getCurrentProfile());
      setActiveRequests(networkSimulator.getActiveRequestsCount());
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (activeRequests > 0) {
      progressAnim.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(progressAnim, {
            toValue: 1,
            duration: Math.max(1000, currentProfile.delayMs || 1000),
            useNativeDriver: false,
          }),
          Animated.timing(progressAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [activeRequests, currentProfile.delayMs]);

  const selectProfile = (id: NetworkProfileId) => {
    networkSimulator.setProfile(id);
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  if (isCollapsed) {
    return (
      <View
        style={{
          alignItems: "flex-end",
          marginHorizontal: 16,
          marginTop: 4,
          marginBottom: 4,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#FFFFFF",
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: "#E5E7EB",
            shadowColor: "#000",
            shadowOpacity: 0.04,
            shadowRadius: 3,
            elevation: 2,
            gap: 6,
          }}
          onPress={() => setIsCollapsed(false)}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                currentProfile.id === "normal"
                  ? "#10B981"
                  : currentProfile.id === "offline"
                    ? "#EF4444"
                    : "#F59E0B",
            }}
          />
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: "#374151",
            }}
          >
            Net: {currentProfile.shortLabel}
          </Text>
          {activeRequests > 0 && (
            <View
              style={{
                backgroundColor: "#F59E0B",
                borderRadius: 10,
                paddingHorizontal: 5,
                paddingVertical: 1,
              }}
            >
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "700",
                  color: "#FFFFFF",
                }}
              >
                {activeRequests}
              </Text>
            </View>
          )}
          <Ionicons
            name="chevron-down"
            size={14}
            color="#6B7280"
            style={{ marginLeft: 4 }}
          />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 8,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 10,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      {/* Header Row */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                currentProfile.id === "normal"
                  ? "#10B981"
                  : currentProfile.id === "offline"
                    ? "#EF4444"
                    : "#F59E0B",
            }}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: "#111827",
            }}
          >
            Network Speed Control
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: "#9CA3AF",
            }}
          >
            (Global Simulation)
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setIsCollapsed(true)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 2,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 6,
            backgroundColor: "#F3F4F6",
          }}
          activeOpacity={0.7}
        >
          <Text
            style={{
              fontSize: 11,
              color: "#4B5563",
              fontWeight: "600",
            }}
          >
            Hide
          </Text>
          <Ionicons name="chevron-up" size={14} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Speed Profile Selector Buttons */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          flexDirection: "row",
          gap: 6,
          paddingVertical: 2,
        }}
      >
        {(Object.keys(NETWORK_PROFILES) as NetworkProfileId[]).map((key) => {
          const profile = NETWORK_PROFILES[key];
          const isSelected = currentProfile.id === key;
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.8}
              onPress={() => selectProfile(key)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: isSelected ? "#111827" : "#F3F4F6",
                borderWidth: 1,
                borderColor: isSelected ? "#111827" : "#E5E7EB",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: isSelected ? "#FFFFFF" : "#4B5563",
                }}
              >
                {profile.shortLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Description & Status Text */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 6,
          marginBottom: 4,
        }}
      >
        <Text
          style={{
            fontSize: 10,
            color: "#6B7280",
            flex: 1,
          }}
          numberOfLines={1}
        >
          {currentProfile.description}
        </Text>
        {activeRequests > 0 ? (
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: "#D97706",
              marginLeft: 6,
            }}
          >
            Active: {activeRequests} call{activeRequests > 1 ? "s" : ""}
          </Text>
        ) : (
          <Text
            style={{
              fontSize: 10,
              color: "#9CA3AF",
              marginLeft: 6,
            }}
          >
            Idle
          </Text>
        )}
      </View>

      {/* Live Animated Progress Bar */}
      <View
        style={{
          height: 3,
          backgroundColor: "#F3F4F6",
          borderRadius: 2,
          overflow: "hidden",
          marginTop: 2,
        }}
      >
        <Animated.View
          style={{
            height: "100%",
            borderRadius: 2,
            width: progressWidth,
            backgroundColor:
              currentProfile.id === "normal"
                ? "#10B981"
                : currentProfile.id === "offline"
                  ? "#EF4444"
                  : "#F59E0B",
            opacity: activeRequests > 0 ? 1 : 0,
          }}
        />
      </View>
    </View>
  );
};

export default NetworkSpeedControlBar;