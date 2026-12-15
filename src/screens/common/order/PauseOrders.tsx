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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "@/types/types";
import { RouteProp } from "@react-navigation/native";
import orderService from "@/services/order/order.service";

type PauseOrdersNavigationProp = StackNavigationProp<
  RootStackParamList,
  "PauseOrders"
>;
type Route = RouteProp<RootStackParamList, "PauseOrders">;

interface Props {
  navigation: PauseOrdersNavigationProp;
  route: Route;
}

// Response of GET /pausable-dates/:orderId  (pauseInfo)
interface PauseInfo {
  orderId: string;
  status: string;
  canPause: boolean;
  validUntil: string | null; // YYYY-MM-DD
  maxPause: number;
  dates: string[]; // YYYY-MM-DD, max 4, oldest first
  nextOrderDate: string | null; // the order that follows the pausable ones
}

const CONFIRM_WORD = "PAUSE";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const ordinal = (n: number) => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
};

// "2026-12-23" -> "23rd December 2026"
const formatLongDate = (iso: string | null) => {
  if (!iso) return "N/A";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${ordinal(d)} ${MONTHS[m - 1]} ${y}`;
};

const PauseOrders: React.FC<Props> = ({ navigation, route }) => {
  const orderId = String(route.params?.orderId ?? "");
  const insets = useSafeAreaInsets();

  const [info, setInfo] = useState<PauseInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [pauseCount, setPauseCount] = useState(0);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoadingInfo(true);
        setLoadError("");
        const response: any = await orderService.getPausableDates(orderId);
        console.log(
          "[PauseOrders] pausable-dates response:",
          JSON.stringify(response?.data ?? response)
        );
        // works whether the service returns the axios response or just its body
        const body = response?.data ?? response;
        const data = body?.pauseInfo;
        if (!active) return;
        if (body?.status && data) {
          setInfo(data);
        } else {
          setLoadError(body?.message || "Couldn't load your upcoming orders.");
        }
      } catch (error: any) {
        console.log(
          "[PauseOrders] pausable-dates FAILED:",
          error?.message,
          "| status:",
          error?.response?.status,
          "| url:",
          error?.config?.url,
          "| data:",
          JSON.stringify(error?.response?.data)
        );
        if (active) {
          setLoadError(
            error?.response?.data?.message ||
              "Couldn't load your upcoming orders."
          );
        }
      } finally {
        if (active) setLoadingInfo(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [orderId]);

  const dates = info?.dates ?? [];
  const maxPause = info?.maxPause ?? 4;
  const canSubmit =
    dates.length > 0 &&
    pauseCount > 0 &&
    confirmText.trim() === CONFIRM_WORD &&
    !loading;

  // Order that follows the paused ones (null when the subscription ends first)
  const nextDate = dates[pauseCount] ?? info?.nextOrderDate ?? null;

  // Choosing a date pauses every order up to it. Tapping it again clears.
  const selectUntil = (index: number) =>
    setPauseCount((count) => (count === index + 1 ? 0 : index + 1));

  const handlePause = async () => {
    setLoading(true);
    try {
      const response = await orderService.pauseOrders({
        orderId: orderId,
        pauseDates: dates.slice(0, pauseCount),
      });
      if (!response?.data?.status) {
        throw new Error(response?.data?.message || "Please try again.");
      }
      navigation.goBack();
    } catch (error: any) {
      Alert.alert(
        "Couldn't pause orders",
        error?.response?.data?.message ||
          (error instanceof Error ? error.message : "Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = (message: string) => (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: "#4B4B63", textAlign: "center" }}>
        {message}
      </Text>
      <TouchableOpacity
        style={{ marginTop: 16, height: 40, paddingHorizontal: 28, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "#4A4A68" }}
        onPress={() => navigation.goBack()}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderBody = () => {
    if (loadingInfo) {
      return (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#000000" />
        </View>
      );
    }
    if (loadError || !info) {
      return renderMessage(loadError || "Couldn't load your upcoming orders.");
    }
    if (!info.canPause) {
      return renderMessage(`This subscription is already ${info.status}.`);
    }

    return (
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
                {formatLongDate(info.validUntil)}.
              </Text>
              {"\n"}You can pause a maximum of{" "}
              <Text style={{ fontWeight: "700", color: "#111827" }}>{maxPause} upcoming orders</Text>.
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

        {dates.length > 0 ? (
          <>
            <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: "600", color: "#111827", marginTop: 16, marginBottom: 8 }}>
              Until which delivery date would you like to pause your orders?
            </Text>

            {dates.map((date, index) => {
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
                    {formatLongDate(date)}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {pauseCount > 0 && (
              <View style={{ marginTop: 6, padding: 10, borderRadius: 8, backgroundColor: "#FFF5E9" }}>
                {nextDate ? (
                  <Text style={{ fontSize: 13, lineHeight: 18, color: "#111827" }}>
                    You will get your next order on{" "}
                    <Text style={{ fontWeight: "700", color: "#111827" }}>{formatLongDate(nextDate)}</Text>; if you
                    pause your deliveries for this period.
                  </Text>
                ) : (
                  <Text style={{ fontSize: 13, lineHeight: 18, color: "#111827" }}>
                    There are no further scheduled orders after the paused dates.
                  </Text>
                )}
              </View>
            )}

            <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: "600", color: "#111827", marginTop: 16, marginBottom: 8 }}>
              Type "{CONFIRM_WORD}" to confirm
            </Text>
            <TextInput
              style={[{ height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: "#E2E5EC", fontSize: 14, color: "#111827" }, confirmText.length > 0 && { color: "#A3232D", fontWeight: "700" }]}
              value={confirmText}
              onChangeText={setConfirmText}
              placeholder={CONFIRM_WORD}
              placeholderTextColor="#6B7280"
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </>
        ) : (
          <View
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: 10,
              backgroundColor: "#FFF5F5",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#111827", textAlign: "center", marginBottom: 8 }}>
              No Upcoming Orders Available to Pause
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 20, color: "#4B4B63", textAlign: "center" }}>
              You are near the end of your subscription period, and any remaining
              orders are already processing or confirmed for delivery.
            </Text>
          </View>
        )}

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
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12, paddingTop: 10 }}>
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

      {renderBody()}
    </KeyboardAvoidingView>
  );
};

export default PauseOrders;