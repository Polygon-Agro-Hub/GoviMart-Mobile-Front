import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types/types";
import customerService, {
  Subscription,
} from "@/services/customer/customer.service";
import { MONTH_NAMES } from "@/constants/days_month";
import { ALLOCATED_SUBSCRIPTION_NOTES } from "@/constants/allocatedSubscription.constants";

interface Props {
  navigation: StackNavigationProp<RootStackParamList, "AllocatedSubscriptionOrderScreen">;
}

const formatMoney = (n: number) =>
  n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const formatDate = (iso: string) => {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const suffix =
    day % 100 >= 11 && day % 100 <= 13
      ? "ᵗʰ"
      : (["ᵗʰ", "ˢᵗ", "ⁿᵈ", "ʳᵈ"][day % 10] ?? "ᵗʰ");
  return `${day}${suffix} ${MONTH_NAMES[month - 1]} ${year}`;
};

const SubscriptionCard: React.FC<{ item: Subscription }> = ({ item }) => {
  const paused = Boolean(item.pausedUntil);

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 14,
        padding: 16,
        marginTop: 14,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>
        {item.name}
      </Text>

      <View
        style={{
          alignSelf: "flex-start",
          borderRadius: 999,
          paddingHorizontal: 10,
          paddingVertical: 4,
          marginTop: 8,
          backgroundColor: paused ? "#DCEEFF" : "#B9F75A",
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: "600", color: "#111827" }}>
          ●{" "}
          {item.pausedUntil
            ? `Paused until ${formatDate(item.pausedUntil)}`
            : "Active"}
        </Text>
      </View>

      <Text style={{ fontSize: 14, color: "#4B5563", marginTop: 12 }}>
        Remaining Allocated Amount
      </Text>
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: "#111827",
          marginTop: 2,
        }}
      >
        Rs. {formatMoney(item.remainingAmount)}
      </Text>

      <Text style={{ fontSize: 14, color: "#4B5563", marginTop: 10 }}>
        Subscription Plan Ends On
      </Text>
      <Text
        style={{
          fontSize: 16,
          fontWeight: "600",
          color: "#111827",
          marginTop: 2,
        }}
      >
        {formatDate(item.endsOn)}
      </Text>
    </View>
  );
};

const AllocatedSubscriptionOrderScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setFailed(false);
      customerService
        .getSubscriptionAllocations()
        .then((data) => active && setSubscriptions(data))
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, []),
  );

  const total = subscriptions.reduce((sum, s) => sum + s.remainingAmount, 0);

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF", paddingTop: 5 }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 19,
            lineHeight: 24,
            fontWeight: "800",
            color: "#111827",
            marginRight: 12,
          }}
        >
          Allocated for Subscription Orders
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => navigation.goBack()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: "#F3F4F6",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="close" size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 24,
        }}
      >
        {loading ? (
          <ActivityIndicator color="#FF8A00" style={{ marginVertical: 32 }} />
        ) : failed || subscriptions.length === 0 ? (
          <Text
            style={{ textAlign: "center", color: "#6B7280", marginVertical: 32 }}
          >
            {failed
              ? "Couldn’t load your subscriptions. Close this screen and try again."
              : "You have no active subscriptions."}
          </Text>
        ) : (
          <>
            {/* Total */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#FFF4E8",
                borderRadius: 10,
                padding: 14,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
                Total Allocated
              </Text>
              <Text style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}>
                Rs. {formatMoney(total)}
              </Text>
            </View>

            {subscriptions.map((item) => (
              <SubscriptionCard key={item.id} item={item} />
            ))}
          </>
        )}

        {/* Notes */}
        <View
          style={{
            backgroundColor: "#F5F5F7",
            borderRadius: 14,
            padding: 14,
            marginTop: 16,
            gap: 8,
          }}
        >
          {ALLOCATED_SUBSCRIPTION_NOTES.map((note) => (
            <View key={note} style={{ flexDirection: "row" }}>
              <Text style={{ color: "#FF8A00", marginRight: 8 }}>●</Text>
              <Text
                style={{
                  flex: 1,
                  fontSize: 12.5,
                  lineHeight: 18,
                  color: "#374151",
                }}
              >
                {note}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default AllocatedSubscriptionOrderScreen;