import React from "react";
import { View, Text } from "react-native";
import { formatOrdinalLongDate } from "@/utils/subscriptionDateUtils";

interface SameDayFreeDeliveryBannerProps {
  scheduledDate?: string | null;
}

const toIsoYmd = (raw?: string | null): string | null => {
  if (!raw) return null;
  const str = String(raw).trim();
  const match = str.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const SameDayFreeDeliveryBanner: React.FC<
  SameDayFreeDeliveryBannerProps
> = ({ scheduledDate }) => {
  const isoDate = toIsoYmd(scheduledDate);
  const formattedDate = isoDate ? formatOrdinalLongDate(isoDate) : "the same day";

  return (
    <View
      style={{
        backgroundColor: "#E6FFF3",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginTop: 4,
        marginBottom: 14,
      }}
    >
      <Text
        style={{
          fontSize: 13.5,
          fontWeight: "700",
          color: "#0F7A55",
          marginBottom: 4,
        }}
      >
        Free Delivery Unlocked!
      </Text>
      <Text
        style={{
          fontSize: 12,
          color: "#0F7A55",
          lineHeight: 17.5,
        }}
      >
        When you confirm your order, you'll enjoy free delivery because you
        already have a subscription order scheduled for {formattedDate}. Since
        both orders are scheduled for the same day, your delivery fee is waived.
        Enjoy!
      </Text>
    </View>
  );
};
