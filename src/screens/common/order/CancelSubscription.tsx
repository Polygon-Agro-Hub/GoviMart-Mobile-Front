import React, { useEffect, useState } from "react";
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
import { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "@/types/types";
import orderService from "@/services/order/order.service";
import {
  SUBSCRIPTION_CANCEL_CONFIRM_WORD,
  SUBSCRIPTION_CANCEL_FEE,
} from "@/constants/subscription";
import { noPasteProps, preventPaste } from "@/utils/noPasteInput";

type CancelSubscriptionNavigationProp = StackNavigationProp<
  RootStackParamList,
  "CancelSubscription"
>;
type Route = RouteProp<RootStackParamList, "CancelSubscription">;

interface Props {
  navigation: CancelSubscriptionNavigationProp;
  route: Route;
}

const CONFIRM_WORD = SUBSCRIPTION_CANCEL_CONFIRM_WORD;

const bold = { fontWeight: "700" as const };

const CancelSubscription: React.FC<Props> = ({ navigation, route }) => {
  const orderId = String(route.params?.orderId ?? "");
  const [resolvedPlanName, setResolvedPlanName] = useState<string>(
    route.params?.planName || "Package Subscription",
  );
  const cancelFeeAmount = route.params?.cancelFee ?? SUBSCRIPTION_CANCEL_FEE;
  const formattedCancellationFee = `Rs. ${cancelFeeAmount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const insets = useSafeAreaInsets();
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (route.params?.planName || !orderId) return;
    let active = true;
    orderService
      .getRecurringOrderDetails(orderId)
      .then((res) => {
        if (!active) return;
        const d = res?.data?.recurringOrder;
        if (!d) return;
        const days = Array.isArray(d.selectedDays) ? d.selectedDays : [];
        const dayTag = days.length ? ` (Every ${days.join(" & ")})` : "";
        setResolvedPlanName(`Package Subscription${dayTag}`);
      })
      .catch(() => {
        /* keep fallback title */
      });
    return () => {
      active = false;
    };
  }, [orderId, route.params?.planName]);

  const canSubmit = Boolean(orderId) && confirmText.trim() === CONFIRM_WORD && !loading;

  const notes = [
    <>
      Any payments made for paused or upcoming orders that haven't been processed will be automatically refunded to your{" "}
      <Text style={bold}>Polygon Wallet</Text> at 7:00 AM on the day after your
      subscription ends.
    </>,
    <>
      A <Text style={bold}>{formattedCancellationFee}</Text> cancellation fee will be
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
    if (!orderId) {
      Alert.alert("Couldn't cancel subscription", "Invalid subscription order.");
      return;
    }
    setLoading(true);
    try {
      const response = await orderService.cancelSubscription({ orderId });
      if (!response?.data?.status) {
        throw new Error(response?.data?.message || "Please try again.");
      }
      navigation.goBack();
    } catch (error: any) {
      Alert.alert(
        "Couldn't cancel subscription",
        error?.response?.data?.message ||
        (error instanceof Error ? error.message : "Please try again."),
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
            {resolvedPlanName}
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
          onChangeText={(text) =>
            setConfirmText(preventPaste(text.replace(/\s+/g, ""), confirmText))
          }
          placeholder={CONFIRM_WORD}
          placeholderTextColor="#6B7280"
          autoCapitalize="characters"
          {...noPasteProps}
          maxLength={CONFIRM_WORD.length}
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