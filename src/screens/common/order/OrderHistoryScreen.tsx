import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  BackHandler,
  ActivityIndicator,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types/types";
import BottomNavigation from "@/component/common/BottomNavigationBar";
import CustomCalendarModal from "@/component/common/CustomCalendarModal";
import CustomHeader from "@/component/common/CustomHeader";
import { AlertModal } from "@/component/common/AlertModal";
import NoDataFound from "@/component/common/NoDataFound";
import { useFocusEffect } from "@react-navigation/native";
import LoadingPage from "@/component/common/LoadingPage";
import GlobalSearchModal from "@/component/common/GlobalSearchModal";
import orderService from "@/services/order/order.service";
import { filterOptions } from "@/constants/order-filter";

type OrderHistoryNavigationProp = StackNavigationProp<
  RootStackParamList,
  "OrderHistory"
>;

interface Props {
  navigation: OrderHistoryNavigationProp;
}

interface Order {
  id: string;
  status: string;
  orderDate: string;
  invoiceNumber: string;
  deliveryDate: string;
  timeSlot: string;
  total: number;
  rawOrderDate?: string;
  rawScheduleDate?: string;
  ordType?: string;
  validityPeriod?: number | null;
  scheduleType: string;
  subscriptionType: "One Time" | "Recurring" | "Package";
  groupKey: string; 
  deliveryType: string;
  groupStatus: string; 
  plan: string; 
  ordersUntil?: string;
  selectedDays: string[];
  packageName: string;
  packagePrice: number | null;
  perOrderPackageTotal?: number | null;
  addOnCount?: number;
  addOnTotalPrice?: number | null;
}

interface RecurringOrder {
  id: string;
  title: string; 
  status: string; 
  subtitle: string; 
  packageBreakdown?: string;
  days: string; 
  fulfilment: string; 
  recentInvoiceNumber: string;
  recentStatus: string;
}

type OrderType = "one-time" | "recurring";

const isOneTime = (o: Order) => {
  if (o.subscriptionType && o.subscriptionType !== "One Time") return false;
  const ot = String(o.ordType || "").trim().toLowerCase();
  if (ot === "subcription" || ot === "subscription") return false;
  const st = String(o.scheduleType || "").trim().toLowerCase();
  if (st && st !== "one time" && st !== "one time order") return false;
  return true;
};

const parseNumericPrice = (value: unknown): number | null => {
  if (value == null || value === "") return null;
  if (typeof value === "number") return Number.isNaN(value) ? null : value;
  const parsed = parseFloat(
    String(value)
      .replace(/Rs\.?/gi, "")
      .replace(/LKR/gi, "")
      .replace(/,/g, "")
      .trim(),
  );
  return Number.isNaN(parsed) ? null : parsed;
};

const formatAmount = (amount: number | string) => {
  const num = parseNumericPrice(amount) ?? 0;
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/* ----------------------------- Small components ---------------------------- */

const OrderTypeToggle = ({
  value,
  oneTimeCount,
  recurringCount,
  onChange,
}: {
  value: OrderType;
  oneTimeCount: number;
  recurringCount: number;
  onChange: (v: OrderType) => void;
}) => {
  const items: { key: OrderType; label: string }[] = [
    { key: "one-time", label: `One-Time Orders (${oneTimeCount})` },
    { key: "recurring", label: `Recurring Orders (${recurringCount})` },
  ];

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: "#F1F1F5",
        borderRadius: 25,
        padding: 4,
      }}
    >
      {items.map((item) => {
        const active = value === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            activeOpacity={0.85}
            onPress={() => onChange(item.key)}
            style={{
              flex: 1,
              height: 42,
              borderRadius: 21,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: active ? "#000000" : "transparent",
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 13,
                fontWeight: active ? "600" : "500",
                color: active ? "#FFFFFF" : "#565B70",
              }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const getRecurringStatusStyle = (status: string) => {
  const s = status.toLowerCase();
  if (s === "finished" || s === "completed") {
    return { bg: "#0F7A55", text: "#FFFFFF", dot: "#FFFFFF" };
  }
  if (s === "active") {
    return { bg: "#DCFCE7", text: "#15803D", dot: "#22C55E" };
  }
  if (s === "paused") {
    return { bg: "#E0F2FE", text: "#0369A1", dot: "#0284C7" };
  }
  if (s === "cancelled" || s === "canceled") {
    return { bg: "#FEE2E2", text: "#B91C1C", dot: "#EF4444" };
  }
  return { bg: "#F1F1F5", text: "#333333", dot: "#747990" };
};

const Tag = ({ label, showIcon }: { label: string; showIcon?: boolean }) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#FDE8E2",
      borderRadius: 14,
      paddingHorizontal: 10,
      paddingVertical: 4,
      marginRight: 8,
      marginBottom: 6,
    }}
  >
    {showIcon && (
      <Ionicons
        name="repeat"
        size={12}
        color="#C2410C"
        style={{ marginRight: 4 }}
      />
    )}
    <Text style={{ fontSize: 12, fontWeight: "500", color: "#C2410C" }}>
      {label}
    </Text>
  </View>
);

const RecurringOrderCard = ({
  order,
  onViewAll,
}: {
  order: RecurringOrder;
  onViewAll: (order: RecurringOrder) => void;
}) => {
  const statusStyle = getRecurringStatusStyle(order.status);

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: "#E0E5EA",
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        marginBottom: 20,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      {/* TITLE + STATUS */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: "700",
            color: "#111111",
            marginRight: 8,
          }}
        >
          {order.title}
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: statusStyle.bg,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: statusStyle.dot,
              marginRight: 5,
            }}
          />
          <Text
            style={{ fontSize: 12, fontWeight: "600", color: statusStyle.text }}
          >
            {order.status}
          </Text>
        </View>
      </View>

      {/* SUBTITLE */}
      <Text style={{ fontSize: 13, color: "#565B70", marginTop: 6 }}>
        {order.subtitle}
      </Text>

      {!!order.packageBreakdown && (
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: "#C2410C",
            marginTop: 3,
          }}
        >
          {order.packageBreakdown}
        </Text>
      )}

      {/* TAGS */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
        {!!order.days && <Tag label={order.days} showIcon />}
        {!!order.fulfilment && <Tag label={order.fulfilment} />}
      </View>

      {/* RECENT ORDER */}
      <View
        style={{
          backgroundColor: "#F1F1F5",
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 12,
          marginTop: 6,
        }}
      >
        <Text style={{ fontSize: 13, color: "#565B70" }} numberOfLines={1}>
          <Text style={{ fontWeight: "700", color: "#111111" }}>
            Recent Order :{" "}
          </Text>
          #{order.recentInvoiceNumber} · {order.recentStatus}
        </Text>
      </View>

      {/* VIEW ALL ORDERS */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onViewAll(order)}
        style={{
          alignSelf: "flex-end",
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#000000",
          borderRadius: 20,
          paddingHorizontal: 16,
          height: 40,
          marginTop: 12,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>
          View All Orders
        </Text>
        <Ionicons
          name="arrow-forward"
          size={14}
          color="#FFFFFF"
          style={{ marginLeft: 6 }}
        />
      </TouchableOpacity>
    </View>
  );
};

/* -------------------------------- Screen ---------------------------------- */

const OrderHistory: React.FC<Props> = ({ navigation }) => {
  const [orderType, setOrderType] = useState<OrderType>("one-time");

  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState("Ordered Date");
  const [appliedFilter, setAppliedFilter] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"success" | "error">("error");

  const showAlert = (
    title: string,
    message: string,
    type: "success" | "error" = "error",
  ) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertType(type);
    setAlertVisible(true);
  };

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // ---- split by scheduleType ----
  const oneTimeOrders = useMemo(() => orders.filter(isOneTime), [orders]);

  const recurringOrders: RecurringOrder[] = useMemo(() => {
    const groups = new Map<string, Order[]>();
    orders
      .filter((o) => !isOneTime(o))
      .forEach((o) => {
        const list = groups.get(o.groupKey) || [];
        list.push(o);
        groups.set(o.groupKey, list);
      });

    return Array.from(groups.entries()).map(([key, list]) => {
      // Pick the most recent invoice within this parentOrderId group by scheduleDate / processOrderId
      const recent = [...list].sort((a, b) => {
        const schedDiff =
          new Date(b.rawScheduleDate || 0).getTime() -
          new Date(a.rawScheduleDate || 0).getTime();
        if (!Number.isNaN(schedDiff) && schedDiff !== 0) return schedDiff;
        const idDiff = (parseInt(b.id, 10) || 0) - (parseInt(a.id, 10) || 0);
        if (idDiff !== 0) return idDiff;
        return (
          new Date(b.rawOrderDate || 0).getTime() -
          new Date(a.rawOrderDate || 0).getTime()
        );
      })[0];
      const ot = String(recent.ordType || "").trim().toLowerCase();
      const isPackage =
        recent.subscriptionType === "Package" ||
        ot === "subcription" ||
        ot === "subscription";

      const totalPkgPrice = recent.perOrderPackageTotal ?? recent.packagePrice;
      const priceText =
        totalPkgPrice !== null
          ? ` (Rs. ${formatAmount(totalPkgPrice)})`
          : "";

      const addOnCount = Number(recent.addOnCount || 0);
      const addOnLabel = addOnCount === 1 ? "Add-on" : "Add-ons";
      const packageBreakdown =
        isPackage && recent.packageName
          ? `${recent.packageName} (Rs. ${formatAmount(recent.packagePrice ?? 0)}) + ${addOnCount} ${addOnLabel} (Rs. ${formatAmount(recent.addOnTotalPrice ?? 0)})`
          : undefined;

      return {
        id: key,
        title: isPackage
          ? "Package Subscription"
          : `${recent.scheduleType || "Recurring"} Recurring Order`,
        status: recent.groupStatus || "Active",
        subtitle: isPackage
          ? `${recent.packageName || "Package"}${recent.plan ? ` · ${recent.plan}` : ""}${priceText}`
          : `Recurring for : ${recent.plan || recent.scheduleType}`,
        packageBreakdown,
        days: recent.selectedDays.join(" & "),
        fulfilment: recent.deliveryType,
        recentInvoiceNumber: recent.invoiceNumber,
        recentStatus: recent.status,
      };
    });
  }, [orders]);

  const formatOrderDate = (dateString: string) => {
    if (!dateString || dateString === "N/A") return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDeliveryDate = (dateString: string) => {
    if (!dateString || dateString === "N/A") return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const datePickerVisibleRef = React.useRef(datePickerVisible);
  const dateFilterOpenRef = React.useRef(dateFilterOpen);
  const alertVisibleRef = React.useRef(alertVisible);

  React.useEffect(() => {
    datePickerVisibleRef.current = datePickerVisible;
  }, [datePickerVisible]);

  React.useEffect(() => {
    dateFilterOpenRef.current = dateFilterOpen;
  }, [dateFilterOpen]);

  React.useEffect(() => {
    alertVisibleRef.current = alertVisible;
  }, [alertVisible]);

  const handleBackPress = useCallback(() => {
    if (datePickerVisibleRef.current) {
      setDatePickerVisible(false);
      return true;
    }
    if (dateFilterOpenRef.current) {
      setDateFilterOpen(false);
      return true;
    }
    if (alertVisibleRef.current) {
      setAlertVisible(false);
      return true;
    }
    navigation.navigate("Home");
    return true;
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const fetchOrderHistory = async () => {
        try {
          setLoading(true);
          const response = await orderService.getOrderHistory();
          if (
            response.data &&
            response.data.status &&
            response.data.orderHistory
          ) {
            const mappedOrders: Order[] = response.data.orderHistory.map(
              (bo: any) => {
                const rawTotal =
                  bo.fullTotal != null ? bo.fullTotal : bo.total || 0;
                const totalVal =
                  typeof rawTotal === "number"
                    ? rawTotal
                    : parseFloat(
                        String(rawTotal)
                          .replace(/Rs\.?/gi, "")
                          .replace(/LKR/gi, "")
                          .replace(/,/g, "")
                          .trim(),
                      ) || 0;
                const rawStatus = bo.processStatus || "Pending";
                const formattedStatus =
                  rawStatus.toLowerCase() === "return received" ||
                  rawStatus.toLowerCase().includes("return")
                    ? "Return"
                    : rawStatus;
                const ot = String(bo.ordType || "").trim().toLowerCase();
                const resolvedSubType =
                  bo.subscriptionType ||
                  (ot === "subcription" || ot === "subscription"
                    ? "Package"
                    : "One Time");
                return {
                  id: bo.orderId ? String(bo.orderId) : "N/A",
                  status: formattedStatus,
                  orderDate: formatOrderDate(bo.createdAt),
                  invoiceNumber: bo.invoiceNo || "N/A",
                  deliveryDate: formatDeliveryDate(
                    bo.scheduleDate || bo.sheduleDate,
                  ),
                  timeSlot: bo.scheduleTime || bo.sheduleTime || "N/A",
                  total: totalVal,
                  rawOrderDate: bo.createdAt,
                  rawScheduleDate: bo.scheduleDate || bo.sheduleDate,
                  ordType: bo.ordType || undefined,
                  validityPeriod:
                    bo.validityPeriod != null ? Number(bo.validityPeriod) : null,
                  scheduleType: String(bo.scheduleType || "").trim(),
                  subscriptionType: resolvedSubType,
                  groupKey: String(bo.parentOrderId ?? bo.orderId ?? ""),
                  deliveryType: bo.delivaryMethod || "",
                  groupStatus: bo.groupStatus || "",
                  plan: bo.plan || "",
                  ordersUntil: bo.ordersUntil || undefined,
                  selectedDays: Array.isArray(bo.selectedDays)
                    ? bo.selectedDays
                    : [],
                  packageName: bo.packageName || "",
                  packagePrice: parseNumericPrice(bo.packagePrice),
                  perOrderPackageTotal: parseNumericPrice(bo.perOrderPackageTotal),
                  addOnCount:
                    bo.addOnCount != null ? Number(bo.addOnCount) : 0,
                  addOnTotalPrice: parseNumericPrice(bo.addOnTotalPrice),
                };
              },
            );
            setOrders(mappedOrders);
          } else {
            setOrders([]);
          }
        } catch (error) {
          console.log("Failed to fetch order history: ", error);
          setOrders([]);
        } finally {
          setLoading(false);
        }
      };
      fetchOrderHistory();

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        handleBackPress,
      );

      return () => subscription.remove();
    }, [handleBackPress]),
  );

  const isFutureDate = (dateStr: string) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const picked = new Date(dateStr.replace(/\//g, "-"));
    return picked > today;
  };

  const handleDateSelect = (dateStr: string) => {
    if (selectedFilter === "Ordered Date" && isFutureDate(dateStr)) {
      showAlert(
        "Invalid Date",
        "Ordered date cannot be in the future. Please select today or an earlier date.",
        "error",
      );
      return;
    }

    setSelectedDateStr(dateStr);
    setAppliedFilter(false);
  };

  const isSameCalendarDate = (
    dateVal: string | Date | undefined | null,
    targetDateStr: string | null,
  ): boolean => {
    if (!dateVal || dateVal === "N/A" || !targetDateStr) return false;

    const targetParts = targetDateStr.replace(/-/g, "/").split("/");
    if (targetParts.length !== 3) return false;
    const targetYear = parseInt(targetParts[0], 10);
    const targetMonth = parseInt(targetParts[1], 10) - 1;
    const targetDay = parseInt(targetParts[2], 10);

    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      if (
        d.getFullYear() === targetYear &&
        d.getMonth() === targetMonth &&
        d.getDate() === targetDay
      ) {
        return true;
      }
    }

    if (typeof dateVal === "string") {
      const match = dateVal.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
      if (match) {
        const year = parseInt(match[1], 10);
        const month = parseInt(match[2], 10) - 1;
        const day = parseInt(match[3], 10);
        if (targetYear === year && targetMonth === month && targetDay === day) {
          return true;
        }
      }
    }

    return false;
  };

  const matchesFilter = (order: Order, dateStr: string) => {
    if (selectedFilter === "Ordered Date") {
      return (
        isSameCalendarDate(order.rawOrderDate, dateStr) ||
        isSameCalendarDate(order.orderDate, dateStr)
      );
    }
    if (selectedFilter === "Scheduled Date") {
      return (
        isSameCalendarDate(order.rawScheduleDate, dateStr) ||
        isSameCalendarDate(order.deliveryDate, dateStr)
      );
    }
    return true;
  };

  const handleApplyFilter = () => {
    if (!selectedDateStr) {
      showAlert(
        "Date Required",
        `Please select a date to filter by ${selectedFilter.toLowerCase()}.`,
        "error",
      );
      return;
    }

    if (selectedFilter === "Ordered Date" && isFutureDate(selectedDateStr)) {
      showAlert(
        "Invalid Date",
        "Ordered date cannot be in the future. Please select today or an earlier date.",
        "error",
      );
      return;
    }

    setAppliedFilter(true);
    setFilterLoading(true);

    const matches = oneTimeOrders.filter((order) =>
      matchesFilter(order, selectedDateStr),
    );

    setTimeout(() => {
      setFilterLoading(false);
      if (matches.length === 0) {
        showAlert(
          "No Orders Found",
          `No orders found matching ${selectedFilter}: ${selectedDateStr}.`,
          "error",
        );
      }
    }, 350);
  };

  const handleClearFilter = () => {
    setFilterLoading(true);
    setSelectedDateStr(null);
    setAppliedFilter(false);
    setTimeout(() => {
      setFilterLoading(false);
    }, 350);
  };

  const handleViewDetails = (order: Order) => {
    navigation.navigate("OrderDetails", {
      orderId: order.id,
    });
  };

  // TODO: point this at your "all orders of a recurring order" screen
  const handleViewAllRecurring = (order: RecurringOrder) => {
    (navigation as any).navigate("RecurringOrderDetails", {
      recurringId: order.id,
    });
  };

  const handleOrderTypeChange = (type: OrderType) => {
    if (type === orderType) return;
    setOrderType(type);
    // reset the one-time date filter so it isn't stale when the user returns
    setDateFilterOpen(false);
    setDatePickerVisible(false);
    setSelectedDateStr(null);
    setAppliedFilter(false);
  };

  const getFilteredOrders = () => {
    if (!appliedFilter || !selectedDateStr) return oneTimeOrders;
    return oneTimeOrders.filter((order) =>
      matchesFilter(order, selectedDateStr),
    );
  };

  const filteredOrders = getFilteredOrders();

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* HEADER */}
      <CustomHeader
        title="Order History"
        titleColor="black"
        showBackButton={true}
        navigation={navigation}
        onBackPress={handleBackPress}
      />

      {loading ? (
        /* LOADING STATE */
        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <LoadingPage message="Loading Orders..." fullScreen={false} />
        </View>
      ) : (
        <>
          {/* ORDER TYPE TOGGLE */}
          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 6,
              paddingBottom: orderType === "recurring" ? 12 : 10,
            }}
          >
            <OrderTypeToggle
              value={orderType}
              oneTimeCount={oneTimeOrders.length}
              recurringCount={recurringOrders.length}
              onChange={handleOrderTypeChange}
            />
          </View>

          {orderType === "one-time" ? (
            <>
              {/* FILTER SECTION */}
              <View
                style={{
                  paddingHorizontal: 16,
                  paddingTop: 6,
                  paddingBottom: 16,
                }}
              >
                {/* Filter Type Selector (opens GlobalSearchModal) */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setDateFilterOpen(true)}
                  style={{
                    height: 50,
                    borderWidth: 1,
                    borderColor: "#D7DDE4",
                    borderRadius: 25,
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 12,
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: "#000000",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 10,
                    }}
                  >
                    <Ionicons name="time" size={16} color="#FFFFFF" />
                  </View>

                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "500",
                      color: "#1E293B",
                    }}
                  >
                    {selectedFilter}
                  </Text>

                  <Ionicons name="chevron-down" size={18} color="#000000" />
                </TouchableOpacity>

                {/* DATE INPUT */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setDatePickerVisible(true)}
                  style={{
                    height: 50,
                    marginTop: 10,
                    borderWidth: 1,
                    borderColor: "#D7DDE4",
                    borderRadius: 25,
                    backgroundColor: "#F8FAFC",
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 12,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: "#000000",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 10,
                    }}
                  >
                    <Ionicons name="calendar" size={16} color="#FFFFFF" />
                  </View>

                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "500",
                      color: selectedDateStr ? "#0F172A" : "#94A3B8",
                    }}
                  >
                    {selectedDateStr || "Select Date (YYYY/MM/DD)"}
                  </Text>
                </TouchableOpacity>

                {/* APPLY / CLEAR FILTER BUTTON */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={filterLoading}
                  onPress={
                    appliedFilter ? handleClearFilter : handleApplyFilter
                  }
                  style={{
                    height: 50,
                    marginTop: 12,
                    borderRadius: 25,
                    backgroundColor: "#000000",
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  {filterLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      {appliedFilter && (
                        <Ionicons
                          name="close"
                          size={18}
                          color="#FFFFFF"
                          style={{ marginRight: 6 }}
                        />
                      )}
                      <Text
                        style={{
                          color: "#FFFFFF",
                          fontSize: 15,
                          fontWeight: "600",
                        }}
                      >
                        {appliedFilter ? "Clear Filter" : "Apply Filter"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* DIVIDER */}
              <View style={{ height: 1, backgroundColor: "#E8E8EA" }} />

              {/* ORDER LIST */}
              {filterLoading ? (
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 30,
                  }}
                >
                  <LoadingPage message="Loading Orders..." fullScreen={false} />
                </View>
              ) : filteredOrders.length === 0 ? (
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 30,
                  }}
                >
                  <NoDataFound
                    message={
                      appliedFilter
                        ? "No orders found for the selected date"
                        : "No orders found"
                    }
                  />
                </View>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 12,
                    paddingTop: 24,
                    paddingBottom: 130,
                  }}
                >
                  {filteredOrders.map((order) => (
                    <TouchableOpacity
                      key={order.id}
                      activeOpacity={0.85}
                      onPress={() => handleViewDetails(order)}
                      style={{
                        minHeight: 139,
                        borderWidth: 1,
                        borderColor: "#E0E5EA",
                        borderRadius: 20,
                        backgroundColor: "#FFFFFF",
                        marginBottom: 20,
                        padding: 14,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.08,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                    >
                      {/* TOP ROW */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        {/* Status */}
                        <View
                          style={{
                            backgroundColor: "#F1F1F5",
                            borderRadius: 12,
                            paddingHorizontal: 6,
                            paddingVertical: 3,
                            flexDirection: "row",
                            alignItems: "center",
                          }}
                        >
                          <Ionicons name="star" size={10} color="#111" />
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#333",
                              marginLeft: 3,
                            }}
                          >
                            {order.status}
                          </Text>
                        </View>

                        {/* Order Date */}
                        <Text style={{ fontSize: 13, color: "#565B70" }}>
                          {order.orderDate}
                        </Text>
                      </View>

                      {/* ORDER ID */}
                      <View style={{ marginTop: 9 }}>
                        <Text style={{ fontSize: 12, color: "#747990" }}>
                          Order ID
                        </Text>
                        <Text
                          style={{
                            fontSize: 15,
                            color: "#111111",
                            fontWeight: "600",
                            marginTop: 2,
                          }}
                        >
                          #{order.invoiceNumber}
                        </Text>
                      </View>

                      {/* DELIVERY + TOTAL */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginTop: 12,
                        }}
                      >
                        {/* Delivery Date */}
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingRight: 5,
                          }}
                        >
                          <View
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: 99,
                              backgroundColor: "#000000",
                              justifyContent: "center",
                              alignItems: "center",
                            }}
                          >
                            <Ionicons name="time" size={8} color="#FFFFFF" />
                          </View>
                          <Text
                            style={{
                              fontSize: 9.5,
                              color: "#334155",
                              fontWeight: "500",
                              marginLeft: 3,
                            }}
                          >
                            {order.deliveryDate}
                          </Text>
                        </View>

                        {/* Divider */}
                        <View
                          style={{
                            width: 1,
                            height: 20,
                            backgroundColor: "#E1E7EE",
                            marginHorizontal: 5
                          }}
                        />

                        {/* Time Slot */}
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingHorizontal: 5,
                          }}
                        >
                          <View
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: 99,
                              backgroundColor: "#000000",
                              justifyContent: "center",
                              alignItems: "center",
                            }}
                          >
                            <FontAwesome6
                              name="calendar"
                              size={6}
                              color="#FFFFFF"
                              solid
                            />
                          </View>
                          <Text
                            style={{
                              fontSize: 9.5,
                              color: "#334155",
                              fontWeight: "500",
                              marginLeft: 3,
                            }}
                          >
                            {order.timeSlot}
                          </Text>
                        </View>

                        {/* Divider */}
                        <View
                          style={{
                            width: 1,
                            height: 20,
                            backgroundColor: "#E1E4E8",
                            marginHorizontal: 5
                          }}
                        />

                        {/* Total */}
                        <View style={{ flex: 1, paddingLeft: 5 }}>
                          <Text
                            style={{
                              fontSize: 8.5,
                              color: "#747990",
                              fontWeight: "500",
                            }}
                          >
                            Total
                          </Text>
                          <Text
                            style={{
                              fontSize: 10.5,
                              color: "#111827",
                              fontWeight: "700",
                              marginTop: 1,
                            }}
                            numberOfLines={1}
                          >
                            Rs. {formatAmount(order.total)}
                          </Text>
                        </View>
                      </View>

                      {/* VIEW DETAILS */}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginTop: 9,
                        }}
                      >
                        <Text style={{ fontSize: 13, color: "#60647A" }}>
                          View Details
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color="#60647A"
                          style={{ marginLeft: 3 }}
                        />
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </>
          ) : (
            <>
              {/* DIVIDER */}
              <View style={{ height: 1, backgroundColor: "#E8E8EA" }} />

              {/* RECURRING ORDER LIST (no date filter) */}
              {recurringOrders.length === 0 ? (
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 30,
                  }}
                >
                  <NoDataFound message="No recurring orders found" />
                </View>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 12,
                    paddingTop: 24,
                    paddingBottom: 130,
                  }}
                >
                  {recurringOrders.map((ro) => (
                    <RecurringOrderCard
                      key={ro.id}
                      order={ro}
                      onViewAll={handleViewAllRecurring}
                    />
                  ))}
                </ScrollView>
              )}
            </>
          )}
        </>
      )}

      {/* Filter Type Modal (GlobalSearchModal) */}
      <GlobalSearchModal
        visible={dateFilterOpen}
        onClose={() => setDateFilterOpen(false)}
        title="Filter By"
        data={filterOptions}
        selectedItems={[selectedFilter]}
        multiSelect={false}
        showSearch={false}
        onSelect={(items) => {
          if (items[0]) {
            setSelectedFilter(items[0]);
            setAppliedFilter(false);
            setSelectedDateStr(null);
          }
        }}
      />

      {/* Custom Calendar Modal */}
      <CustomCalendarModal
        visible={datePickerVisible}
        onClose={() => setDatePickerVisible(false)}
        selectedDate={selectedDateStr}
        onSelectDate={handleDateSelect}
        minDate={new Date(2020, 0, 1)}
        maxDate={
          selectedFilter === "Ordered Date"
            ? new Date()
            : new Date(new Date().getFullYear() + 2, 11, 31)
        }
        title={`Select ${selectedFilter}`}
        showPreparationNotice={false}
      />

      {/* Alert Modal */}
      <AlertModal
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
        onClose={() => setAlertVisible(false)}
        autoClose={false}
        showOkButton={true}
      />

      {/* Floating Bottom Navigation Bar */}
      <BottomNavigation activeScreen="OrderHistory" navigation={navigation} />
    </View>
  );
};

export default OrderHistory;