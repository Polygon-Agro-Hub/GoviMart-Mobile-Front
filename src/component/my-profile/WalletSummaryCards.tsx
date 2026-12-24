import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";

interface Props {
  loading: boolean;
  balance: number;
  allocatedAmount: number;
  allocatedCount: number;
  infoIconRef: React.RefObject<View | null>;
  onInfoPress: () => void;
  onAllocatedPress: () => void;
}

const formatMoney = (n: number) =>
  n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const cardStyle = {
  width: "48%" as const,
  alignItems: "center" as const,
  borderRadius: 10,
  paddingVertical: 12,
  paddingHorizontal: 8,
  elevation: 2,
  shadowColor: "#000",
  shadowOpacity: 0.12,
  shadowRadius: 3,
  shadowOffset: { width: 0, height: 2 },
};

const cornerStyle = { position: "absolute" as const, top: 8, right: 8 };

const CardBody = ({
  label,
  amount,
  loading,
  negative = false,
}: {
  label: string;
  amount: number;
  loading: boolean;
  negative?: boolean;
}) => (
  <>
    <View
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: "#000",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <FontAwesome6 name="wallet" size={13} color="#FFF" />
    </View>
    <Text
      style={{
        fontSize: 12,
        lineHeight: 17,
        color: "#111",
        textAlign: "center",
        marginTop: 8,
        minHeight: 34,
      }}
    >
      {label}
    </Text>
    {loading ? (
      <ActivityIndicator size="small" color="#111" />
    ) : (
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontSize: 17,
          fontWeight: "800",
          marginTop: 2,
          color: negative ? "#FF383C" : "#000",
        }}
      >
        {negative ? "- " : ""}Rs. {formatMoney(Math.abs(amount))}
      </Text>
    )}
  </>
);

const WalletSummaryCards: React.FC<Props> = ({
  loading,
  balance,
  allocatedAmount,
  allocatedCount,
  infoIconRef,
  onInfoPress,
  onAllocatedPress,
}) => (
  <View
    style={{ flexDirection: "row", justifyContent: "center", columnGap: 12 }}
  >
    <View
      style={[
        cardStyle,
        { backgroundColor: balance < 0 ? "#FFEBEB" : "#F2F2F6" },
      ]}
    >
      <View ref={infoIconRef} collapsable={false} style={cornerStyle}>
        <TouchableOpacity
          onPress={onInfoPress}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <FontAwesome6 name="circle-info" size={12} color="#111" solid />
        </TouchableOpacity>
      </View>
      <CardBody
        label={"Ready-to-Use\nWallet"}
        amount={balance}
        loading={loading}
        negative={balance < 0}
      />
    </View>

    {allocatedCount > 0 && (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onAllocatedPress}
        style={[cardStyle, { backgroundColor: "#FFF4E8" }]}
      >
        <View style={cornerStyle}>
          <FontAwesome6 name="square-arrow-up-right" size={12} color="#111" />
        </View>
        <CardBody
          label={`Allocated for\n${allocatedCount} Subscription Order${
            allocatedCount > 1 ? "s" : ""
          }`}
          amount={allocatedAmount}
          loading={loading}
        />
      </TouchableOpacity>
    )}
  </View>
);

export default WalletSummaryCards;