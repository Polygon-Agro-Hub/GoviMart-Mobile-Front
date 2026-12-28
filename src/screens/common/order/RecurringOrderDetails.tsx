import React, { useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import NoDataFound from "@/component/common/NoDataFound";
import LoadingPage from "@/component/common/LoadingPage";
import orderService from "@/services/order/order.service";
import {
    formatOrdinalLongDate,
    subtractDaysFromIso,
} from "@/utils/subscriptionDateUtils";

interface PausedDatesInfo {
    orderId: string;
    groupStatus?: string;
    validUntil?: string | null;
    pausedDates: string[];
    records?: { id: number; orderId: string; pauseDate: string }[];
    nextOrderDate: string | null;
    confirmDate: string | null;
}

type RecurringOrderDetailsNavigationProp = StackNavigationProp<RootStackParamList, "RecurringOrderDetails">;
type Route = RouteProp<RootStackParamList, "RecurringOrderDetails">;

interface Props {
    navigation: RecurringOrderDetailsNavigationProp;
    route: Route;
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
}

interface SubscribedPackItem {
    packageId: number | null;
    packageName: string;
    useOfPack: "Main" | "Add-on";
    isAddon: boolean;
    qty: number;
    price: number;
    totalPrice: number;
}

const WEEK_ORDER = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

const formatOrderDate = (dateString?: string) => {
    if (!dateString || dateString === "N/A") return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

const formatDeliveryDate = (dateString?: string) => {
    if (!dateString || dateString === "N/A") return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

const formatUntilDate = (date: Date | null) => {
    if (!date || isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }); // e.g. 14 Dec 2027
};

const formatAmount = (amount: number | string) => {
    const num =
        typeof amount === "number"
            ? amount
            : parseFloat(
                String(amount || "")
                    .replace(/Rs\.?/gi, "")
                    .replace(/LKR/gi, "")
                    .replace(/,/g, "")
                    .trim(),
            ) || 0;
    return num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const getStatusStyle = (status: string) => {
    const s = status.toLowerCase();
    if (s === "finished") {
        return { bg: "#047857", text: "#FFFFFF", dot: "#FFFFFF" };
    }
    if (s === "active") {
        return { bg: "#DCFCE7", text: "#377D46", dot: "#22C55E" };
    }
    if (s === "paused") {
        return { bg: "#E0F2FE", text: "#0369A1", dot: "#0284C7" };
    }
    if (s === "cancelled" || s === "canceled" || s === "cancel") {
        return { bg: "#FEE2E2", text: "#A3232C", dot: "#A3232C" };
    }
    return { bg: "#F1F1F5", text: "#333333", dot: "#747990" };
};

/* ------------------------------ small parts ------------------------------- */

const InfoItem = ({ label, value }: { label: string; value: string }) => (
    <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, color: "#565B70" }}>{label}</Text>
        <Text
            style={{
                fontSize: 14,
                fontWeight: "700",
                color: "#111111",
                marginTop: 4,
            }}
        >
            {value}
        </Text>
    </View>
);

const OrderCard = ({
    order,
    onPress,
}: {
    order: Order;
    onPress: (o: Order) => void;
}) => (
    <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onPress(order)}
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
                <Text style={{ fontSize: 12, color: "#333", marginLeft: 3 }}>
                    {order.status}
                </Text>
            </View>
            <Text style={{ fontSize: 13, color: "#565B70" }}>{order.orderDate}</Text>
        </View>

        {/* ORDER ID */}
        <View style={{ marginTop: 9 }}>
            <Text style={{ fontSize: 12, color: "#747990" }}>Order ID</Text>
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
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}>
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

            <View style={{ width: 1, height: 20, backgroundColor: "#E1E4E8",  marginHorizontal: 5 }} />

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
                    <FontAwesome6 name="calendar" size={6} color="#FFFFFF" solid />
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

            <View style={{ width: 1, height: 20, backgroundColor: "#E1E4E8",  marginHorizontal: 5 }} />

            <View style={{ flex: 1, paddingLeft: 5 }}>
                <Text style={{ fontSize: 8.5, color: "#747990", fontWeight: "500" }}>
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
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 9 }}>
            <Text style={{ fontSize: 13, color: "#60647A" }}>View Details </Text>
            <Ionicons
                name="chevron-forward"
                size={14}
                color="#60647A"
                style={{ marginLeft: 3 }}
            />
        </View>
    </TouchableOpacity>
);

/* --------------------------------- screen --------------------------------- */

const RecurringOrderDetails: React.FC<Props> = ({ navigation, route }) => {
    const recurringId = route.params?.recurringId;

    const [orders, setOrders] = useState<Order[]>([]);
    const [detail, setDetail] = useState<any>(null);
    const [pausedInfo, setPausedInfo] = useState<PausedDatesInfo | null>(null);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            const load = async () => {
                try {
                    setLoading(true);
                    // -> GET /recurring-order/:parentOrderId and GET /paused-dates/:orderId
                    const [response, pausedResponse] = await Promise.all([
                        orderService.getRecurringOrderDetails(recurringId!),
                        orderService
                            .getPausedDates(String(recurringId!))
                            .catch(() => null),
                    ]);
                    const data = response?.data?.recurringOrder;
                    const pausedBody = pausedResponse?.data?.data ?? pausedResponse?.data;
                    if (pausedResponse?.data?.status && pausedBody) {
                        setPausedInfo({
                            orderId: String(pausedBody.orderId || recurringId),
                            groupStatus: pausedBody.groupStatus,
                            validUntil: pausedBody.validUntil ?? null,
                            pausedDates: Array.isArray(pausedBody.pausedDates)
                                ? pausedBody.pausedDates
                                : [],
                            records: Array.isArray(pausedBody.records)
                                ? pausedBody.records
                                : [],
                            nextOrderDate: pausedBody.nextOrderDate ?? null,
                            confirmDate: pausedBody.confirmDate ?? null,
                        });
                    } else {
                        setPausedInfo(null);
                    }
                    if (response?.data?.status && data) {
                        setDetail(data);
                        setOrders(
                            (data.orders || []).map((bo: any) => {
                                const rawStatus = bo.processStatus || "Pending";
                                return {
                                    id: String(bo.orderId),
                                    status: rawStatus.toLowerCase().includes("return")
                                        ? "Return"
                                        : rawStatus,
                                    orderDate: formatOrderDate(bo.createdAt),
                                    invoiceNumber: bo.invoiceNo || "N/A",
                                    deliveryDate: formatDeliveryDate(bo.scheduleDate),
                                    timeSlot: data.scheduleTime || "N/A",
                                    total: bo.fullTotal ?? 0,
                                    rawOrderDate: bo.createdAt,
                                    rawScheduleDate: bo.scheduleDate,
                                } as Order;
                            }),
                        );
                    } else {
                        setDetail(null);
                        setOrders([]);
                    }
                } catch (error) {
                    console.log("Failed to load recurring order details: ", error);
                    setDetail(null);
                    setOrders([]);
                    setPausedInfo(null);
                } finally {
                    setLoading(false);
                }
            };
            load();
        }, [recurringId]),
    );

    // ---- summary card, straight from the API (orders + ordersubcriptions) ----
    const summary = useMemo(() => {
        if (!detail) return null;

        const ot = String(detail.ordType || "").trim().toLowerCase();
        const isPackage =
            detail.subscriptionType === "Package" ||
            ot === "subcription" ||
            ot === "subscription";

        const parsedPkgPrice =
            detail.packagePrice != null && detail.packagePrice !== ""
                ? Number(detail.packagePrice)
                : null;
        const hasValidPkgPrice =
            parsedPkgPrice !== null && !Number.isNaN(parsedPkgPrice);

        const rawSubscribed: any[] = Array.isArray(detail.subscribedPackages)
            ? detail.subscribedPackages
            : [];

        const subscribedPacks: SubscribedPackItem[] =
            rawSubscribed.length > 0
                ? rawSubscribed
                      .map((p: any) => {
                          const qty = parseInt(String(p.qty || 1), 10) || 1;
                          const unitPrice = Number(p.price ?? 0) || 0;
                          const totalPrice =
                              p.totalPrice != null
                                  ? Number(p.totalPrice) || 0
                                  : unitPrice * qty;
                          const isAddon =
                              Boolean(p.isAddon) ||
                              String(p.useOfPack || "").trim().toLowerCase() ===
                                  "add-on";
                          return {
                              packageId:
                                  p.packageId != null ? Number(p.packageId) : null,
                              packageName: String(p.packageName || "Package"),
                              useOfPack: isAddon ? "Add-on" : "Main",
                              isAddon,
                              qty,
                              price: unitPrice,
                              totalPrice,
                          } as SubscribedPackItem;
                      })
                      .sort((a, b) => Number(a.isAddon) - Number(b.isAddon))
                : isPackage && detail.packageName
                  ? [
                        {
                            packageId:
                                detail.packageId != null
                                    ? Number(detail.packageId)
                                    : null,
                            packageName: String(detail.packageName),
                            useOfPack: "Main",
                            isAddon: false,
                            qty: 1,
                            price: hasValidPkgPrice ? parsedPkgPrice : 0,
                            totalPrice: hasValidPkgPrice ? parsedPkgPrice : 0,
                        },
                    ]
                  : [];

        const addOnCount = subscribedPacks.filter((p) => p.isAddon).length;
        const subscribedPacksHeader =
            addOnCount === 0
                ? "SUBSCRIBED PACKS (MAIN)"
                : addOnCount === 1
                  ? "SUBSCRIBED PACKS (MAIN + 1 ADD-ON)"
                  : `SUBSCRIBED PACKS (MAIN + ${addOnCount} ADD-ONS)`;

        const computedPerOrderTotal =
            detail.perOrderTotal != null &&
            !Number.isNaN(Number(detail.perOrderTotal))
                ? Number(detail.perOrderTotal)
                : subscribedPacks.length > 0
                  ? subscribedPacks.reduce(
                        (sum, p) => sum + (p.totalPrice || 0),
                        0,
                    )
                  : hasValidPkgPrice
                    ? parsedPkgPrice
                    : null;

        // days: selectedDays from the order, fall back to weekdays of the schedule dates
        let days: string[] = Array.isArray(detail.selectedDays)
            ? detail.selectedDays
            : [];
        if (days.length === 0) {
            days = Array.from(
                new Set(
                    orders
                        .map((o) => (o.rawScheduleDate ? new Date(o.rawScheduleDate) : null))
                        .filter((d): d is Date => !!d && !isNaN(d.getTime()))
                        .map((d) => d.toLocaleDateString("en-US", { weekday: "long" })),
                ),
            ).sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
        }

        const status = detail.groupStatus || pausedInfo?.groupStatus || "Active";
        const normalizedStatus = String(status).trim().toLowerCase();
        const isPaused = normalizedStatus === "paused";
        const isCancelledOrFinished =
            normalizedStatus === "cancelled" ||
            normalizedStatus === "canceled" ||
            normalizedStatus === "cancel" ||
            normalizedStatus === "finished";
        const nextOrderDate = pausedInfo?.nextOrderDate ?? null;
        const confirmDate = nextOrderDate
            ? (pausedInfo?.confirmDate ?? subtractDaysFromIso(nextOrderDate, 3))
            : null;

        return {
            isPackage,
            isPaused,
            isCancelledOrFinished,
            nextOrderDate,
            confirmDate,
            title: isPackage
                ? "Package Subscription"
                : `${detail.scheduleType || "Recurring"} Recurring Order`,
            status, // ordersubcriptions.grpStatus
            perOrderPrice: computedPerOrderTotal,
            subscribedPacks,
            subscribedPacksHeader,
            dayTag: days.length ? `Every ${days.join(" & ")}` : "",
            timeSlot: detail.scheduleTime || "N/A",
            method: detail.deliveryMethod || "N/A",
            plan: detail.plan || "N/A", // "4 Weeks" / "12 Months"
            ordersUntil: formatUntilDate(
                detail.ordersUntil ? new Date(detail.ordersUntil) : null,
            ), // ordersubcriptions.lastSheduleDate
        };
    }, [detail, orders, pausedInfo]);

    const handleViewDetails = (order: Order) => {
        navigation.navigate("OrderDetails", {
            orderId: order.id,
            recurringId: recurringId ? String(recurringId) : undefined,
        });
    };

    const handlePauseSubscription = () => {
        navigation.navigate("PauseOrders", { orderId: recurringId! });
    };
    const handleCancelSubscription = () => {
        const planName = summary?.dayTag
            ? `${summary.title} (${summary.dayTag})`
            : summary?.title || "Package Subscription";
        navigation.navigate("CancelSubscription", {
            orderId: String(recurringId!),
            planName,
        });
    };

    const statusStyle = summary ? getStatusStyle(summary.status) : null;

    return (
        <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
            <CustomHeader
                title="View Orders"
                titleColor="black"
                showBackButton={true}
                navigation={navigation}
                onBackPress={() => navigation.goBack()}
            />

            {loading ? (
                <View
                    style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
                >
                    <LoadingPage message="Loading Orders..." fullScreen={false} />
                </View>
            ) : !summary ? (
                <View
                    style={{
                        flex: 1,
                        justifyContent: "center",
                        alignItems: "center",
                        paddingHorizontal: 30,
                    }}
                >
                    <NoDataFound message="No orders found" />
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 12,
                        paddingTop: 8,
                        paddingBottom: 40,
                    }}
                >
                    {/* SUMMARY CARD */}
                    <View
                        style={{
                            borderWidth: 1,
                            borderColor: "#E0E5EA",
                            borderRadius: 20,
                            backgroundColor: "#FFFFFF",
                            padding: 16,
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.08,
                            shadowRadius: 4,
                            elevation: 2,
                        }}
                    >
                        {/* Title + status */}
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
                                    fontSize: 15,
                                    fontWeight: "700",
                                    color: "#111111",
                                    marginRight: 8,
                                }}
                            >
                                {summary.title}
                            </Text>

                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    backgroundColor: statusStyle!.bg,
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
                                        backgroundColor: statusStyle!.dot,
                                        marginRight: 5,
                                    }}
                                />
                                <Text
                                    style={{
                                        fontSize: 12,
                                        fontWeight: "600",
                                        color: statusStyle!.text,
                                    }}
                                >
                                    {summary.status}
                                </Text>
                            </View>
                        </View>

                        {/* Per-order price & Subscribed Packs (package subscription only) */}
                        {summary.isPackage && summary.perOrderPrice != null && (
                            <Text style={{ fontSize: 13.5, color: "#6B7280", marginTop: 4 }}>
                                <Text style={{ fontWeight: "700", color: "#374151" }}>
                                    Rs. {formatAmount(summary.perOrderPrice)}
                                </Text>{" "}
                                / per order
                            </Text>
                        )}

                        {summary.isPackage && summary.subscribedPacks.length > 0 && (
                            <View
                                style={{
                                    backgroundColor: "#F2F4F7",
                                    borderRadius: 14,
                                    padding: 12,
                                    marginTop: 12,
                                }}
                            >
                                <Text
                                    style={{
                                        fontSize: 11.5,
                                        fontWeight: "600",
                                        letterSpacing: 0.3,
                                        color: "#4B5563",
                                        textAlign: "center",
                                        marginBottom: 10,
                                    }}
                                >
                                    {summary.subscribedPacksHeader}
                                </Text>

                                <View
                                    style={{
                                        flexDirection: "row",
                                        flexWrap:
                                            summary.subscribedPacks.length > 3
                                                ? "wrap"
                                                : "nowrap",
                                        gap: 8,
                                    }}
                                >
                                    {summary.subscribedPacks.map((pack, idx) => (
                                        <View
                                            key={`${pack.packageId ?? pack.packageName}-${idx}`}
                                            style={{
                                                flex:
                                                    summary.subscribedPacks.length > 3
                                                        ? undefined
                                                        : 1,
                                                width:
                                                    summary.subscribedPacks.length > 3
                                                        ? "48%"
                                                        : undefined,
                                                backgroundColor: "#FFFFFF",
                                                borderRadius: 10,
                                                borderWidth: 1,
                                                borderColor: "#E5E7EB",
                                                paddingVertical: 10,
                                                paddingHorizontal: 8,
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <Text
                                                numberOfLines={2}
                                                ellipsizeMode="tail"
                                                style={{
                                                    fontSize: 12,
                                                    lineHeight: 16,
                                                    fontWeight: "600",
                                                    color: "#111827",
                                                    textAlign: "center",
                                                }}
                                            >
                                                {pack.packageName}
                                                {pack.qty > 1 ? ` (x${pack.qty})` : ""}
                                            </Text>
                                            <Text
                                                numberOfLines={1}
                                                style={{
                                                    fontSize: 11.5,
                                                    fontWeight: "500",
                                                    color: pack.isAddon
                                                        ? "#F97316"
                                                        : "#16A34A",
                                                    marginTop: 2,
                                                    textAlign: "center",
                                                }}
                                            >
                                                {pack.useOfPack}
                                            </Text>
                                            <Text
                                                numberOfLines={1}
                                                adjustsFontSizeToFit
                                                style={{
                                                    fontSize: 12.5,
                                                    fontWeight: "700",
                                                    color: "#111827",
                                                    marginTop: 4,
                                                    textAlign: "center",
                                                }}
                                            >
                                                Rs. {formatAmount(pack.totalPrice)}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* Day tag */}
                        {!!summary.dayTag && (
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    alignSelf: "flex-start",
                                    backgroundColor: "#FDE8E2",
                                    borderRadius: 14,
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                    marginTop: 10,
                                }}
                            >
                                <Ionicons
                                    name="repeat"
                                    size={12}
                                    color="#C2410C"
                                    style={{ marginRight: 4 }}
                                />
                                <Text
                                    style={{ fontSize: 12, fontWeight: "500", color: "#C2410C" }}
                                >
                                    {summary.dayTag}
                                </Text>
                            </View>
                        )}

                        {/* Next Order / Final Pause Notice (when subscription is paused) */}
                        {summary.isPackage && summary.isPaused && (
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "flex-start",
                                    backgroundColor: "#FFF5E9",
                                    borderRadius: 12,
                                    paddingHorizontal: 12,
                                    paddingVertical: 10,
                                    marginTop: 12,
                                }}
                            >
                                <View
                                    style={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: 4,
                                        backgroundColor: "#F97316",
                                        marginRight: 10,
                                        marginTop: 5,
                                    }}
                                />
                                <View style={{ flex: 1 }}>
                                    {summary.nextOrderDate && summary.confirmDate ? (
                                        <Text
                                            style={{
                                                fontSize: 12.5,
                                                lineHeight: 18,
                                                color: "#1F2937",
                                            }}
                                        >
                                            You will get your next order by{" "}
                                            <Text style={{ fontWeight: "700", color: "#111111" }}>
                                                {formatOrdinalLongDate(summary.nextOrderDate)}
                                            </Text>
                                            . Confirm it by{" "}
                                            <Text style={{ fontWeight: "700", color: "#111111" }}>
                                                {formatOrdinalLongDate(summary.confirmDate)}
                                            </Text>
                                            .
                                        </Text>
                                    ) : (
                                        <Text
                                            style={{
                                                fontSize: 12.5,
                                                lineHeight: 18,
                                                color: "#1F2937",
                                            }}
                                        >
                                            You won’t receive any further orders under this subscription, as you’ve paused deliveries until the final delivery date.
                                        </Text>
                                    )}
                                </View>
                            </View>
                        )}

                        <View
                            style={{
                                height: 1,
                                backgroundColor: "#E8E8EA",
                                marginTop: 14,
                                marginBottom: 14,
                            }}
                        />

                        {/* Info grid */}
                        <View style={{ flexDirection: "row" }}>
                            <InfoItem label="Delivery Time Slot" value={summary.timeSlot} />
                            <InfoItem label="Method" value={summary.method} />
                        </View>
                        <View style={{ flexDirection: "row", marginTop: 16 }}>
                            <InfoItem label="Plan" value={summary.plan} />
                            <InfoItem label="Orders Until" value={summary.ordersUntil} />
                        </View>

                        {/* Pause / Cancel (package subscription only; hidden when Cancelled or Finished) */}
                        {summary.isPackage && !summary.isCancelledOrFinished && (
                            <>
                                <View
                                    style={{
                                        height: 1,
                                        backgroundColor: "#E8E8EA",
                                        marginTop: 16,
                                        marginBottom: 14,
                                    }}
                                />
                                <View style={{ flexDirection: "row" }}>
                                    {summary.isPaused ? (
                                        <View style={{ flex: 1, marginRight: 10 }} />
                                    ) : (
                                        <TouchableOpacity
                                            activeOpacity={0.85}
                                            onPress={handlePauseSubscription}
                                            style={{
                                                flex: 1,
                                                height: 44,
                                                borderRadius: 22,
                                                backgroundColor: "#000000",
                                                justifyContent: "center",
                                                alignItems: "center",
                                                marginRight: 10,
                                            }}
                                        >
                                            <Text
                                                style={{
                                                    color: "#FFFFFF",
                                                    fontSize: 13,
                                                    fontWeight: "600",
                                                }}
                                            >
                                                Pause Subscription
                                            </Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        onPress={handleCancelSubscription}
                                        style={{
                                            flex: 1,
                                            height: 44,
                                            borderRadius: 22,
                                            borderWidth: 1,
                                            borderColor: "#DC2626",
                                            backgroundColor: "#FFFFFF",
                                            justifyContent: "center",
                                            alignItems: "center",
                                        }}
                                    >
                                        <Text
                                            style={{
                                                color: "#DC2626",
                                                fontSize: 13,
                                                fontWeight: "600",
                                            }}
                                        >
                                            Cancel Subscription
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        )}
                    </View>

                    {/* PREVIOUS ORDERS */}
                    <Text
                        style={{
                            fontSize: 17,
                            fontWeight: "700",
                            color: "#111111",
                            marginTop: 24,
                            marginBottom: 16,
                            paddingHorizontal: 4,
                        }}
                    >
                        Scheduled Previous Orders
                    </Text>

                    {orders.map((order) => (
                        <OrderCard key={order.id} order={order} onPress={handleViewDetails} />
                    ))}
                </ScrollView>
            )}
        </View>
    );
};

export default RecurringOrderDetails;