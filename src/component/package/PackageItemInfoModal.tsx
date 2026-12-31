import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import productService from "@/services/product/product.service";

export interface PackageItemInfoState {
  productTypeId: number | null;
  itemName: string;
  products: string[];
  loading: boolean;
  error: boolean;
  iconLeft: number;
  iconRight: number;
  iconCenterY: number;
}

const ICON_SIZE = 16;
const SIDE_MARGIN = 20;
const ARROW_GAP = 12;
const ARROW_SIZE = 14;
const MIN_ANCHORED_WIDTH = 200;

export const usePackageItemInfo = () => {
  const [infoPopup, setInfoPopup] = useState<PackageItemInfoState | null>(null);
  const [productsCache, setProductsCache] = useState<Record<number, string[]>>(
    {},
  );

  const closeInfoPopup = useCallback(() => {
    setInfoPopup(null);
  }, []);

  const openInfoForElement = useCallback(
    (
      element: View | null,
      itemName: string,
      productTypeId?: number | null,
    ) => {
      const typeId =
        productTypeId != null && Number.isFinite(Number(productTypeId))
          ? Number(productTypeId)
          : null;

      const triggerOpen = async (
        iconLeft: number,
        iconRight: number,
        iconCenterY: number,
      ) => {
        if (typeId === null) {
          setInfoPopup({
            productTypeId: null,
            itemName,
            products: [],
            loading: false,
            error: false,
            iconLeft,
            iconRight,
            iconCenterY,
          });
          return;
        }

        if (productsCache[typeId]) {
          setInfoPopup({
            productTypeId: typeId,
            itemName,
            products: productsCache[typeId],
            loading: false,
            error: false,
            iconLeft,
            iconRight,
            iconCenterY,
          });
          return;
        }

        setInfoPopup({
          productTypeId: typeId,
          itemName,
          products: [],
          loading: true,
          error: false,
          iconLeft,
          iconRight,
          iconCenterY,
        });

        try {
          const response = await productService.getPackageItemProducts(typeId);
          const names: string[] = Array.isArray(response.data?.products)
            ? response.data.products
                .map((p: any) => p.displayName)
                .filter((n: any) => !!n)
            : [];

          setProductsCache((prev) => ({ ...prev, [typeId]: names }));
          setInfoPopup((prev) =>
            prev && prev.productTypeId === typeId
              ? { ...prev, products: names, loading: false, error: false }
              : prev,
          );
        } catch (err) {
          console.error("Failed to fetch package item products:", err);
          setInfoPopup((prev) =>
            prev && prev.productTypeId === typeId
              ? { ...prev, products: [], loading: false, error: true }
              : prev,
          );
        }
      };

      if (element && typeof element.measureInWindow === "function") {
        element.measureInWindow((x, y, w, h) => {
          const iconLeft = x + Math.max(0, w - ICON_SIZE);
          const iconRight = x + w;
          const iconCenterY = y + h / 2;
          triggerOpen(iconLeft, iconRight, iconCenterY);
        });
      } else {
        triggerOpen(0, 0, 240);
      }
    },
    [productsCache],
  );

  return { infoPopup, openInfoForElement, closeInfoPopup };
};

interface ModalProps {
  infoPopup: PackageItemInfoState | null;
  onClose: () => void;
}

export const PackageItemInfoModal: React.FC<ModalProps> = ({
  infoPopup,
  onClose,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [popupHeight, setPopupHeight] = useState(0);

  if (!infoPopup) return null;

  const leftSideWidth = infoPopup.iconLeft - ARROW_GAP - SIDE_MARGIN;
  const rightSideLeft = infoPopup.iconRight + ARROW_GAP;
  const rightSideWidth = windowWidth - rightSideLeft - SIDE_MARGIN;

  let placement: "left" | "right" | "center" = "center";
  let popupLeft = SIDE_MARGIN;
  let popupWidth = windowWidth - SIDE_MARGIN * 2;

  if (leftSideWidth >= MIN_ANCHORED_WIDTH) {
    placement = "left";
    popupLeft = SIDE_MARGIN;
    popupWidth = leftSideWidth;
  } else if (rightSideWidth >= MIN_ANCHORED_WIDTH) {
    placement = "right";
    popupLeft = rightSideLeft;
    popupWidth = rightSideWidth;
  }

  const popupTop = Math.min(
    Math.max(40, infoPopup.iconCenterY - popupHeight / 2),
    Math.max(40, windowHeight - popupHeight - 20),
  );
  const arrowTop =
    Math.min(
      Math.max(infoPopup.iconCenterY - popupTop, 28),
      Math.max(28, popupHeight - 28),
    ) -
    ARROW_SIZE / 2;

  return (
    <Modal
      visible={Boolean(infoPopup)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.12)" }}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          onLayout={(e) => setPopupHeight(e.nativeEvent.layout.height)}
          style={{
            position: "absolute",
            top: popupTop,
            left: popupLeft,
            width: popupWidth,
            opacity: popupHeight === 0 ? 0 : 1,
            backgroundColor: "#FFFFFF",
            borderRadius: 22,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 16,
            shadowColor: "#000",
            shadowOpacity: 0.18,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 4 },
            elevation: 12,
          }}
        >
          {placement === "left" && (
            <View
              style={{
                position: "absolute",
                right: -ARROW_SIZE / 2 + 1,
                top: arrowTop,
                width: ARROW_SIZE,
                height: ARROW_SIZE,
                backgroundColor: "#FFFFFF",
                transform: [{ rotate: "45deg" }],
                borderRadius: 2,
              }}
            />
          )}
          {placement === "right" && (
            <View
              style={{
                position: "absolute",
                left: -ARROW_SIZE / 2 + 1,
                top: arrowTop,
                width: ARROW_SIZE,
                height: ARROW_SIZE,
                backgroundColor: "#FFFFFF",
                transform: [{ rotate: "45deg" }],
                borderRadius: 2,
              }}
            />
          )}

          {/* Header */}
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: "#E3FFEA",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10,
              }}
            >
              <Ionicons name="checkmark" size={16} color="#1B7F3B" />
            </View>
            <Text
              style={{
                flex: 1,
                fontSize: 15,
                fontWeight: "700",
                color: "#000000",
                lineHeight: 20,
              }}
            >
              What are included in {infoPopup.itemName}?
            </Text>
            <TouchableOpacity
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={onClose}
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: "#4A4A68",
                alignItems: "center",
                justifyContent: "center",
                marginLeft: 8,
              }}
            >
              <Ionicons name="close" size={13} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View
            style={{
              height: 1,
              backgroundColor: "#E5E7EB",
              marginTop: 12,
              marginBottom: 10,
            }}
          />

          {infoPopup.loading ? (
            <View style={{ paddingVertical: 16, alignItems: "center" }}>
              <ActivityIndicator size="small" color="#000" />
            </View>
          ) : infoPopup.error ? (
            <Text style={{ fontSize: 13, color: "#B42318", lineHeight: 19 }}>
              Couldn&apos;t load products. Please try again.
            </Text>
          ) : infoPopup.products.length > 0 ? (
            <>
              <Text
                style={{
                  fontSize: 13,
                  color: "#4A4A68",
                  lineHeight: 20,
                  marginBottom: 12,
                }}
              >
                We include these products from time to time, depending on the
                season.
              </Text>

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {infoPopup.products.map((name, i) => (
                  <View
                    key={`${name}-${i}`}
                    style={{
                      backgroundColor: "#E3FFEA",
                      borderRadius: 20,
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "500",
                        color: "#1B7F3B",
                      }}
                    >
                      {name}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={{ fontSize: 13, color: "#4A4A68", lineHeight: 19 }}>
              No products available right now.
            </Text>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};
