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

/*
  Add this to RootStackParamList in "@/types/types":
    RecurringOrderDetails: { recurringId: string };
  and register the screen in your navigator.
*/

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
    scheduleType: string;
    groupKey: string;
    deliveryType: string;
    // TODO: these three are not in the API yet — fill when available
    plan: string;
    packageName: string;
    packagePrice: string;
}

// scheduleType values: "One Time" | "Once a Week" | "Twice a Week" | (package — TODO)
// TODO: replace this check once you know how a Package Subscription is identified
const isPackageSubscription = (scheduleType: string) =>
    scheduleType.toLowerCase().includes("package");

const WEEK_ORDER = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

const CLOSED_STATUSES = ["delivered", "completed", "cancelled", "return"];

/* ------------------------------- helpers ---------------------------------- */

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
    if (s === "cancelled") {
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

            <View style={{ width: 1, height: 14, backgroundColor: "#E1E4E8" }} />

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

            <View style={{ width: 1, height: 14, backgroundColor: "#E1E4E8" }} />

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
            <Text style={{ fontSize: 13, color: "#60647A" }}>View Details</Text>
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
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            const load = async () => {
                try {
                    setLoading(true);
                    const response = await orderService.getOrderHistory();
                    const list = response?.data?.orderHistory;
                    if (response?.data?.status && Array.isArray(list)) {
                        const mapped: Order[] = list
                            .filter((bo: any) => {
                                const type = String(bo.scheduleType || "")
                                    .toLowerCase()
                                    .replace(/[\s_-]/g, "");
                                const key = String(bo.parentOrderId ?? bo.orderId ?? "");
                                return type !== "onetime" && key === String(recurringId);
                            })
                            .map((bo: any) => {
                                const rawStatus = bo.processStatus || "Pending";
                                const status = rawStatus.toLowerCase().includes("return")
                                    ? "Return"
                                    : rawStatus;
                                return {
                                    id: bo.orderId ? String(bo.orderId) : "N/A",
                                    status,
                                    orderDate: formatOrderDate(bo.createdAt),
                                    invoiceNumber: bo.invoiceNo || "N/A",
                                    deliveryDate: formatDeliveryDate(
                                        bo.scheduleDate || bo.sheduleDate,
                                    ),
                                    timeSlot: bo.scheduleTime || bo.sheduleTime || "N/A",
                                    total: bo.fullTotal ?? bo.total ?? 0,
                                    rawOrderDate: bo.createdAt,
                                    rawScheduleDate: bo.scheduleDate || bo.sheduleDate,
                                    scheduleType: String(bo.scheduleType || "").trim(),
                                    groupKey: String(bo.parentOrderId ?? bo.orderId ?? ""),
                                    deliveryType: bo.delivaryMethod || bo.deliveryMethod || "",
                                    // TODO: map when the API provides them
                                    plan: bo.plan || bo.planDuration || "",
                                    packageName: bo.packageName || "",
                                    packagePrice: bo.packagePrice || "",
                                };
                            })
                            .sort(
                                (a: Order, b: Order) =>
                                    new Date(b.rawOrderDate || 0).getTime() -
                                    new Date(a.rawOrderDate || 0).getTime(),
                            );
                        setOrders(mapped);
                    } else {
                        setOrders([]);
                    }
                } catch (error) {
                    console.log("Failed to load recurring order details: ", error);
                    setOrders([]);
                } finally {
                    setLoading(false);
                }
            };
            load();
        }, [recurringId]),
    );

    // ---- summary card data, derived from the grouped orders ----
    const summary = useMemo(() => {
        if (orders.length === 0) return null;

        const recent = orders[0]; // already sorted newest first
        const isPackage = isPackageSubscription(recent.scheduleType);

        const weekdays = Array.from(
            new Set(
                orders
                    .map((o) => (o.rawScheduleDate ? new Date(o.rawScheduleDate) : null))
                    .filter((d): d is Date => !!d && !isNaN(d.getTime()))
                    .map((d) => d.toLocaleDateString("en-US", { weekday: "long" })),
            ),
        ).sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));

        // latest scheduled date in the group
        // TODO: replace with the real plan end date when the API provides it
        const lastDate = orders.reduce<Date | null>((max, o) => {
            if (!o.rawScheduleDate) return max;
            const d = new Date(o.rawScheduleDate);
            if (isNaN(d.getTime())) return max;
            return !max || d > max ? d : max;
        }, null);

        const allClosed = orders.every((o) =>
            CLOSED_STATUSES.includes(o.status.toLowerCase()),
        );

        return {
            isPackage,
            title: isPackage
                ? "Package Subscription"
                : `${recent.scheduleType} Recurring Order`, // "Once a Week Recurring Order"
            status: allClosed ? "Finished" : "Active", // TODO: use real plan status
            packageLine: recent.packageName
                ? `${recent.packageName} · Rs. ${formatAmount(recent.packagePrice)} / per package`
                : "", // TODO
            dayTag: weekdays.length ? `Every ${weekdays.join(" & ")}` : "",
            timeSlot: recent.timeSlot,
            method: recent.deliveryType || "N/A",
            plan: recent.plan || "N/A", // TODO
            ordersUntil: formatUntilDate(lastDate),
        };
    }, [orders]);

    const handleViewDetails = (order: Order) => {
        navigation.navigate("OrderDetails", { orderId: order.id });
    };

    // TODO: wire up to your subscription APIs
    const handlePauseSubscription = () => { };
    const handleCancelSubscription = () => { };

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
                                    fontSize: 17,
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

                        {/* Package line (package subscription only) */}
                        {summary.isPackage && !!summary.packageLine && (
                            <Text style={{ fontSize: 13, color: "#565B70", marginTop: 4 }}>
                                {summary.packageLine}
                            </Text>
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

                        {/* Pause / Cancel (package subscription only) */}
                        {summary.isPackage && (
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