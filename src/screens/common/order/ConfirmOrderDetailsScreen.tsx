import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import { SummaryRow } from "@/component/order/SummaryRow";
import { PackageModal } from "@/component/order/PackageModal";
import LoadingPage from "@/component/common/LoadingPage";
import orderService from "@/services/order/order.service";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import cardStorageService, {
  SavedCard,
} from "@/services/payment/cardStorageService";
import { MONTH_NAMES_SHORT } from "@/constants/days_month";
import { getOrderStatusItems } from "@/utils/orderStatusUtils";


type ConfirmOrderDetailsScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ConfirmOrderDetailsScreen"
>;

type ConfirmOrderDetailsScreenRouteProp = RouteProp<
  RootStackParamList,
  "ConfirmOrderDetailsScreen"
>;

interface Props {
  navigation: ConfirmOrderDetailsScreenNavigationProp;
  route: ConfirmOrderDetailsScreenRouteProp;
}

interface PackageItem {
  itemName: string;
  quantity: string;
  image: string;
}

interface Package {
  id: number;
  name: string;
  quantity: number;
  price: number;
  image?: string;
  packageImage?: string;
  packingStatus?: string;
  items: PackageItem[];
}

interface CartItem {
  id: number;
  name: string;
  quantity: string;
  price: number;
  image: string;
  oldPrice?: number;
  todayPrice?: number;
  todayNormalPrice?: number;
  rawDiscount?: number;
}

const formatScheduleDate = (raw: any): string | null => {
  if (!raw) return null;
  if (raw instanceof Date || (typeof raw === "string" && /[TZ]/.test(raw))) {
    const parsed = raw instanceof Date ? raw : new Date(raw);
    if (!isNaN(parsed.getTime())) {
      const sl = new Date(parsed.getTime() + 5.5 * 60 * 60 * 1000);
      return `${MONTH_NAMES_SHORT[sl.getUTCMonth()]} ${sl.getUTCDate()}, ${sl.getUTCFullYear()}`;
    }
  }
  const str = String(raw);
  const m = str.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (!m) return null;
  return `${MONTH_NAMES_SHORT[parseInt(m[2], 10) - 1]} ${parseInt(m[3], 10)}, ${m[1]}`;
};

const formatScheduleTime = (raw: any): string | null => {
  if (!raw) return null;
  const str = String(raw).trim();
  if (/\b(AM|PM)\b/i.test(str)) return str.toUpperCase();
  const m = str.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const hh = h % 12 || 12;
  return `${String(hh).padStart(2, "0")}:${String(min).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"
    }`;
};

const ConfirmOrderDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const orderId = route.params?.orderId;
  const parentOrderId = route.params?.parentOrderId;
  const paramSheduleDate = route.params?.sheduleDate;
  const paramIsRecurring = Boolean(route.params?.isRecurring);
  const userProfile = useSelector((state: RootState) => state.auth?.userProfile);
  const [order, setOrder] = useState<any>(null);
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchCard = async () => {
      try {
        const uid = userProfile?.id || order?.customerId || order?.userId;
        if (uid) {
          const card = await cardStorageService.getSavedCard(uid);
          if (isMounted) setSavedCard(card);
        }
      } catch (e) {
        // ignore
      }
    };
    fetchCard();
    return () => {
      isMounted = false;
    };
  }, [userProfile?.id, order?.customerId, order?.userId]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [packageModalVisible, setPackageModalVisible] = useState(false);
  const packagesCount = packages.reduce((sum, p) => sum + (p.quantity || 1), 0);

  const computeTotals = () => {
    const isPickup =
      (
        order?.delivaryMethod ||
        order?.deliveryMethod ||
        order?.deliveryType ||
        ""
      ).toUpperCase() === "PICKUP";

    const isFreeDeliveryCoupon = Boolean(
      order?.isCoupon &&
      order?.couponType &&
      (String(order.couponType).toLowerCase().includes("free") ||
        String(order.couponType).toLowerCase().includes("delivery")),
    );

    const packagesTotal = packages.reduce(
      (a, p) => a + p.price * p.quantity,
      0,
    );

    const itemsGross = cartItems.reduce(
      (a, i) => a + (i.todayNormalPrice ?? i.todayPrice ?? i.price),
      0,
    );

    const itemsNet = cartItems.reduce(
      (a, i) => a + (i.todayPrice ?? i.price),
      0,
    );
    const hasLivePrices = cartItems.some((i) => i.todayPrice != null);

    const productDiscount = hasLivePrices
      ? Math.max(0, itemsGross - itemsNet)
      : parseFloat(order?.discount || 0) || 0;

    const couponDiscount =
      order?.isCoupon && !isFreeDeliveryCoupon
        ? parseFloat(order?.couponValue || 0) || 0
        : 0;

    const hasSameDaySubFreeDelivery = Boolean(
      order?.hasSameDaySubscriptionFreeDelivery,
    );

    const effectiveRawDeliveryCharge =
      order?.curDlvrCharge != null && order?.curDlvrCharge !== ""
        ? order.curDlvrCharge
        : order?.delivaryCharge ?? order?.deliveryCharge ?? 0;

    const deliveryFee =
      isPickup || isFreeDeliveryCoupon || hasSameDaySubFreeDelivery
        ? 0
        : parseFloat(String(effectiveRawDeliveryCharge)) || 0;

    const isPackageValue = order?.isPackage;
    const isZeroPackage =
      isPackageValue != null && String(isPackageValue).trim() !== ""
        ? Number(isPackageValue) === 0
        : packagesTotal === 0;
    const isDashServiceFee =
      String(order?.orderApp || order?.appName || "")
        .trim()
        .toLowerCase() === "dash" && isZeroPackage;

    const storedFullTotal =
      parseFloat(order?.fullTotal ?? order?.fulltotal ?? order?.total ?? 0) || 0;

    const rawDeliveryCharge =
      parseFloat(
        order?.curDlvrCharge != null && order?.curDlvrCharge !== ""
          ? order.curDlvrCharge
          : order?.delivaryCharge ?? order?.deliveryCharge ?? 0,
      ) || 0;


    const storedItemsTotal = cartItems.reduce((a, i) => a + (i.price || 0), 0);

    const serviceFee = isDashServiceFee
      ? Math.max(0, storedFullTotal - rawDeliveryCharge - storedItemsTotal)
      : 0;

    const hasData = packages.length > 0 || cartItems.length > 0;
    const total = hasData
      ? Math.max(
        0,
        packagesTotal +
        itemsGross -
        productDiscount -
        couponDiscount +
        deliveryFee +
        serviceFee,
      )
      : parseFloat(order?.fulltotal || order?.fullTotal || 0) || 0;

    return {
      isPickup,
      isFreeDeliveryCoupon,
      packagesTotal,
      itemsTotal: itemsGross,
      productDiscount,
      couponDiscount,
      deliveryFee,
      serviceFee,
      isDashServiceFee,
      total,
      hasData,
    };
  };

  const scheduleDateRaw = order?.sheduleDate || order?.scheduleDate;

  const scheduleDateLabel = formatScheduleDate(scheduleDateRaw) ?? "N/A";
  const scheduleTimeLabel =
    formatScheduleTime(order?.sheduleTime || order?.scheduleTime) ??
    formatScheduleTime(scheduleDateRaw) ??
    "N/A";

  const formatAmount = (amount: number | string) => {
    const n =
      typeof amount === "number"
        ? amount
        : parseFloat(
          String(amount || "")
            .replace(/Rs\.?/gi, "")
            .replace(/LKR/gi, "")
            .replace(/,/g, "")
            .trim(),
        ) || 0;
    return n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const parsePriceValue = (value: unknown): number | null => {
    if (value == null || value === "") return null;
    if (typeof value === "number") return value;
    const parsed = parseFloat(
      String(value)
        .replace(/Rs\.?/gi, "")
        .replace(/LKR/gi, "")
        .replace(/,/g, "")
        .trim(),
    );
    return isNaN(parsed) ? null : parsed;
  };

  const isPackageDispatched =
    packages.length > 0 &&
    packages.some((pkg) => {
      const status = (pkg.packingStatus || "").trim();
      return status.toLowerCase() === "dispatch";
    });

  const openPackageDetails = () => {
    if (!isPackageDispatched) return;
    setPackageModalVisible(true);
  };

  useEffect(() => {
    const applyOrderPackages = (rawPackages: any[]) => {
      const packageMap = new Map<string, Package>();

      rawPackages.forEach((p: any) => {
        const key = String(p.packageId || p.displayName);
        const priceNum =
          typeof p.priceNum === "number"
            ? p.priceNum
            : typeof p.productPrice === "number"
              ? p.productPrice
              : parseFloat(
                String(p.productPrice || "")
                  .replace(/Rs\.?/i, "")
                  .replace(/,/g, "")
                  .trim(),
              ) || 0;
        const qty = parseFloat(p.packageQty || p.qty || p.quantity) || 1;

        if (packageMap.has(key)) {
          const existing = packageMap.get(key)!;
          existing.quantity += qty;
        } else {
          packageMap.set(key, {
            id: packageMap.size + 1,
            name: p.displayName,
            quantity: qty,
            price: priceNum,
            image:
              p.packageImage ||
              p.image ||
              (p.products && p.products[0]?.image) ||
              "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200",
            packageImage: p.packageImage || p.image,
            packingStatus: p.packingStatus,
            items: (p.products || []).map((prod: any) => {
              const qtyNum =
                parseFloat(String(prod.qty ?? prod.quantity ?? 0)) || 0;
              return {
                itemName: prod.itemName || prod.typeName || "Item",
                quantity: `${qtyNum} kg`,
                image:
                  prod.image ||
                  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200",
              };
            }),
          });
        }
      });

      setPackages(Array.from(packageMap.values()));
    };

    const applyOrderAdditionalItems = (rawItems: any[]) => {
      const mappedItems: CartItem[] = rawItems.map(
        (item: any, idx: number) => {
          const priceNum = parsePriceValue(item.price) ?? 0;

          const originalPriceNum =
            parsePriceValue(item.normalPrice) ??
            parsePriceValue(item.originalPrice) ??
            parsePriceValue(item.oldPrice) ??
            parsePriceValue(item.actualPrice) ??
            parsePriceValue(item.comPrice);

          const hasDiscount =
            originalPriceNum != null && originalPriceNum > priceNum;

          const qty = parseFloat(item.qty) || 1;

          const qtyInKg =
            String(item.unit || "kg").toLowerCase() === "g"
              ? qty / 1000
              : qty;
          const mktNormal = parsePriceValue(item.marketNormalPrice);
          const mktDiscounted = parsePriceValue(item.marketDiscountedPrice);

          const todayPriceRaw =
            mktDiscounted != null && mktDiscounted > 0
              ? mktDiscounted * qtyInKg
              : mktNormal != null && mktNormal > 0
                ? mktNormal * qtyInKg
                : null;
          const todayNormalRaw =
            mktNormal != null && mktNormal > 0 ? mktNormal * qtyInKg : null;

          const currentNormal = todayNormalRaw ?? priceNum;
          const currentNet = todayPriceRaw ?? priceNum;
          const hasCurrentPromo =
            todayNormalRaw != null &&
            todayPriceRaw != null &&
            todayNormalRaw - todayPriceRaw > 0.01;

          return {
            id: idx + 1,
            name: item.displayName || "Unknown Item",
            quantity: `${qty} ${item.unit || "units"}`,
            price: priceNum,

            oldPrice:
              todayPriceRaw == null && hasDiscount
                ? originalPriceNum!
                : undefined,
            image:
              item.image ||
              "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200",
            todayPrice: currentNet,
            todayNormalPrice: hasCurrentPromo ? currentNormal : undefined,
            rawDiscount: parsePriceValue(item.discount) ?? 0,
          };
        },
      );
      setCartItems(mappedItems);
    };

    const fetchAllOrderDetails = async () => {
      if (!orderId && !parentOrderId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const recurringTargetId = parentOrderId || orderId;
        if (paramIsRecurring && recurringTargetId && paramSheduleDate) {
          const subRes = await orderService.getSubscriptionDeliveryConfirmation(
            recurringTargetId,
            paramSheduleDate,
          );
          const payload = subRes.data?.data;
          if (subRes.data?.status && payload) {
            if (payload.order) setOrder(payload.order);
            if (Array.isArray(payload.packages)) applyOrderPackages(payload.packages);
            if (Array.isArray(payload.additionalItems)) {
              applyOrderAdditionalItems(payload.additionalItems);
            }
          }
          return;
        }

        const [orderRes, packagesRes, itemsRes] = await Promise.all([
          orderService.getOrderById(String(orderId)),
          orderService.getOrderPackages(String(orderId)),
          orderService.getOrderAdditionalItems(String(orderId)),
        ]);

        if (orderRes.data && orderRes.data.status) {
          setOrder(orderRes.data.order);
        }

        if (packagesRes.data && packagesRes.data.status) {
          applyOrderPackages(packagesRes.data.data || []);
        }

        if (itemsRes.data && itemsRes.data.status) {
          applyOrderAdditionalItems(itemsRes.data.data || []);
        }
      } catch (err) {
        console.error("Error fetching order details:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllOrderDetails();
  }, [orderId, parentOrderId, paramIsRecurring, paramSheduleDate]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
        <CustomHeader
          showBackButton
          navigation={navigation}
          title="Order Details "
        />
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <LoadingPage message="Loading Order Details..." fullScreen={false} />
        </View>
      </View>
    );
  }

  const totals = computeTotals();
  const statusItems = getOrderStatusItems(
    order,
    scheduleDateLabel,
    scheduleTimeLabel,
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#FFFFFF",
      }}
    >
      {/* HEADER */}

      <CustomHeader
        showBackButton
        navigation={navigation}
        title="Order Details "
      />

      {/* CONTENT */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 15,
          paddingTop: 3,
          paddingBottom: 30,
        }}
      >
        {/* ORDER ID */}
        <View
          style={{
            borderWidth: 1,
            borderColor: "#DDE3E8",
            borderRadius: 20,
            paddingHorizontal: 13,
            paddingTop: 15,
            paddingBottom: 15,
            marginBottom: 15,
          }}
        >


          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 8,
            }}
          >
            {/* Schedule Date (all orders) */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingRight: 4,
              }}
            >
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: "#000000",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="calendar" size={9} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontSize: 10,
                  color: "#000000",
                  fontWeight: "500",
                  marginLeft: 3,
                }}
              >
                {scheduleDateLabel}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 12,
                backgroundColor: "#E2E8F0",
              }}
            />

            {/* Schedule Time (all orders) */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 4,
              }}
            >
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: "#000000",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="time" size={11} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontSize: 10,
                  color: "#000000",
                  fontWeight: "500",
                  marginLeft: 3,
                }}
              >
                {scheduleTimeLabel}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 12,
                backgroundColor: "#E2E8F0",
              }}
            />

            {/* Total (recalculated from today's prices) */}
            <View
              style={{
                flex: 1,
                paddingLeft: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 8,
                  color: "#64748B",
                  fontWeight: "500",
                }}
              >
                Total
              </Text>

              <Text
                style={{
                  fontSize: 10,
                  color: "#0F172A",
                  fontWeight: "700",
                }}
                numberOfLines={1}
              >
                Rs. {formatAmount(totals.total)}
              </Text>
            </View>
          </View>
        </View>

        {/* ORDER STATUS */}
        <View
          style={{
            borderWidth: 1,
            borderColor: "#DDE3E8",
            borderRadius: 20,
            paddingHorizontal: 13,
            paddingTop: 13,
            paddingBottom: 0,
            marginBottom: 17,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: "#111",
              marginBottom: 15,
            }}
          >
            Order Status
          </Text>

          {statusItems.map((status, index) => {
            const desc = status.description;
            const isReason =
              typeof desc === "string" && /^Reason\s*:/i.test(desc);
            const cleanReasonBody = isReason
              ? desc!
                .replace(/^Reason\s*:\s*/i, "")
                .replace(/^[“"'\s]+|[”"'\s]+$/g, "")
              : desc;
            const isLast = index === statusItems.length - 1;

            return (
              <View
                key={`${status.title}-${index}`}
                style={{
                  flexDirection: "row",
                  minHeight: desc ? 46 : isLast ? 21 : 27,
                  marginBottom: isLast ? 14 : 6,
                }}
              >
                {/* Timeline */}

                <View
                  style={{
                    width: 18,
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 99,
                      backgroundColor: status.active ? "#000" : "#E2E5EB",
                      justifyContent: "center",
                      alignItems: "center",
                      zIndex: 2,
                    }}
                  >
                    <FontAwesome6
                      name={status.icon as any}
                      size={8}
                      color="#FFF"
                    />
                  </View>

                  {!isLast && (
                    <View
                      style={{
                        position: "absolute",
                        top: 13,
                        bottom: -10,
                        width: 1,
                        backgroundColor: status.active ? "#000" : "#E2E5EB",
                      }}
                    />
                  )}
                </View>

                {/* Status text */}

                <View
                  style={{
                    flex: 1,
                    alignSelf: "flex-start",
                    paddingLeft: 10,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 13,
                        color: status.active ? "#111" : "#A5ABB9",
                        fontWeight: "600",
                      }}
                    >
                      {status.title}
                    </Text>

                    {status.date ? (
                      <Text
                        style={{
                          fontSize: 11,
                          color: "#5A5859",
                          marginLeft: 5,
                        }}
                      >
                        (At {status.date})
                      </Text>
                    ) : null}
                  </View>

                  {desc ? (
                    isReason ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "flex-start",
                          marginTop: 3,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#5A5859",
                          }}
                        >
                          Reason : "
                        </Text>
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#5A5859",
                            flex: 1,
                            flexShrink: 1,
                          }}
                        >
                          {cleanReasonBody}"
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={{
                          fontSize: 11,
                          color: "#5A5859",
                          marginTop: 3,
                        }}
                      >
                        {desc}
                      </Text>
                    )
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* PACKAGES */}
        {packages.length > 0 && (
          <View
            style={{
              borderWidth: 1,
              borderColor: "#DDE3E8",
              borderRadius: 20,
              paddingHorizontal: 13,
              paddingTop: 13,
              paddingBottom: 13,
              marginBottom: 17,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 5,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  marginBottom: 6,
                }}
              >
                Packages ({packagesCount})
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                disabled={!isPackageDispatched}
                onPress={() => openPackageDetails()}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: isPackageDispatched ? "#000000" : "#A0AEC0",
                    textDecorationLine: "underline",
                  }}
                >
                  View Details
                </Text>
              </TouchableOpacity>
            </View>

            {packages.map((pkg) => (
              <TouchableOpacity
                key={pkg.id}
                activeOpacity={0.7}
                style={{
                  borderTopWidth: 1,
                  borderTopColor: "#ECEFF2",
                  paddingVertical: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Image
                    source={{
                      uri:
                        pkg.image ||
                        pkg.packageImage ||
                        pkg.items[0]?.image ||
                        "https://images.unsplash.com/photo-1542838132-92c53300491e?w=200",
                    }}
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 20,
                      marginRight: 10,
                    }}
                  />

                  <View
                    style={{
                      flex: 1,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "500",
                      }}
                    >
                      {pkg.name} {pkg.quantity > 1 ? `(X${pkg.quantity})` : ""}
                    </Text>

                    <Text
                      style={{
                        fontSize: 13,
                        marginTop: 2,
                      }}
                    >
                      Rs. {formatAmount(pkg.price)}
                      {pkg.quantity > 1 ? ` x ${pkg.quantity} = ` : ""}
                      {pkg.quantity > 1 ? (
                        <Text
                          style={{
                            fontWeight: "600",
                          }}
                        >
                          Rs. {formatAmount(pkg.price * pkg.quantity)}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ALA CARTE ITEMS */}
        {cartItems.length > 0 && (
          <View
            style={{
              borderWidth: 1,
              borderColor: "#DDE3E8",
              borderRadius: 20,
              paddingHorizontal: 13,
              paddingTop: 13,
              paddingBottom: 13,
              marginBottom: 17,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                marginBottom: 6,
              }}
            >
              Ala Carte Items ({cartItems.length})
            </Text>

            {cartItems.map((item) => (
              <View
                key={item.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 10,
                  borderTopWidth: 1,
                  borderTopColor: "#ECEFF2",
                }}
              >
                <Image
                  source={{
                    uri: item.image,
                  }}
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: 20,
                    marginRight: 10,
                  }}
                />

                <View
                  style={{
                    flex: 1,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "500",
                    }}
                  >
                    {item.name}
                  </Text>

                  <Text
                    style={{
                      fontSize: 12,
                      color: "#5A5859",
                      marginTop: 2,
                    }}
                  >
                    {item.quantity}
                  </Text>

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginTop: 1,
                    }}
                  >
                    {/* Today's live price if available, else stored price */}
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                      }}
                    >
                      Rs. {formatAmount(item.todayPrice ?? item.price)}
                    </Text>

                    {/* Strike-through today's NORMAL price for this quantity
                        (per-kg normal price x qty in kg) when a discount applies */}
                    {item.todayPrice != null &&
                      item.todayNormalPrice != null &&
                      item.todayNormalPrice - item.todayPrice > 0.01 && (
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#5A5859",
                            textDecorationLine: "line-through",
                            marginLeft: 4,
                          }}
                        >
                          Rs. {formatAmount(item.todayNormalPrice)}
                        </Text>
                      )}

                    {/* Original discount strike-through (when no live price) */}
                    {item.todayPrice == null && item.oldPrice && (
                      <Text
                        style={{
                          fontSize: 11,
                          color: "#5A5859",
                          textDecorationLine: "line-through",
                          marginLeft: 4,
                        }}
                      >
                        Rs. {formatAmount(item.oldPrice)}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* SUMMARY */}
        {(() => {
          const t = totals;
          const isFreeDeliveryCoupon = t.isFreeDeliveryCoupon;
          const productDiscount = t.productDiscount;
          const couponDiscount = t.couponDiscount;
          const orderFullTotal = t.total;
          const isPickup = t.isPickup;

          const creditPaid = parseFloat(order?.creditPaid || 0) || 0;
          const moneyPaid = parseFloat(order?.moneyPaid || 0) || 0;
          const paymentMethodLower = (order?.paymentMethod || "").toLowerCase();
          const isCashOrder = paymentMethodLower === "cash";
          const isCardOrder =
            paymentMethodLower === "card" || paymentMethodLower === "payhere";
          const isCreditOrder =
            paymentMethodLower === "credit" ||
            (creditPaid > 0 && moneyPaid === 0 && !isCashOrder && !isCardOrder);
          const isPaid = Number(order?.isPaid) === 1;

          const isSubscriptionOrder = ["subscription", "subcription"].includes(
            String(order?.ordType || "").trim().toLowerCase(),
          );

          // Remaining cash amount: total - creditPaid
          const cashRemainingAmount = Math.max(0, orderFullTotal - creditPaid);

          // Return calculations
          const status = order?.processStatus || order?.status || "Pending";
          const isOrderCancelled =
            status === "Cancelled" ||
            status.toLowerCase() === "cancelled" ||
            (order?.processStatus || "").toLowerCase() === "cancelled" ||
            (order?.status || "").toLowerCase() === "cancelled";
          const isOrderReturned =
            status === "Return" || status === "Return Received";

          const cardPaidAmount = isOrderReturned
            ? isCardOrder
              ? Math.max(0, orderFullTotal - creditPaid)
              : 0
            : isPaid
              ? moneyPaid > 0
                ? moneyPaid
                : isCardOrder && creditPaid === 0
                  ? orderFullTotal
                  : 0
              : 0;

          const cardDueAmount = isOrderReturned
            ? 0
            : Math.max(0, orderFullTotal - creditPaid - cardPaidAmount);


          const showCardRows =
            !isCashOrder && (isCardOrder || isCreditOrder || creditPaid > 0);

          const totalPaidByCustomer = isCardOrder ? orderFullTotal : creditPaid;
          const handlingFee = parseFloat(order?.returnHandlingFee || 350);
          const deliveryFeeDeduction = parseFloat(
            order?.curDlvrCharge ||
            order?.delivaryCharge ||
            order?.deliveryCharge ||
            300,
          );
          const restoredCredit =
            totalPaidByCustomer > 0
              ? totalPaidByCustomer - handlingFee - deliveryFeeDeduction
              : -handlingFee;

          const paymentSummaryTotal = isOrderReturned
            ? isCardOrder
              ? orderFullTotal
              : creditPaid
            : orderFullTotal;

          return (
            <>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: "#DDE3E8",
                  borderRadius: 20,
                  paddingHorizontal: 13,
                  paddingTop: 13,
                  paddingBottom: 13,
                  marginBottom: isOrderCancelled ? 0 : 17,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    marginBottom: 15,
                  }}
                >
                  Summary
                </Text>

                {packages.length > 0 && (
                  <>
                    {packages.map((pkg, idx) => (
                      <SummaryRow
                        key={`${pkg.id}-${idx}`}
                        label={pkg.name || "Package"}
                        value={`Rs. ${formatAmount(pkg.price * pkg.quantity)}`}
                      />
                    ))}
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 8,
                      }}
                    />
                  </>
                )}

                {cartItems.length > 0 && (
                  <>
                    <SummaryRow
                      label="Ala Carte Items"
                      value={`Rs. ${formatAmount(t.itemsTotal)}`}
                    />
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 8,
                      }}
                    />
                  </>
                )}

                {productDiscount > 0 && (
                  <>
                    <SummaryRow
                      label="Product Discount"
                      value={`- Rs. ${formatAmount(productDiscount)}`}
                    />
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 8,
                      }}
                    />
                  </>
                )}

                {couponDiscount > 0 && (
                  <>
                    <SummaryRow
                      label="Coupon Discount"
                      value={`- Rs. ${formatAmount(couponDiscount)}`}
                    />
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 8,
                      }}
                    />
                  </>
                )}

                {!isPickup && (
                  <>
                    <SummaryRow
                      label="Delivery Fee"
                      value={
                        isFreeDeliveryCoupon
                          ? "+ Rs. 0.00"
                          : `+ Rs. ${formatAmount(t.deliveryFee)}`
                      }
                    />

                    {isFreeDeliveryCoupon && (
                      <Text
                        style={{
                          fontSize: 12,
                          color: "#34C759",
                          marginTop: 2,
                          marginBottom: 4,
                        }}
                      >
                        *Applied Delivery Fee Coupon
                      </Text>
                    )}

                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 6,
                      }}
                    />
                  </>
                )}

                {/* DASH: Service Fee (orderApp = Dash AND isPackage = 0) */}
                {t.isDashServiceFee && (
                  <>
                    <SummaryRow
                      label="Service Fee"
                      value={`+ Rs. ${formatAmount(t.serviceFee)}`}
                    />
                    <View
                      style={{
                        height: 1,
                        backgroundColor: "#E1E7EE",
                        marginVertical: 6,
                      }}
                    />
                  </>
                )}

                <SummaryRow
                  label="Total"
                  value={`Rs. ${formatAmount(orderFullTotal)}`}
                  bold
                />
              </View>


              {/* PAYMENT SUMMARY / SUBSCRIPTION NOTICE */}
              {!isOrderCancelled &&
                (isSubscriptionOrder ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#95F8DE4D",
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 20,
                        backgroundColor: "#A7F3D0",
                        justifyContent: "center",
                        alignItems: "center",
                        marginRight: 10,
                      }}
                    >
                      <Ionicons name="checkmark" size={18} color="#000000" />
                    </View>
                    <Text
                      style={{ flex: 1, fontSize: 12, color: "#1F7A3A", lineHeight: 17 }}
                    >
                      You have already paid for this subscription, so you won’t be charged
                      again today!
                    </Text>
                  </View>
                ) : (
                  <View
                    style={{
                      borderWidth: 1,
                      borderColor: "#DDE3E8",
                      borderRadius: 20,
                      paddingHorizontal: 13,
                      paddingTop: 13,
                      paddingBottom: 13,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        marginBottom: 15,
                      }}
                    >
                      Payment Summery
                    </Text>

                    {/* Paid By Polygon Wallet */}
                    {(creditPaid > 0 || isCreditOrder) && (
                      <SummaryRow
                        label="Paid By Polygon Wallet"
                        value={`Rs. ${formatAmount(creditPaid > 0 ? creditPaid : orderFullTotal)}`}
                        icon="wallet"
                        iconColor="#8D5B4C"
                      />
                    )}

                    {/* Paid with Card: only money really received by card */}
                    {showCardRows && cardPaidAmount > 0 && (
                      <SummaryRow
                        label={
                          savedCard?.last4
                            ? `Paid with Card (•••• ${savedCard.last4})`
                            : "Paid with Card"
                        }
                        value={`Rs. ${formatAmount(cardPaidAmount)}`}
                        icon="credit-card"
                        iconColor="#0088FF"
                      />
                    )}

                    {/* Pay with Card: extra / unpaid amount */}
                    {showCardRows && cardDueAmount > 0 && (
                      <SummaryRow
                        label="Pay with Card"
                        value={`Rs. ${formatAmount(cardDueAmount)}`}
                        icon="credit-card"
                        iconColor="#0088FF"
                        valueColor="#FF9114"
                      />
                    )}

                    {isCashOrder && (isOrderReturned || cashRemainingAmount > 0) && (
                      <SummaryRow
                        label={
                          isOrderReturned || isPaid ? "Paid with Cash" : "Pay with Cash"
                        }
                        value={
                          isOrderReturned
                            ? "Rs. 0.00"
                            : `Rs. ${formatAmount(cashRemainingAmount)}`
                        }
                        icon="money-bill-wave"
                        iconColor="#00B83D"
                        valueColor={isOrderReturned || isPaid ? "#00B83D" : "#FF9114"}
                      />
                    )}

                    {/* Fallback if none of the above matched */}
                    {!isCardOrder &&
                      !isCashOrder &&
                      !isCreditOrder &&
                      creditPaid === 0 && (
                        <SummaryRow
                          label={`Paid with ${order?.paymentMethod || "Card"}`}
                          value={`Rs. ${formatAmount(orderFullTotal)}`}
                          icon="credit-card"
                          iconColor="#0088FF"
                        />
                      )}

                    <View style={{ height: 4 }} />

                    <SummaryRow
                      label="Total"
                      value={`Rs. ${formatAmount(paymentSummaryTotal)}`}
                      bold
                    />
                  </View>
                ))}


              {isOrderReturned && (
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: "#EF4444",
                    borderRadius: 20,
                    paddingHorizontal: 13,
                    paddingTop: 13,
                    paddingBottom: 13,
                    marginTop: 17,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: "#EF4444",
                      marginBottom: 15,
                    }}
                  >
                    Order Summery Due to Return
                  </Text>

                  <SummaryRow
                    label="Total Pay By Customer"
                    value={`Rs. ${formatAmount(totalPaidByCustomer)}`}
                  />

                  <SummaryRow
                    label="Handling Fee Deduction"
                    value={`- Rs. ${formatAmount(handlingFee)}`}
                    valueColor="#EF4444"
                  />

                  {totalPaidByCustomer > 0 && (
                    <SummaryRow
                      label="Delivery Fee Deduction"
                      value={`- Rs. ${formatAmount(deliveryFeeDeduction)}`}
                      valueColor="#EF4444"
                    />
                  )}

                  <View style={{ height: 6 }} />

                  <SummaryRow
                    label="Restored Credit"
                    value={
                      restoredCredit < 0
                        ? `- Rs. ${formatAmount(Math.abs(restoredCredit))}`
                        : `Rs. ${formatAmount(restoredCredit)}`
                    }
                    valueColor={restoredCredit < 0 ? "#EF4444" : "#00B83D"}
                    bold
                  />

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      gap: 6,
                      marginTop: 8,
                    }}
                  >
                    <Ionicons
                      name="information-circle"
                      size={16}
                      color="#5A5859"
                      style={{ marginTop: 1 }}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        color: "#5A5859",
                        lineHeight: 16,
                      }}
                    >
                      {restoredCredit < 0
                        ? "Check your profile to view your Polygon Wallet. Please clear any negative balance before making your next purchase."
                        : "Check your profile to view your Polygon Wallet. Use it on your next purchase."}
                    </Text>
                  </View>
                </View>
              )}

              <View style={{ height: 25 }} />
            </>
          );
        })()}
      </ScrollView>

      <PackageModal
        visible={packageModalVisible}
        onVisible={setPackageModalVisible}
        packages={packages}
      />
    </View>
  );
};

export default ConfirmOrderDetailsScreen;