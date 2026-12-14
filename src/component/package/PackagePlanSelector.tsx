import React from "react";
import { View, Text, TouchableOpacity } from "react-native";

export type PackagePlanId = "12m" | "6m" | "3m" | "trial";

export interface PackagePlanOption {
  id: PackagePlanId;
  title: string;
  subtitle: string;
  price: number;
  deliveryText: string;
  deliveryTextColor: string;
  isSubscription: boolean;
  weeks?: number;
  badgeText?: string;
  badgeColor?: string;
}

export interface SubscriptionPrices {
  quarterlyPrice?: number | null;
  halfYearPrice?: number | null;
  annualPrice?: number | null;
}

const toPriceNumber = (val: unknown): number => {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

/**
 * Builds the 4 plan options for recurring packages from DB pricing columns
 * (nullable DB prices default to 0).
 */
export function buildRecurringPackagePlans(
  packageFee: number,
  subscriptionPrices?: SubscriptionPrices,
): PackagePlanOption[] {
  const price12m = toPriceNumber(subscriptionPrices?.annualPrice);
  const price6m = toPriceNumber(subscriptionPrices?.halfYearPrice);
  const price3m = toPriceNumber(subscriptionPrices?.quarterlyPrice);
  const trialPrice = toPriceNumber(packageFee);

  return [
    {
      id: "12m",
      title: "12 Months",
      subtitle: "Subscription",
      price: price12m,
      deliveryText: "Free Delivery",
      deliveryTextColor: "#F97316",
      isSubscription: true,
      weeks: 52,
      badgeText: "GREAT VALUE",
      badgeColor: "#FF6B2C",
    },
    {
      id: "6m",
      title: "6 Months",
      subtitle: "Subscription",
      price: price6m,
      deliveryText: "Free Delivery",
      deliveryTextColor: "#F97316",
      isSubscription: true,
      weeks: 26,
      badgeText: "MOST POPULAR",
      badgeColor: "#0D9468",
    },
    {
      id: "3m",
      title: "3 Months",
      subtitle: "Subscription",
      price: price3m,
      deliveryText: "Free Delivery",
      deliveryTextColor: "#F97316",
      isSubscription: true,
      weeks: 12,
    },
    {
      id: "trial",
      title: "Trial Pack",
      subtitle: "Single Order",
      price: trialPrice,
      deliveryText: "+ Delivery Fee",
      deliveryTextColor: "#4B5563",
      isSubscription: false,
    },
  ];
}

interface PackagePlanSelectorProps {
  plans: PackagePlanOption[];
  selectedPlanId: PackagePlanId;
  onSelectPlan: (planId: PackagePlanId) => void;
}

const formatPrice = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PackagePlanSelector: React.FC<PackagePlanSelectorProps> = ({
  plans,
  selectedPlanId,
  onSelectPlan,
}) => {
  const rows: PackagePlanOption[][] = [plans.slice(0, 2), plans.slice(2, 4)];

  return (
    <View style={{ marginBottom: 22 }}>
      <Text
        style={{
          fontSize: 15,
          fontWeight: "600",
          color: "#111827",
          textAlign: "center",
          marginBottom: 12,
        }}
      >
        Choose your plan
      </Text>

      <View
        style={{
          height: 1,
          backgroundColor: "#DBDBF8",
          marginBottom: 18,
        }}
      />

      {rows.map((row, rowIndex) => (
        <View
          key={`plan-row-${rowIndex}`}
          style={{
            flexDirection: "row",
            gap: 12,
            marginBottom: rowIndex === 0 ? 14 : 0,
          }}
        >
          {row.map((plan) => {
            const isSelected = plan.id === selectedPlanId;

            return (
              <TouchableOpacity
                key={plan.id}
                activeOpacity={0.85}
                onPress={() => onSelectPlan(plan.id)}
                style={{
                  flex: 1,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: isSelected ? "#F97316" : "#DBDBF8",
                  backgroundColor: isSelected ? "#FFF8F3" : "#FFFFFF",
                  paddingHorizontal: 14,
                  paddingTop: 14,
                  paddingBottom: 14,
                  position: "relative",
                }}
              >
                {/* Floating top badge (GREAT VALUE / MOST POPULAR) */}
                {plan.badgeText && (
                  <View
                    style={{
                      position: "absolute",
                      top: -10,
                      left: 10,
                      backgroundColor: plan.badgeColor || "#FF6B2C",
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      borderRadius: 999,
                    }}
                  >
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontSize: 9.5,
                        fontWeight: "800",
                        letterSpacing: 0.4,
                      }}
                    >
                      {plan.badgeText}
                    </Text>
                  </View>
                )}

                {/* Title + Radio indicator */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 6 }}>
                    <Text
                      style={{
                        fontSize: 14.5,
                        fontWeight: "700",
                        color: "#111827",
                      }}
                    >
                      {plan.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11.5,
                        color: "#6B7280",
                        marginTop: 2,
                      }}
                    >
                      {plan.subtitle}
                    </Text>
                  </View>

                  <View
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 9,
                      borderWidth: 1.5,
                      borderColor: isSelected ? "#F97316" : "#E2BFB6",
                      backgroundColor: isSelected ? "#F97316" : "#FFFFFF",
                      justifyContent: "center",
                      alignItems: "center",
                      marginTop: 2,
                    }}
                  >
                    {isSelected && (
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: "#FFFFFF",
                        }}
                      />
                    )}
                  </View>
                </View>

                {/* Price */}
                <Text
                  style={{
                    fontSize: 16.5,
                    fontWeight: "800",
                    color: "#000000",
                    marginTop: 12,
                  }}
                >
                  Rs. {formatPrice(plan.price)}
                </Text>

                {/* Delivery label */}
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "500",
                    color: plan.deliveryTextColor,
                    marginTop: 3,
                  }}
                >
                  {plan.deliveryText}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
};

export default PackagePlanSelector;
