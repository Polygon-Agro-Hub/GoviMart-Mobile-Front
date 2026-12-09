import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types/types";
import { environment } from "@/environment/environment";
import apiClient from "@/services/config-service/axio-config";
import {
  networkSimulator,
  NETWORK_PROFILES,
  NetworkProfileId,
} from "@/services/network/networkSimulator.service";
import UnstableConnectionBanner from "@/component/common/UnstableConnectionBanner";
import connectionStatusService, { useIsConnectionUnstable } from "@/services/network/connectionStatus.service";

type DeveloperScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "Developer"
>;

interface DeveloperScreenProps {
  navigation: DeveloperScreenNavigationProp;
}

const DeveloperScreen: React.FC<DeveloperScreenProps> = ({ navigation }) => {
  const [currentProfile, setCurrentProfile] = useState(
    networkSimulator.getCurrentProfile()
  );
  const [activeRequests, setActiveRequests] = useState(
    networkSimulator.getActiveRequestsCount()
  );
  const [testingRequest, setTestingRequest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const isUnstable = useIsConnectionUnstable();

  // Animated progress bar
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubscribe = networkSimulator.subscribe(() => {
      setCurrentProfile(networkSimulator.getCurrentProfile());
      setActiveRequests(networkSimulator.getActiveRequestsCount());
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (activeRequests > 0 || testingRequest) {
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
  }, [activeRequests, testingRequest, currentProfile.delayMs]);

  const selectProfile = (id: NetworkProfileId) => {
    networkSimulator.setProfile(id);
    setTestResult(null);
  };

  const runTestRequest = async () => {
    setTestingRequest(true);
    setTestResult(null);
    const startTime = Date.now();
    try {
      const res = await apiClient.get("marketplace/public-categories");
      const elapsed = Date.now() - startTime;
      setTestResult(`Success! Completed in ${elapsed} ms (HTTP ${res.status})`);
    } catch (err: any) {
      const elapsed = Date.now() - startTime;
      const msg = err?.message || "Request failed";
      setTestResult(`Failed after ${elapsed} ms: ${msg}`);
    } finally {
      setTestingRequest(false);
    }
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const cardStyle = {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  } as const;

  const isSuccess = !!testResult && testResult.startsWith("Success");

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      {/* Header */}
      <View
        style={{
          height: 56,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          backgroundColor: "#FFFFFF",
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: "700", color: "#111827" }}>
          Developer Settings
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Unstable Connection Banner - Live Test Preview */}
      <UnstableConnectionBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      >
        {/* Unstable Connection Banner Tester Card */}
        <View style={cardStyle}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <Ionicons name="warning-outline" size={18} color="#FF9A00" />
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#111827" }}>
              Unstable Connection Alert
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12,
              color: "#6B7280",
              lineHeight: 18,
              marginBottom: 14,
            }}
          >
            This banner automatically displays right below the CustomHeader across all screens whenever network connectivity is slow (2G / Slow 3G), offline, or experiencing latency/timeouts.
          </Text>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: "#F3F4F6",
            }}
          >
            <Text style={{ fontSize: 13, color: "#6B7280" }}>Banner Status:</Text>
            <View
              style={{
                backgroundColor: isUnstable ? "#FEE2E2" : "#D1FAE5",
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: isUnstable ? "#DC2626" : "#065F46",
                }}
              >
                {isUnstable ? "UNSTABLE (VISIBLE)" : "NORMAL (HIDDEN)"}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => connectionStatusService.setForcedUnstable(true)}
              style={{
                height: 46,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                flex: 1,
                backgroundColor: "#181D24",
                paddingVertical: 10,
              }}
            >
              <Ionicons name="eye-outline" size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                Force Show
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => connectionStatusService.setForcedUnstable(false)}
              style={{
                height: 46,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                flex: 1,
                backgroundColor: "#64748B",
                paddingVertical: 10,
              }}
            >
              <Ionicons name="eye-off-outline" size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                Force Hide
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => connectionStatusService.setForcedUnstable(null)}
              style={{
                height: 46,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                flex: 1,
                backgroundColor: "#0284C7",
                paddingVertical: 10,
              }}
            >
              <Ionicons name="refresh-outline" size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                Auto Mode
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Environment Info Card */}
        <View style={cardStyle}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <Ionicons name="server-outline" size={18} color="#000000" />
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#111827" }}>
              Environment Info
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: "#F3F4F6",
            }}
          >
            <Text style={{ fontSize: 13, color: "#6B7280" }}>Developer Mode:</Text>
            <View
              style={{
                backgroundColor: "#D1FAE5",
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#065F46" }}>
                {environment.isDeveloper ? "ACTIVE (true)" : "INACTIVE (false)"}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: "#F3F4F6",
            }}
          >
            <Text style={{ fontSize: 13, color: "#6B7280" }}>API Base URL:</Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: "#111827",
                maxWidth: "60%",
              }}
              numberOfLines={1}
            >
              {environment.API_BASE_URL}
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: "#F3F4F6",
            }}
          >
            <Text style={{ fontSize: 13, color: "#6B7280" }}>Simulator Hook:</Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: "#111827",
                maxWidth: "60%",
              }}
            >
              {networkSimulator.isEnabled()
                ? "Active (Simulating speeds)"
                : "Inactive (Full high speed)"}
            </Text>
          </View>
        </View>

        {/* Network Speed Controller Section */}
        <View style={cardStyle}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <Ionicons name="speedometer-outline" size={18} color="#000000" />
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#111827" }}>
              Global Network Speed
            </Text>
          </View>

          <Text
            style={{
              fontSize: 12,
              color: "#6B7280",
              lineHeight: 18,
              marginBottom: 14,
            }}
          >
            Select a network profile below. The delay and failure rate will be
            applied globally to all API requests across the entire app.
          </Text>

          {/* Speed Presets List */}
          {(Object.keys(NETWORK_PROFILES) as NetworkProfileId[]).map((key) => {
            const profile = NETWORK_PROFILES[key];
            const isSelected = currentProfile.id === key;

            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.8}
                onPress={() => selectProfile(key)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  marginBottom: 10,
                  borderColor: isSelected ? "#000000" : "#E5E7EB",
                  backgroundColor: isSelected ? "#F9FAFB" : "#FAFAFA",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      borderWidth: 2,
                      alignItems: "center",
                      justifyContent: "center",
                      borderColor: isSelected ? "#000000" : "#9CA3AF",
                    }}
                  >
                    {isSelected && (
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: "#000000",
                        }}
                      />
                    )}
                  </View>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: isSelected ? "700" : "600",
                        color: isSelected ? "#000000" : "#374151",
                      }}
                    >
                      {profile.label}
                    </Text>
                    <Text style={{ fontSize: 11, color: "#6B7280", marginTop: 2 }}>
                      {profile.description}
                    </Text>
                  </View>
                </View>

                {isSelected && (
                  <View
                    style={{
                      backgroundColor: "#111827",
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                    }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "700" }}>
                      Active
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* Live Progress Bar Section */}
          <View
            style={{
              marginTop: 10,
              marginBottom: 16,
              padding: 12,
              backgroundColor: "#F9FAFB",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "#E5E7EB",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: "#4B5563" }}>
                Network Activity:{" "}
                <Text style={{ fontWeight: "700", color: "#111827" }}>
                  {activeRequests > 0 || testingRequest
                    ? `Active (${activeRequests + (testingRequest ? 1 : 0)} in-flight)`
                    : "Idle"}
                </Text>
              </Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: "#6B7280" }}>
                Delay: {currentProfile.delayMs} ms
              </Text>
            </View>

            <View
              style={{
                height: 4,
                backgroundColor: "#E5E7EB",
                borderRadius: 2,
                overflow: "hidden",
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
                  opacity: activeRequests > 0 || testingRequest ? 1 : 0,
                }}
              />
            </View>
          </View>

          {/* Test Request Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={testingRequest}
            onPress={runTestRequest}
            style={{
              height: 46,
              backgroundColor: "#000000",
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: testingRequest ? 0.6 : 1,
            }}
          >
            {testingRequest ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Ionicons name="play-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "700" }}>
              {testingRequest ? "Testing Request..." : "Send Test API Request"}
            </Text>
          </TouchableOpacity>

          {testResult && (
            <View
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                backgroundColor: isSuccess ? "#ECFDF5" : "#FEF2F2",
                borderColor: isSuccess ? "#A7F3D0" : "#FECACA",
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 18,
                  fontWeight: "600",
                  color: isSuccess ? "#065F46" : "#991B1B",
                }}
              >
                {testResult}
              </Text>
            </View>
          )}
        </View>

        {/* Quick Instructions */}
        <View
          style={{
            backgroundColor: "#F3F4F6",
            borderRadius: 14,
            padding: 14,
            borderWidth: 1,
            borderColor: "#E5E7EB",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: "#374151",
              marginBottom: 4,
            }}
          >
            How to toggle Developer Mode:
          </Text>
          <Text style={{ fontSize: 11, color: "#6B7280", lineHeight: 16 }}>
            To show or hide this Developer screen and the button in Profile, open{" "}
            <Text style={{ fontWeight: "700" }}>src/environment/environment.ts</Text>{" "}
            and set <Text style={{ fontWeight: "700" }}>isDeveloper: true</Text>{" "}
            or <Text style={{ fontWeight: "700" }}>false</Text>.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default DeveloperScreen;