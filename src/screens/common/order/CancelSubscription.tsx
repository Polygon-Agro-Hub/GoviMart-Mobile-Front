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

type CancelSubscriptionNavigationProp = StackNavigationProp<
  RootStackParamList,
  "CancelSubscription"
>;

interface Props {
  navigation: CancelSubscriptionNavigationProp;
}

// TODO: replace with data from your store / API.
const PLAN_NAME = "Package Subscription (Every Wednesday)";
const CANCELLATION_FEE = "Rs. 2,000.00";
const CONFIRM_WORD = "CANCEL";

// TODO: replace with your real API call.
const cancelSubscription = async (): Promise<void> => {
  throw new Error("Cancel subscription API is not connected yet.");
};

const bold = { fontWeight: "700" as const };

const CancelSubscription: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);

  const canSubmit = confirmText.trim() === CONFIRM_WORD && !loading;

  const notes = [
    <>
      For paused orders, the amount you've already paid will be refunded to your{" "}
      <Text style={bold}>Polygon Wallet</Text> at 7:00 AM on the day after your
      subscription ends.
    </>,
    <>
      A <Text style={bold}>{CANCELLATION_FEE}</Text> cancellation fee will be
      deducted from the total refund value.
    </>,
    <>
      Active orders currently in Ordered & Confirmed, Processing, Out for
      Delivery, Collected by a Driver, Delivery on the Way, or Hold status will
      not be cancelled.
    </>,
    <>This action is permanent and cannot be undone.</>,
  ];

  const handleCancel = async () => {
    setLoading(true);
    try {
      await cancelSubscription();
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        "Couldn't cancel subscription",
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 12,
        }}
      >
        <Text
          style={{ flex: 1, fontSize: 18, fontWeight: "600", color: "#111827" }}
        >
          Cancel Subscription
        </Text>
        <TouchableOpacity
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: "#F2F2F6",
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={22} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: "#4B4B63" }}>
          Are you sure you want to cancel your{"\n"}
          <Text style={{ fontWeight: "700", color: "#111827" }}>
            {PLAN_NAME}
          </Text>
          ?
        </Text>

        <View
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 10,
            backgroundColor: "#FFE7E74D",
            gap: 8,
          }}
        >
          {notes.map((note, index) => (
            <View key={index} style={{ flexDirection: "row", gap: 8 }}>
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  marginTop: 7,
                  backgroundColor: "#EF4444",
                }}
              />
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  lineHeight: 19,
                  color: "#A3232D",
                }}
              >
                {note}
              </Text>
            </View>
          ))}
        </View>

        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: "#111827",
            marginTop: 16,
            marginBottom: 8,
          }}
        >
          Type "{CONFIRM_WORD}" to confirm
        </Text>
        <TextInput
          style={{
            height: 44,
            paddingHorizontal: 16,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: "#C8545D",
            fontSize: 14,
            color: "#A3232D",
            fontWeight: confirmText ? "700" : "400",
          }}
          value={confirmText}
          onChangeText={setConfirmText}
          placeholder={CONFIRM_WORD}
          placeholderTextColor="#6B7280"
          autoCapitalize="characters"
          autoCorrect={false}
        />

        <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
          <TouchableOpacity
            style={{
              flex: 2,
              height: 40,
              borderRadius: 20,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#4A4A68",
            }}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>
              Go Back
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              flex: 3.6,
              height: 40,
              borderRadius: 20,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: canSubmit || loading ? "#A3232D" : "#80919D",
            }}
            onPress={handleCancel}
            disabled={!canSubmit}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}
              >
                Cancel Subscription
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CancelSubscription;