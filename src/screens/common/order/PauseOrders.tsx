import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "@/types/types";

type PauseOrdersNavigationProp = StackNavigationProp<
  RootStackParamList,
  "PauseOrders"
>;

interface Props {
  navigation: PauseOrdersNavigationProp;
}

// TODO: replace with data from your store / API.
// Include one extra date so the "next order" can be shown when all 4 are paused.
const DELIVERY_DATES = [
  "23rd December 2026",
  "30th December 2026",
  "6th January 2027",
  "13th January 2027",
  "20th January 2027",
];
const VALID_UNTIL = "14th December 2027";
const MAX_PAUSE = 4;
const CONFIRM_WORD = "PAUSE";

// TODO: replace with your real API call.
const pauseOrders = async (_dates: string[]): Promise<void> => {
  throw new Error("Pause orders API is not connected yet.");
};

const PauseOrders: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [pauseCount, setPauseCount] = useState(0);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);

  const canSubmit =
    pauseCount > 0 && confirmText.trim() === CONFIRM_WORD && !loading;
  const nextDate = DELIVERY_DATES[pauseCount];

  // Choosing a date pauses every order up to it. Tapping it again clears.
  const selectUntil = (index: number) =>
    setPauseCount((count) => (count === index + 1 ? 0 : index + 1));

  const handlePause = async () => {
    setLoading(true);
    try {
      await pauseOrders(DELIVERY_DATES.slice(0, pauseCount));
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        "Couldn't pause orders",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
    >
      <View style={[{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12 }, { paddingTop: insets.top + 12 }]}>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "600", color: "#111827" }}>Pause Upcoming Orders</Text>
        <TouchableOpacity
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#F2F2F6", alignItems: "center", justifyContent: "center" }}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={22} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          { paddingHorizontal: 16 },
          { paddingBottom: insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: "row", gap: 8, padding: 12, borderRadius: 10, backgroundColor: "#F2F2F6" }}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color="#111827"
          />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 13, lineHeight: 18, color: "#4B4B63" }}>
              <Text style={{ fontWeight: "700", color: "#111827" }}>
                Your subscription valid until:{"\n"}
                {VALID_UNTIL}.
              </Text>
              {"\n"}You can pause a maximum of{" "}
              <Text style={{ fontWeight: "700", color: "#111827" }}>{MAX_PAUSE} upcoming orders</Text>.
              Please note that this action is permanent and cannot be undone.
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 18, color: "#4B4B63" }}>
              Orders that are already{" "}
              <Text style={{ fontWeight: "700", color: "#111827" }}>under processing</Text> or confirmed for
              delivery cannot be paused.
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 18, color: "#4B4B63" }}>
              <Text style={{ fontWeight: "700", color: "#111827" }}>Please Note:</Text> For paused orders,
              the amount you've already paid will be refunded to your{" "}
              <Text style={{ fontWeight: "700", color: "#111827" }}>Polygon Wallet</Text> at 7:00 AM on the
              day after your subscription ends.
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: "600", color: "#111827", marginTop: 16, marginBottom: 8 }}>
          Until which delivery date would you like to pause your orders?
        </Text>

        {DELIVERY_DATES.slice(0, MAX_PAUSE).map((date, index) => {
          const selected = index < pauseCount;
          return (
            <TouchableOpacity
              key={date}
              style={[{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 14, marginBottom: 6, borderRadius: 22, borderWidth: 2, borderColor: "#EAECF2" }, selected && { borderColor: "#000000" }]}
              onPress={() => selectUntil(index)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
            >
              <Ionicons
                name={selected ? "checkmark-circle" : "ellipse-outline"}
                size={18}
                color={selected ? "#000000" : "#6B7280"}
              />
              <Text style={[{ fontSize: 14, color: "#111827" }, selected && { fontWeight: "700", color: "#111827" }]}>
                {date}
              </Text>
            </TouchableOpacity>
          );
        })}

        {pauseCount > 0 && (
          <View style={{ marginTop: 6, padding: 10, borderRadius: 8, backgroundColor: "#FFF5E9" }}>
            <Text style={{ fontSize: 13, lineHeight: 18, color: "#111827" }}>
              You will get your next order on{" "}
              <Text style={{ fontWeight: "700", color: "#111827" }}>{nextDate}</Text>; if you pause your
              deliveries for this period.
            </Text>
          </View>
        )}

        <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: "600", color: "#111827", marginTop: 16, marginBottom: 8 }}>Type "{CONFIRM_WORD}" to confirm</Text>
        <TextInput
          style={[{ height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: "#E2E5EC", fontSize: 14, color: "#111827" }, confirmText.length > 0 && { color: "#A3232D", fontWeight: "700" }]}
          value={confirmText}
          onChangeText={setConfirmText}
          placeholder={CONFIRM_WORD}
          placeholderTextColor="#6B7280"
          autoCapitalize="characters"
          autoCorrect={false}
        />

        <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
          <TouchableOpacity
            style={[{ flex: 1, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }, { backgroundColor: "#4A4A68" }]}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>Go Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              { flex: 1, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
              { backgroundColor: canSubmit || loading ? "#A3232D" : "#80919D" },
            ]}
            onPress={handlePause}
            disabled={!canSubmit}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>Pause Orders</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default PauseOrders;