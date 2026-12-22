import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  packages?: any[];
  products?: any[];
}

const getName = (item: any): string => item?.name ?? item?.productName ?? "Item";
const getQty = (item: any): number => Number(item?.quantity ?? item?.qty ?? 1);

const formatProductQty = (item: any): string => {
  const qty = getQty(item);
  const unit = String(item?.unit ?? item?.unitType ?? "").toLowerCase();

  if (!unit) return `X ${qty}`;
  if (unit === "g" && qty >= 1000) return `${qty / 1000} kg`;
  if (unit === "kg" && qty < 1) return `${Math.round(qty * 1000)} g`;
  return `${qty} ${unit}`;
};

const Section: React.FC<{
  title: string;
  rows: { key: string; name: string; value: string }[];
}> = ({ title, rows }) => (
  <View style={{ borderTopWidth: 1, borderTopColor: "#D9DBE3", paddingVertical: 10 }}>
    <Text style={{ fontSize: 12, fontWeight: "700", color: "#4B5563", marginBottom: 6 }}>
      {title}
    </Text>
    {rows.map((row) => (
      <View
        key={row.key}
        style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }}
      >
        <Text style={{ flex: 1, marginRight: 12, fontSize: 13.5, color: "#4B5563" }}>
          {row.name}
        </Text>
        <Text style={{ fontSize: 13.5, fontWeight: "700", color: "#111111" }}>
          {row.value}
        </Text>
      </View>
    ))}
  </View>
);

const OrderItemsAccordion: React.FC<Props> = ({ packages = [], products = [] }) => {
  const [expanded, setExpanded] = useState(false);

  // Each package counts by its quantity, each à la carte product counts once.
  const count =
    packages.reduce((sum, p) => sum + getQty(p), 0) + products.length;

  if (count === 0) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => setExpanded((v) => !v)}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      style={{
        marginHorizontal: 15,
        marginTop: 10,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DBE3",
        backgroundColor: "#F2F2F6",
        paddingHorizontal: 14,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: 12,
        }}
      >
        <Text style={{ fontSize: 14, color: "#374151" }}>
          View items in this order ({String(count).padStart(2, "0")})
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color="#374151"
        />
      </View>

      {expanded && (
        <>
          {packages.length > 0 && (
            <Section
              title="PACKAGES"
              rows={packages.map((p, i) => ({
                key: `pkg-${p?.id ?? i}`,
                name: getName(p),
                value: `X ${getQty(p)}`,
              }))}
            />
          )}
          {products.length > 0 && (
            <Section
              title="À LA CARTE PRODUCTS"
              rows={products.map((p, i) => ({
                key: `prd-${p?.id ?? i}`,
                name: getName(p),
                value: formatProductQty(p),
              }))}
            />
          )}
        </>
      )}
    </TouchableOpacity>
  );
};

export default OrderItemsAccordion;