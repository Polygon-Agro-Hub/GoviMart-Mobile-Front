import React, { useState, useRef } from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  PackageItemInfoModal,
  usePackageItemInfo,
} from "@/component/package/PackageItemInfoModal";

export interface AddOnPack {
  id: number;
  name: string;
  price: number;
  savings?: number;
  description: string;
  image?: string;
  packageType?: string | null;
  endDate?: string | null;
  totalItems?: number;
  items: { productTypeId?: number | null; name: string; count: number }[];
}

interface Props {
  addOns: AddOnPack[];
  addedIds: number[];
  onAdd: (addOnId: number) => void;
  onRemove: (addOnId: number) => void;
}

const money = (v: number) =>
  v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const center = { alignItems: "center", justifyContent: "center" } as const;

const AddOnPacksSection: React.FC<Props> = ({ addOns, addedIds, onAdd, onRemove }) => {
  const [openId, setOpenId] = useState<number | null>(null);
  const openPack = addOns.find((a) => a.id === openId);
  const iconRefs = useRef<Record<string, View | null>>({});
  const { infoPopup, openInfoForElement, closeInfoPopup } = usePackageItemInfo();

  // Show add-on packs in A-Z order
  const sortedAddOns = [...addOns].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "", undefined, {
      sensitivity: "base",
      numeric: true,
    }),
  );

  if (addOns.length === 0) return null;

  const totalAddOnSavings =
    Math.round(
      addOns
        .filter((pack) => addedIds.includes(pack.id))
        .reduce(
          (sum, pack) => sum + Math.max(0, Number(pack.savings) || 0),
          0,
        ) * 100,
    ) / 100;

  return (
    <View style={{ borderTopWidth: 1, borderStyle: "dashed", borderColor: "#FF9114", marginTop: 8, paddingTop: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: "700", marginBottom: 10 }}>
        Add-On Packs ({String(addOns.length).padStart(2, "0")})
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
        {sortedAddOns.map((pack) => {
          const added = addedIds.includes(pack.id);
          const savings = Number(pack.savings) || 0;
          return (
            <View
              key={pack.id}
              style={{
                width: "48.5%",
                borderWidth: 1,
                borderColor: "#E5E7EB",
                borderRadius: 14,
                padding: 8,
                overflow: "hidden",
              }}
            >
              {savings > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    zIndex: 2,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    backgroundColor: "#14805A",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderBottomRightRadius: 12,
                  }}
                >
                  <Ionicons name="pricetag-outline" size={11} color="#FFFFFF" />
                  <Text style={{ fontSize: 10, fontWeight: "700", color: "#FFFFFF" }}>
                    Saves Rs. {money(savings)}
                  </Text>
                </View>
              )}
              <View style={{ alignItems: "center", marginTop: 14 }}>
                {pack.image ? (
                  <Image source={{ uri: pack.image }} style={{ width: 48, height: 48, borderRadius: 24 }} />
                ) : (
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#F1F5F9" }} />
                )}
                <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "600", marginTop: 6 }}>
                  {pack.name}
                </Text>
                <TouchableOpacity onPress={() => setOpenId(pack.id)} hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}>
                  <Text style={{ fontSize: 12, color: "#FF9114", textDecorationLine: "underline", marginTop: 2 }}>
                    Details
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={{ fontSize: 13, fontWeight: "700", marginTop: 10, marginBottom: 6 }}>
                Rs. {money(pack.price)}
                <Text style={{ fontSize: 10, fontWeight: "400", color: "#64748B" }}> / per pack</Text>
              </Text>

              {pack.items.map((item, idx) => {
                const refKey = `${pack.id}-${idx}`;
                return (
                  <View
                    key={`${pack.id}-${item.name}-${idx}`}
                    style={{ flexDirection: "row", alignItems: "center", paddingVertical: 3, borderBottomWidth: 1, borderColor: "#F1F5F9" }}
                  >
                    <Text style={{ flex: 1, fontSize: 12, color: "#64748B" }}>{item.name}</Text>
                    <Text style={{ fontSize: 12, marginRight: 4 }}>{String(item.count).padStart(2, "0")}</Text>
                    <View
                      ref={(el) => {
                        iconRefs.current[refKey] = el;
                      }}
                      collapsable={false}
                    >
                      <TouchableOpacity
                        onPress={() =>
                          openInfoForElement(
                            iconRefs.current[refKey],
                            item.name,
                            item.productTypeId,
                          )
                        }
                        accessibilityLabel={`Info about ${item.name}`}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="information-circle" size={16} color="#000" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}

              {/* marginTop "auto" keeps buttons aligned when item lists differ */}
              <View style={{ marginTop: "auto", paddingTop: 10 }}>
                {added ? (
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <View style={{ ...center, flex: 1, flexDirection: "row", gap: 4, height: 36, borderRadius: 18, backgroundColor: "#ECFDF5" }}>
                      <Ionicons name="checkmark-circle" size={16} color="#047857" />
                      <Text style={{ fontSize: 12, fontWeight: "600", color: "#047857" }}>Added</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => onRemove(pack.id)}
                      accessibilityLabel={`Remove ${pack.name}`}
                      style={{ ...center, width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: "#F1F5F9" }}
                    >
                      <Ionicons name="trash" size={16} color="#F43F5E" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => onAdd(pack.id)}
                    style={{ ...center, height: 36, borderRadius: 18, backgroundColor: "#000" }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFF" }}>Add to the Cart</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {totalAddOnSavings > 0 && (
        <View
          style={{
            marginTop: 12,
            backgroundColor: "#E6FFF9",
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: "#16896C",
              marginBottom: 4,
            }}
          >
            Congratulations!
          </Text>
          <Text
            style={{
              fontSize: 11.5,
              lineHeight: 16,
              color: "#16896C",
            }}
          >
            You&apos;ve saved Rs. {money(totalAddOnSavings)} compared to the
            average market price by purchasing our add-on packages. Enjoy more
            value for less!
          </Text>
        </View>
      )}

      {/* Details popover, drawn last so it sits above the cards */}
      {openPack && (
        <View
          style={{
            position: "absolute", top: 135, left: 0, right: 16, zIndex: 10, elevation: 6,
            backgroundColor: "#FFF", borderRadius: 14, borderWidth: 1, borderColor: "#E5E7EB", padding: 12,
            shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", flex: 1 }}>{openPack.name}</Text>
            <TouchableOpacity onPress={() => setOpenId(null)} accessibilityLabel="Close details" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: 12, lineHeight: 17, color: "#64748B" }}>
            {openPack.description || "No description available."}
          </Text>
        </View>
      )}
      <PackageItemInfoModal infoPopup={infoPopup} onClose={closeInfoPopup} />
    </View>
  );
};

export default AddOnPacksSection;