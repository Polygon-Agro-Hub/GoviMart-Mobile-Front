import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { Ionicons, FontAwesome6 } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import { SummaryRow } from "@/component/order/SummaryRow";
import { SameDayFreeDeliveryBanner } from "@/component/order/SameDayFreeDeliveryBanner";
import LoadingPage from "@/component/common/LoadingPage";
import { AlertModal } from "@/component/common/AlertModal";
import orderService from "@/services/order/order.service";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { PaymentGatewayFactory } from "@/services/payment/payment.factory";
import { UnifiedCheckoutSession } from "@/services/payment/payment.types";
import { PaymentCheckoutModal } from "@/component/payment/PaymentCheckoutModal";
import cardStorageService, {
  SavedCard,
} from "@/services/payment/cardStorageService";
import apiClient from "@/services/config-service/axio-config";
import { ENDPOINTS } from "@/services/config-service/endpoints";
import { getAuthHeader } from "@/services/config-service/auth-header";
import { MONTH_NAMES } from "@/constants/days_month";
import { TEMP_ALLOW_FULL_DAY_CONFIRM_WINDOW } from "@/constants/subscription";
import {
  isPastConfirmDeadline,
  DEADLINE_MESSAGE,
} from "@/utils/confirmDeadlineUtils";

type OrderConfirmationNavigationProp = StackNavigationProp<
  RootStackParamList,
  "OrderConfirmation"
>;
type OrderConfirmationRouteProp = RouteProp<
  RootStackParamList,
  "OrderConfirmation"
>;

interface Props {
  navigation: OrderConfirmationNavigationProp;
  route: OrderConfirmationRouteProp;
}

const formatLongDate = (raw: any): string => {
  if (!raw) return "N/A";
  if (raw instanceof Date || (typeof raw === "string" && /[TZ]/.test(raw))) {
    const parsed = raw instanceof Date ? raw : new Date(raw);
    if (!isNaN(parsed.getTime())) {
      const sl = new Date(parsed.getTime() + 5.5 * 60 * 60 * 1000);
      const day = String(sl.getUTCDate()).padStart(2, "0");
      return `${MONTH_NAMES[sl.getUTCMonth()]} ${day}, ${sl.getUTCFullYear()}`;
    }
  }
  const str = String(raw);
  const m = str.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (!m) return "N/A";
  return `${MONTH_NAMES[parseInt(m[2], 10) - 1]} ${m[3]}, ${m[1]}`;
};

const formatPlacedAt = (raw: any): { date: string; time: string } => {
  if (!raw) return { date: "", time: "" };
  const d = new Date(raw);
  if (isNaN(d.getTime())) return { date: "", time: "" };
  return {
    date: `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`,
    time: d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
};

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

const num = (v: any) => parseFloat(String(v ?? 0)) || 0;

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

const detectPayment = (order: any) => {
  const m = String(order?.paymentMethod || "")
    .trim()
    .toLowerCase();
  const paid =
    Number(order?.isPaid) === 1 ||
    order?.isPaid === true ||
    String(order?.isPaid) === "1";
  const hasCard = /card|payhere|online/.test(m);
  const hasCash = /cash|cod/.test(m);
  const hasCredit = m.includes("credit");
  const isCard = hasCard || (paid && !hasCash && !hasCredit);
  return { m, paid, isCard, isCash: hasCash, hasCredit };
};

const CardBrand: React.FC<{ brand?: string }> = ({ brand }) => {
  const b = (brand || "").toLowerCase();
  if (b.includes("visa")) {
    return (
      <Text
        style={{
          fontSize: 14,
          fontWeight: "900",
          fontStyle: "italic",
          color: "#1A1F71",
          marginRight: 8,
        }}
      >
        VISA
      </Text>
    );
  }
  // Mastercard (default)
  return (
    <View
      style={{
        width: 22,
        height: 14,
        marginRight: 8,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: "#EB001B",
        }}
      />
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: "#F79E1B",
          marginLeft: -6,
          opacity: 0.95,
        }}
      />
    </View>
  );
};

const ScheduleTile: React.FC<{
  icon: "calendar" | "clock";
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#F1F1F5",
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 10,
    }}
  >
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "#000",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 10,
      }}
    >
      <FontAwesome6
        name={icon === "calendar" ? "calendar-days" : "clock"}
        size={10}
        color="#FFF"
      />
    </View>
    <View>
      <Text style={{ fontSize: 11, color: "#747990" }}>{label}</Text>
      <Text
        style={{ fontSize: 12, fontWeight: "600", color: "#111", marginTop: 1 }}
      >
        {value}
      </Text>
    </View>
  </View>
);

const Divider: React.FC<{ my?: number }> = ({ my = 8 }) => (
  <View style={{ height: 1, backgroundColor: "#E1E7EE", marginVertical: my }} />
);

const OrderConfirmation: React.FC<Props> = ({ navigation, route }) => {
  const orderId = route.params?.orderId;
  const parentOrderId = route.params?.parentOrderId;
  const paramProcessOrderId = route.params?.processOrderId;
  const paramSheduleDate = route.params?.sheduleDate;
  const paramIsRecurring = Boolean(route.params?.isRecurring);
  const [order, setOrder] = useState<any>(null);
  const [packagesTotal, setPackagesTotal] = useState(0);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemsDiscount, setItemsDiscount] = useState(0);
  const [hasLiveItemPrices, setHasLiveItemPrices] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"confirm" | "cancel" | null>(
    null,
  );
  const newTotalRef = useRef<number | null>(null);
  const [rawPackagesData, setRawPackagesData] = useState<any[]>([]);
  const [rawItemsData, setRawItemsData] = useState<any[]>([]);
  const [deadlinePassed, setDeadlinePassed] = useState<boolean>(
    isPastConfirmDeadline(),
  );

  useEffect(() => {
    if (deadlinePassed) return;
    const id = setInterval(() => {
      if (isPastConfirmDeadline()) {
        setDeadlinePassed(true);
        clearInterval(id);
        Alert.alert("Time Expired", DEADLINE_MESSAGE);
      }
    }, 15000);
    return () => clearInterval(id);
  }, [deadlinePassed]);

  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successInvoiceNo, setSuccessInvoiceNo] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const paymentProcessingRef = useRef(false);
  const startPaymentProcessing = () => {
    paymentProcessingRef.current = true;
    setPaymentProcessing(true);
  };
  const stopPaymentProcessing = () => {
    paymentProcessingRef.current = false;
    setPaymentProcessing(false);
  };

  const userProfile = useSelector((state: RootState) => state.auth.userProfile);

  const [activeGateway, setActiveGateway] = useState<string>("payments_lk");
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [checkoutSession, setCheckoutSession] =
    useState<UnifiedCheckoutSession | null>(null);
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [pendingConfirmPayload, setPendingConfirmPayload] = useState<{
    orderId: string | number;
    processOrderId?: string | number;
    sheduleDate?: string;
    newTotal?: number;
    deliveryCharge?: number;
    isPaid?: number;
    syncMoneyPaid?: boolean;
  } | null>(null);

  useEffect(() => {
    const fetchActiveGateway = async () => {
      try {
        const headers = await getAuthHeader();
        const res = await apiClient.get(ENDPOINTS.PAYMENT.ACTIVE_GATEWAY, {
          headers,
        });
        if (res.data?.status && res.data?.data?.activeGateway) {
          setActiveGateway(res.data.data.activeGateway);
        }
      } catch {
        setActiveGateway("payments_lk");
      }
    };
    fetchActiveGateway();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadCard = async () => {
      try {
        const card = await cardStorageService.getSavedCard(userProfile?.id);
        if (isMounted) setSavedCard(card);
      } catch { }
    };
    loadCard();
    return () => {
      isMounted = false;
    };
  }, [userProfile?.id]);

  const groupPackagesFromRaw = (pkgList: any[]) => {
    const pkgMap = new Map<string, any>();
    pkgList.forEach((p: any) => {
      const key = String(p.packageId || p.displayName || p.id || "pkg");
      const qty = parseFloat(p.packageQty || p.qty || p.quantity) || 1;
      const existing = pkgMap.get(key);
      if (existing) {
        existing.qty += qty;
        return;
      }
      pkgMap.set(key, {
        id: key,
        name: p.displayName || p.packageName || p.name || "Package",
        icon: p.icon,
        image: p.image || p.packageImage,
        qty,
        unitPrice:
          typeof p.priceNum === "number"
            ? p.priceNum
            : num(String(p.productPrice || 0).replace(/Rs\.?|,/gi, "")),
        serviceFee: parseFloat(p.serviceFee) || 0,
        packingFee: parseFloat(p.packingFee) || 0,
      });
    });
    return Array.from(pkgMap.values());
  };

  useEffect(() => {
    const applyPackagesList = (pkgList: any[]) => {
      setRawPackagesData(pkgList);
      const grouped = groupPackagesFromRaw(pkgList);
      const total = grouped.reduce((sum, v) => sum + v.unitPrice * v.qty, 0);
      setPackagesTotal(total);
    };

    const applyItemsList = (items: any[]) => {
      setRawItemsData(items);

      let currentGrossTotal = 0;
      let currentDiscountTotal = 0;

      items.forEach((it) => {
        const qty = parseFloat(it.qty) || 1;
        const qtyInKg =
          String(it.unit || "kg").toLowerCase() === "g" ? qty / 1000 : qty;

        const storedPrice = parsePriceValue(it.price) ?? 0;
        const mktNormal = parsePriceValue(it.marketNormalPrice);
        const mktDisc = parsePriceValue(it.marketDiscountedPrice);

        const todayNormal =
          mktNormal != null && mktNormal > 0 ? mktNormal * qtyInKg : null;

        const todayNet =
          mktDisc != null && mktDisc > 0
            ? mktDisc * qtyInKg
            : mktNormal != null && mktNormal > 0
              ? mktNormal * qtyInKg
              : null;

        const net = todayNet ?? storedPrice;
        const hasPromo =
          todayNormal != null &&
          todayNet != null &&
          todayNormal - todayNet > 0.01;
        const gross = hasPromo ? todayNormal! : net;

        currentGrossTotal += gross;
        currentDiscountTotal += Math.max(0, gross - net);
      });

      setItemsTotal(currentGrossTotal);
      setItemsDiscount(currentDiscountTotal);
      setHasLiveItemPrices(items.length > 0);
    };

    const fetchData = async () => {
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
            if (payload.order) {
              setOrder(payload.order);
            }
            if (Array.isArray(payload.packages)) {
              applyPackagesList(payload.packages);
            }
            if (Array.isArray(payload.additionalItems)) {
              applyItemsList(payload.additionalItems);
            }
          }
          return;
        }

        const [orderRes, packagesRes, itemsRes] = await Promise.all([
          orderService.getOrderById(String(orderId)),
          orderService.getOrderPackages(String(orderId)),
          orderService.getOrderAdditionalItems(String(orderId)),
        ]);

        if (orderRes.data?.status) {
          setOrder(orderRes.data.order || orderRes.data.data || orderRes.data);
        }

        if (packagesRes.data?.status) {
          applyPackagesList((packagesRes.data.data || []) as any[]);
        }

        if (itemsRes.data?.status) {
          applyItemsList((itemsRes.data.data || []) as any[]);
        }
      } catch (err) {
        console.error("Error fetching order confirmation:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [orderId, parentOrderId, paramIsRecurring, paramSheduleDate]);


  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
        <CustomHeader
          showBackButton
          navigation={navigation}
          title="Order Confirmation"
        />
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <LoadingPage message="Loading Order..." fullScreen={false} />
        </View>
      </View>
    );
  }

  const rawInvoiceNo =
    order?.invoiceNo || order?.invNo || order?.invoiceNumber || "";
  const validExistingInvoiceNo = (() => {
    const s = String(rawInvoiceNo || "").trim();
    return s && s.toUpperCase() !== "NULL" && s !== "N/A" ? s : "";
  })();
  const invoiceNo = validExistingInvoiceNo || "N/A";
  const placed = formatPlacedAt(order?.createdAt);

  const isPickup =
    (order?.delivaryMethod || order?.deliveryType || "").toUpperCase() ===
    "PICKUP";

  const scheduleDate = formatLongDate(order?.sheduleDate);
  const scheduleTime =
    String(order?.sheduleTime || order?.scheduleTime || "").trim() || "N/A";

  const isCouponApplied = Number(order?.isCoupon) === 1;

  const isFreeDeliveryCoupon = Boolean(
    isCouponApplied &&
    order?.couponType &&
    (String(order.couponType).toLowerCase().includes("free") ||
      String(order.couponType).toLowerCase().includes("delivery")),
  );

  const productDiscount = hasLiveItemPrices
    ? itemsDiscount
    : num(order?.discount);
  const couponDiscount =
    isCouponApplied && !isFreeDeliveryCoupon ? num(order?.couponValue) : 0;

  const deliveryFee = num(
    order?.curDlvrCharge != null && order?.curDlvrCharge !== ""
      ? order.curDlvrCharge
      : order?.deliveryCharge,
  );


  const isPackageValue = order?.isPackage;
  const isZeroPackage =
    isPackageValue != null && String(isPackageValue).trim() !== ""
      ? Number(isPackageValue) === 0
      : packagesTotal === 0;
  const isDashServiceFee =
    String(order?.orderApp || order?.appName || "")
      .trim()
      .toLowerCase() === "dash" && isZeroPackage;

  const fullTotalVal = num(order?.fullTotal ?? order?.total);
  const deliveryChargeForCalc = deliveryFee;

  const additionalItemsTotal =
    rawItemsData.length > 0
      ? rawItemsData.reduce(
        (acc: number, it: any) => acc + (parsePriceValue(it.price) ?? 0),
        0,
      )
      : itemsTotal;

  const serviceFee = isDashServiceFee
    ? Math.max(0, fullTotalVal - deliveryChargeForCalc - additionalItemsTotal)
    : 0;

  const isSubscriptionOrder = ["subscription", "subcription"].includes(
    String(order?.ordType || "").trim().toLowerCase(),
  );
  const hasSameDaySubFreeDelivery = Boolean(
    !isSubscriptionOrder &&
    !isPickup &&
    order?.hasSameDaySubscriptionFreeDelivery,
  );
  const isFreeDeliveryApplied =
    isFreeDeliveryCoupon || hasSameDaySubFreeDelivery;

  const deliveryFeeCharged =
    !isPickup && !isFreeDeliveryApplied ? deliveryFee : 0;


  const hasLiveData = packagesTotal > 0 || itemsTotal > 0;
  const calculatedTotal = Math.max(
    0,
    packagesTotal +
    itemsTotal -
    productDiscount -
    couponDiscount +
    deliveryFeeCharged +
    serviceFee,
  );
  const orderFullTotal = hasLiveData
    ? calculatedTotal
    : hasSameDaySubFreeDelivery && deliveryFee > 0
      ? Math.max(0, num(order?.fullTotal ?? order?.total) - deliveryFee)
      : num(order?.fullTotal ?? order?.total);

  const preConfirmDeliveryFeeCharged =
    !isPickup && !isFreeDeliveryCoupon ? deliveryFee : 0;
  const preConfirmCalculatedTotal = Math.max(
    0,
    packagesTotal +
    itemsTotal -
    productDiscount -
    couponDiscount +
    preConfirmDeliveryFeeCharged +
    serviceFee,
  );
  const preConfirmOrderFullTotal = hasLiveData
    ? preConfirmCalculatedTotal
    : num(order?.fullTotal ?? order?.total);

  const pay = detectPayment(order);
  const creditPaid = num(order?.creditPaid);
  const isCardOrder = pay.isCard;
  const isCashOrder = pay.isCash;
  const creditApplied = Math.min(creditPaid, orderFullTotal);
  const remaining = Math.max(0, orderFullTotal - creditApplied);

  const isFullyPaidByCredit = creditApplied > 0 && remaining < 0.01;

  const isUnpaidCardOrder = isCardOrder && !pay.paid;

  const alreadyPaid =
    pay.paid && !isCashOrder
      ? num(order?.amount) > 0
        ? num(order?.amount)
        : creditPaid + num(order?.moneyPaid)
      : creditPaid;
  const refundAmount = isSubscriptionOrder
    ? 0
    : Math.round(Math.max(0, alreadyPaid - orderFullTotal) * 100) / 100;

  const extraDue =
    pay.paid && !isCashOrder
      ? Math.round(Math.max(0, orderFullTotal - alreadyPaid) * 100) / 100
      : 0;
  const hasExtraDue = extraDue >= 0.01;

  const gatewayAmount = isUnpaidCardOrder
    ? remaining
    : hasExtraDue
      ? extraDue
      : 0;
  const needsGateway = !isSubscriptionOrder && gatewayAmount >= 0.01;

  const cardRowAmount = hasExtraDue
    ? Math.max(0, remaining - extraDue)
    : remaining;

  const cardBrand: string =
    savedCard?.scheme || order?.cardBrand || order?.cardType || "Master";
  const cardLast4: string =
    savedCard?.last4 || order?.cardLast4 || order?.cardNumber || "";

  newTotalRef.current = hasLiveData ? orderFullTotal : null;

  const busy = submitting !== null;

  const isSubmitting =
    (submitting === "confirm" || paymentProcessing) &&
    !checkoutModalVisible &&
    !showSuccessOverlay;

  const extractConfirmedInvNo = (res: any): string => {
    const candidate =
      res?.data?.data?.invNo ??
      res?.data?.data?.invoiceNumber ??
      res?.data?.invNo ??
      "";
    const s = String(candidate || "").trim();
    return s && s.toUpperCase() !== "NULL" && s !== "N/A" ? s : "";
  };

  const showSuccess = (confirmedInvNo?: string) => {
    setSuccessInvoiceNo(confirmedInvNo || validExistingInvoiceNo);
    setShowSuccessOverlay(true);
  };

  const handlePaymentSuccess = async (confirmPayload?: any) => {

    startPaymentProcessing();
    setSubmitting("confirm");
    setCheckoutModalVisible(false);
    setCheckoutSession(null);

    const payload = confirmPayload ?? pendingConfirmPayload;
    if (!payload) {
      Alert.alert("Error", "Order details missing. Please contact support.");
      stopPaymentProcessing();
      setSubmitting(null);
      return;
    }

    try {

      const { syncMoneyPaid, ...apiPayload } = payload;


      const confirmRes = await orderService.confirmOrderWithLivePrices({
        ...apiPayload,
        isPaid: 1,
      });
      let resolvedConfirmedInv = extractConfirmedInvNo(confirmRes);


      if (syncMoneyPaid) {

        try {
          const syncRes = await orderService.confirmOrderWithLivePrices({
            orderId: apiPayload.orderId,
            processOrderId: apiPayload.processOrderId,
            ...(apiPayload.newTotal != null
              ? { newTotal: apiPayload.newTotal }
              : {}),
            ...(apiPayload.deliveryCharge != null
              ? { deliveryCharge: apiPayload.deliveryCharge }
              : {}),
            isPaid: 1,
          });
          if (!resolvedConfirmedInv) {
            resolvedConfirmedInv = extractConfirmedInvNo(syncRes);
          }
        } catch (syncErr: any) {
          console.warn(
            "moneyPaid sync call returned an error (ignored):",
            syncErr?.response?.data || syncErr,
          );
        }
      }

      setPendingConfirmPayload(null);
      showSuccess(resolvedConfirmedInv);
    } catch (err: any) {
      console.error(
        "Post-payment confirm order failed:",
        err?.response?.data || err,
      );
      Alert.alert(
        "Confirmation Error",
        "Your payment was received but the order could not be confirmed. Please contact support.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    } finally {
      stopPaymentProcessing();
      setSubmitting(null);
    }
  };

  const handlePaymentCancel = () => {
    if (paymentProcessingRef.current) return;
    setCheckoutModalVisible(false);
    setCheckoutSession(null);
    setPendingConfirmPayload(null);
    setSubmitting(null);
    Alert.alert(
      "Payment Cancelled",
      "The payment was not completed. Your order was not confirmed. You can try again.",
    );
  };

  const handleConfirm = async () => {
    if (submitting) return;


    if (isPastConfirmDeadline()) {
      setDeadlinePassed(true);
      Alert.alert("Time Expired", DEADLINE_MESSAGE, [{ text: "OK" }]);
      return;
    }

    if (Number(order?.isConfirmed) === 1) {
      Alert.alert(
        "Already Confirmed!",
        "You have already confirmed this order. You cannot make any further changes.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
      return;
    }

    const liveTotal = newTotalRef.current;
    const effectiveOrderId = parentOrderId
      ? String(parentOrderId)
      : order?.orderId
        ? String(order.orderId)
        : orderId
          ? String(orderId)
          : "";
    const resolvedScheduleDate =
      paramSheduleDate ||
      (order?.sheduleDate ? String(order.sheduleDate).slice(0, 10) : undefined);
    const processOrderId =
      paramProcessOrderId ??
      order?.processOrderId ??
      order?.proOrderId ??
      (paramIsRecurring ? undefined : order?.id || orderId);

    if (needsGateway) {
      const confirmPayload = {
        orderId: effectiveOrderId,
        processOrderId: processOrderId || undefined,
        ...(resolvedScheduleDate ? { sheduleDate: resolvedScheduleDate } : {}),
        ...(liveTotal != null ? { newTotal: liveTotal } : {}),
        ...(hasSameDaySubFreeDelivery ? { deliveryCharge: 0 } : {}),
        isPaid: 1,
        ...(hasExtraDue ? { syncMoneyPaid: true } : {}),
      };
      setPendingConfirmPayload(confirmPayload);
      setSubmitting("confirm");

      const description = hasExtraDue
        ? `Polygon Order Price Difference - ${invoiceNo}`
        : `Polygon Order Payment - ${invoiceNo}`;

      if (savedCard) {
        setSubmitting(null);
        navigation.navigate("PlaceMyOrderCard", {
          flowType: "order_confirmation",
          paymentAmount: gatewayAmount,
          totalAmount: liveTotal || gatewayAmount,
          savedCard,
          reviewPayload: confirmPayload,
          invoiceNumber: invoiceNo,
        });
        return;
      }

      try {
        const adapter = PaymentGatewayFactory.getAdapter(activeGateway as any);

        const session = await adapter.initiatePayment({
          orderId: String(processOrderId || effectiveOrderId),
          amount: gatewayAmount,
          paymentType: "order",
          itemsDescription: description,
        });

        setCheckoutSession(session);
        setCheckoutModalVisible(true);
      } catch (err: any) {
        setSubmitting(null);
        Alert.alert(
          "Payment Error",
          err?.response?.data?.message ||
          err?.message ||
          "Failed to start payment. Please try again.",
        );
      }
      return;
    }

    try {
      setSubmitting("confirm");
      let confirmedInvNo = "";
      if (effectiveOrderId || processOrderId) {
        const confirmRes = await orderService.confirmOrderWithLivePrices({
          orderId: effectiveOrderId || orderId,
          processOrderId: processOrderId || undefined,
          ...(resolvedScheduleDate ? { sheduleDate: resolvedScheduleDate } : {}),
          ...(liveTotal != null ? { newTotal: liveTotal } : {}),
          ...(hasSameDaySubFreeDelivery ? { deliveryCharge: 0 } : {}),
          ...(isUnpaidCardOrder ? { isPaid: 1 } : {}),
        });
        confirmedInvNo = extractConfirmedInvNo(confirmRes);
      }
      showSuccess(confirmedInvNo);
    } catch (err: any) {
      console.error("Confirm order failed:", err?.response?.data || err);
      Alert.alert(
        "Could not confirm",
        err?.response?.data?.message || "Please try again.",
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleCancel = () => {
    const effectiveOrderId = parentOrderId
      ? String(parentOrderId)
      : order?.orderId
        ? String(order.orderId)
        : orderId
          ? String(orderId)
          : "";
    const processOrderId =
      paramProcessOrderId ??
      order?.processOrderId ??
      order?.proOrderId ??
      (paramIsRecurring ? undefined : order?.id || orderId);

    const pkgs = groupPackagesFromRaw(rawPackagesData);

    const alacarts = rawItemsData.map((it: any) => {
      const qty = parseFloat(it.qty) || 1;
      const unit = it.unit || "kg";
      const qtyInKg = String(unit).toLowerCase() === "g" ? qty / 1000 : qty;
      const storedPrice = parsePriceValue(it.price) ?? 0;
      const mktNormal = parsePriceValue(it.marketNormalPrice);
      const mktDiscounted = parsePriceValue(it.marketDiscountedPrice);

      const todayNormal =
        mktNormal != null && mktNormal > 0 ? mktNormal * qtyInKg : null;
      const todayNet =
        mktDiscounted != null && mktDiscounted > 0
          ? mktDiscounted * qtyInKg
          : mktNormal != null && mktNormal > 0
            ? mktNormal * qtyInKg
            : null;

      const net = todayNet ?? storedPrice;
      const hasCurrentPromo =
        todayNormal != null && todayNet != null && todayNormal - todayNet > 0.01;
      const origPrice = hasCurrentPromo ? todayNormal! : undefined;

      return {
        id: String(it.id || it.productId || "item"),
        name: it.displayName || it.name || "Item",
        image: it.image,
        weight: `${qty} ${unit}`,
        price: net,
        originalPrice: origPrice,
      };
    });

    const isCardOrOnline = pay.isCard;
    const isCashMethod = pay.isCash;

    const initialPaidAmount =
      num(order?.amount) > 0 ? num(order?.amount) : preConfirmOrderFullTotal;
    const creditPaidVal = num(order?.creditPaid);

    const totalPaidCredit = creditPaidVal || 0;
    const processOrderTotal = preConfirmOrderFullTotal;
    const remainingAfterCredit = Math.max(
      0,
      processOrderTotal - totalPaidCredit,
    );

    const cancelExtraDue =
      pay.paid && !isCashOrder
        ? Math.round(Math.max(0, preConfirmOrderFullTotal - alreadyPaid) * 100) / 100
        : 0;
    const hasCancelExtraDue = cancelExtraDue >= 0.01;

    const cardPaidBefore =
      pay.paid && !isCashMethod
        ? Math.max(0, alreadyPaid - totalPaidCredit)
        : 0;

    const totalPaidCard = Math.max(
      0,
      Math.min(
        cardPaidBefore,
        remainingAfterCredit - (hasCancelExtraDue ? cancelExtraDue : 0),
      ),
    );

    const totalCardDue =
      (isCardOrOnline && !pay.paid ? remainingAfterCredit : 0) +
      (hasCancelExtraDue ? cancelExtraDue : 0);

    const totalCashDue = isCashMethod && !pay.paid ? remainingAfterCredit : 0;

    let refundCreditAmount = 0;
    if (isCardOrOnline) {
      refundCreditAmount = totalPaidCredit;
    } else if (pay.hasCredit && !isCashMethod) {
      refundCreditAmount =
        totalPaidCredit > 0 ? totalPaidCredit : processOrderTotal;
    } else {
      refundCreditAmount = totalPaidCredit > 0 ? totalPaidCredit : 0;
    }

    const isPkgVal = order?.isPackage;
    const isAlaCarteOnlyOrder =
      isPkgVal != null &&
      String(isPkgVal).trim() !== "" &&
      Number(isPkgVal) === 0;
    const hasOrderAlacart =
      alacarts.length > 0 || rawItemsData.length > 0 || isAlaCarteOnlyOrder;

    const resolvedCancelScheduleDate =
      paramSheduleDate ||
      (order?.sheduleDate ? String(order.sheduleDate).slice(0, 10) : undefined);

    navigation.navigate("OrderConfirmedOrderCancelScreen", {
      orderId: effectiveOrderId,
      processOrderId: processOrderId ? String(processOrderId) : undefined,
      sheduleDate: resolvedCancelScheduleDate,
      isRecurring: paramIsRecurring,
      isPaid: pay.paid,
      hasAlaCarte: hasOrderAlacart,
      hasAlacart: hasOrderAlacart,
      packages: pkgs,
      alaCarteItems: alacarts,
      totalPaid: initialPaidAmount,
      totalPaidCard,
      totalCardDue,
      totalPaidCredit,
      totalCashDue,
      processOrderTotal,
      paymentMethod: order?.paymentMethod || "cash",
      refundCreditAmount,
      serviceFee,
      couponDiscount,
      deliveryFee,
      isFreeDeliveryCoupon,
      isPickup,
      isSubscription: isSubscriptionOrder,
      subscriptionRefundDate: order?.subscriptionRefundDate || null,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <CustomHeader
        showBackButton
        navigation={navigation}
        title="Order Confirmation"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 15,
          paddingTop: 6,
          paddingBottom: 20,
        }}
      >


        {/* NOTICE */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            backgroundColor: "#EEF3FF",
            borderRadius: 12,
            padding: 12,
            marginBottom: 14,
          }}
        >
          <Ionicons
            name="information-circle"
            size={16}
            color="#111"
            style={{ marginTop: 1, marginRight: 8 }}
          />
          <Text
            style={{ flex: 1, fontSize: 11, color: "#111", lineHeight: 16 }}
          >
            Review & confirm your updated order details below by 6:00 PM today.
            Please confirm to proceed with scheduling or cancel if no longer
            needed.
          </Text>
        </View>

        {/* SCHEDULE */}
        <ScheduleTile
          icon="calendar"
          label="Schedule Date"
          value={scheduleDate}
        />
        <ScheduleTile
          icon="clock"
          label="Schedule Time Slot"
          value={scheduleTime}
        />

        {hasSameDaySubFreeDelivery && (
          <SameDayFreeDeliveryBanner
            scheduledDate={order?.matchedSubscriptionDate || order?.sheduleDate}
          />
        )}

        {/* UPDATED ORDER SUMMARY */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
            marginBottom: 6,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: "#111" }}>
            Updated Order Summery
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              const targetId = orderId || parentOrderId;
              if (targetId) {
                navigation.navigate("ConfirmOrderDetailsScreen", {
                  orderId: String(targetId),
                  parentOrderId: parentOrderId ? String(parentOrderId) : undefined,
                  processOrderId: paramProcessOrderId ?? order?.processOrderId ?? null,
                  sheduleDate:
                    paramSheduleDate ||
                    (order?.sheduleDate ? String(order.sheduleDate).slice(0, 10) : undefined),
                  isRecurring: paramIsRecurring,
                });
              }
            }}
          >
            <Text
              style={{
                fontSize: 11,
                color: "#0066FF",
                textDecorationLine: "underline",
              }}
            >
              View Order Details
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={{
            borderWidth: 1,
            borderColor: "#DDE3E8",
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: 12,
            marginBottom: 14,
          }}
        >
          {packagesTotal > 0 &&
            (() => {
              const summaryPackages = groupPackagesFromRaw(rawPackagesData);
              if (summaryPackages.length > 0) {
                return summaryPackages.map((pkg) => (
                  <SummaryRow
                    key={pkg.id}
                    label={pkg.name}
                    value={`Rs. ${formatAmount(pkg.unitPrice * pkg.qty)}`}
                  />
                ));
              }
              return (
                <SummaryRow
                  label={order?.packageName || "Package"}
                  value={`Rs. ${formatAmount(packagesTotal)}`}
                />
              );
            })()}
          {itemsTotal > 0 && (
            <SummaryRow
              label="Ala Carte Items"
              value={`Rs. ${formatAmount(itemsTotal)}`}
            />
          )}
          {productDiscount > 0 && (
            <SummaryRow
              label="Discount"
              value={`- Rs. ${formatAmount(productDiscount)}`}
            />
          )}
          {couponDiscount > 0 && (
            <SummaryRow
              label="Coupon Discount"
              value={`- Rs. ${formatAmount(couponDiscount)}`}
            />
          )}
          {!isPickup && (
            <SummaryRow
              label={
                isFreeDeliveryCoupon
                  ? "Delivery Fee (Coupon Applied!)"
                  : "Delivery Fee"
              }
              value={`+ Rs. ${formatAmount(isFreeDeliveryApplied ? 0 : deliveryFee)}`}
              rightComponent={
                hasSameDaySubFreeDelivery ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {deliveryFee > 0 && (
                      <Text
                        style={{
                          fontSize: 13.5,
                          color: "#6B7280",
                          textDecorationLine: "line-through",
                        }}
                      >
                        + Rs. {formatAmount(deliveryFee)}
                      </Text>
                    )}
                    <View
                      style={{
                        backgroundColor: "#D1FAE5",
                        borderRadius: 10,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: "#0F7A55",
                        }}
                      >
                        FREE
                      </Text>
                    </View>
                  </View>
                ) : undefined
              }
            />
          )}
          {isDashServiceFee && (
            <SummaryRow
              label="Service Fee"
              value={`+ Rs. ${formatAmount(serviceFee)}`}
            />
          )}

          <Divider my={6} />

          <SummaryRow
            label="Total"
            value={`Rs. ${formatAmount(orderFullTotal)}`}
            bold
          />
        </View>

        {/* PAYMENT NOTICE */}
        {isSubscriptionOrder ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#95F8DE4D",
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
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
              style={{ flex: 1, fontSize: 12, color: "#1F7A3A", lineHeight: 16 }}
            >
              You have already paid for this subscription, so you won’t be charged
              again today!
            </Text>
          </View>
        ) : hasExtraDue ? (
          <View
            style={{
              backgroundColor: "#EEF3FF",
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <Text style={{ fontSize: 11, color: "#111", lineHeight: 16 }}>
              Prices changed since you placed this order. The extra{" "}
              <Text style={{ fontWeight: "700" }}>
                Rs. {formatAmount(extraDue)}
              </Text>{" "}
              will be{" "}
              {savedCard
                ? "charged to your saved card"
                : "paid via the secure payment gateway"}{" "}
              when you confirm.
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#FFF",
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                marginTop: 8,
              }}
            >
              {savedCard ? (
                <>
                  <CardBrand brand={cardBrand} />
                  <Text style={{ fontSize: 11, color: "#111" }}>
                    {/visa/i.test(cardBrand) ? "Visa" : "Master"} ●●●●{" "}
                    {String(cardLast4).slice(-4)}
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="card-outline"
                    size={16}
                    color="#0066FF"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={{ fontSize: 11, fontWeight: "600", color: "#111" }}>
                    Pay via Payment Gateway (Card)
                  </Text>
                </>
              )}
            </View>
          </View>
        ) : isCardOrder ? (
          isUnpaidCardOrder ? (
            remaining > 0 ? (
              <View
                style={{
                  backgroundColor: "#EEF3FF",
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 14,
                }}
              >
                <Text style={{ fontSize: 11, color: "#111", lineHeight: 16 }}>
                  {savedCard ? (
                    <>
                      You will be charged{" "}
                      <Text style={{ fontWeight: "700" }}>
                        Rs. {formatAmount(remaining)}
                      </Text>{" "}
                      upon clicking confirm using your saved card.
                    </>
                  ) : (
                    <>
                      You will be redirected to the secure payment gateway to pay{" "}
                      <Text style={{ fontWeight: "700" }}>
                        Rs. {formatAmount(remaining)}
                      </Text>{" "}
                      upon clicking confirm.
                    </>
                  )}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#FFF",
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    marginTop: 8,
                  }}
                >
                  {savedCard ? (
                    <>
                      <CardBrand brand={cardBrand} />
                      <Text style={{ fontSize: 11, color: "#111" }}>
                        {/visa/i.test(cardBrand) ? "Visa" : "Master"} ●●●●{" "}
                        {String(cardLast4).slice(-4)}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons
                        name="card-outline"
                        size={16}
                        color="#0066FF"
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={{ fontSize: 11, fontWeight: "600", color: "#111" }}
                      >
                        Pay via Payment Gateway (Card)
                      </Text>
                    </>
                  )}
                </View>
              </View>
            ) : (
              // Card order not paid, but credit balance covers everything
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#E8F9EC",
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 14,
                }}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color="#1F7A3A"
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={{ flex: 1, fontSize: 11, color: "#1F7A3A", lineHeight: 16 }}
                >
                  Your order is fully covered by your credit balance.
                </Text>
              </View>
            )
          ) : isFullyPaidByCredit ? null : (
            // Card order paid online (hidden when credit paid everything)
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#E8F9EC",
                borderRadius: 12,
                padding: 12,
                marginBottom: 14,
              }}
            >
              <Ionicons
                name="checkmark-circle"
                size={16}
                color="#1F7A3A"
                style={{ marginRight: 8 }}
              />
              <Text
                style={{ flex: 1, fontSize: 11, color: "#1F7A3A", lineHeight: 16 }}
              >
                This order has been paid online.
              </Text>
            </View>
          )
        ) : pay.paid && !isCashOrder ? (
          // Paid with credit, no price increase
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#E8F9EC",
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <Ionicons
              name="checkmark-circle"
              size={16}
              color="#1F7A3A"
              style={{ marginRight: 8 }}
            />
            <Text
              style={{ flex: 1, fontSize: 11, color: "#1F7A3A", lineHeight: 16 }}
            >
              Your order is fully covered by your credit balance.
            </Text>
          </View>
        ) : (
          // Cash order
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#E8F9EC",
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <Ionicons
              name="checkmark"
              size={16}
              color="#1F7A3A"
              style={{ marginRight: 8 }}
            />
            <Text
              style={{ flex: 1, fontSize: 11, color: "#1F7A3A", lineHeight: 16 }}
            >
              Once you accepted this order you can pay upon{" "}
              {isPickup ? "pickup" : "delivery"}.
            </Text>
          </View>
        )}

        {/* PAYMENT SUMMARY */}
        {!isSubscriptionOrder && (
          <View
            style={{
              borderWidth: 1,
              borderColor: "#DDE3E8",
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingTop: 12,
              paddingBottom: 12,
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: "#111",
                marginBottom: 12,
              }}
            >
              Payment Summery
            </Text>

            {creditApplied > 0 && (
              <SummaryRow
                label="Paid By Polygon Wallet"
                value={`Rs. ${formatAmount(creditApplied)}`}
                icon="wallet"
                iconColor="#8D5B4C"
              />
            )}

            {isCardOrder && cardRowAmount > 0 && (
              <SummaryRow
                label={pay.paid ? "Paid with Card" : "Pay with Card"}
                value={`Rs. ${formatAmount(cardRowAmount)}`}
                icon="credit-card"
                iconColor="#0088FF"
              />
            )}

            {hasExtraDue && (
              <SummaryRow
                label="Pay with Card"
                value={`Rs. ${formatAmount(extraDue)}`}
                icon="credit-card"
                iconColor="#0088FF"
                valueColor="#FF9114"
              />
            )}

            {!isCardOrder && isCashOrder && remaining > 0 && (
              <SummaryRow
                label="Pay with Cash"
                value={`Rs. ${formatAmount(remaining)}`}
                icon="money-bill-wave"
                iconColor="#00B83D"
                valueColor="#FF9114"
              />
            )}

            <View style={{ height: 4 }} />

            <SummaryRow
              label="Total"
              value={`Rs. ${formatAmount(orderFullTotal)}`}
              bold
            />
          </View>
        )}

        {/* REFUND NOTICE: new total is lower than the amount already paid */}
        {refundAmount > 0 && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#F1F1F5",
              borderRadius: 12,
              padding: 12,
              marginBottom: 20,
            }}
          >
            <Ionicons
              name="information-circle"
              size={18}
              color="#111"
              style={{ marginRight: 10 }}
            />
            <Text style={{ flex: 1, fontSize: 11, color: "#111", lineHeight: 16 }}>
              Once you accept the order, Rs. {formatAmount(refundAmount)} will be
              refunded to your Polygon Wallet.
            </Text>
          </View>
        )}

        {/* ACTIONS */}
        <TouchableOpacity
          activeOpacity={0.7}
          disabled={busy}
          onPress={handleCancel}
          style={{
            height: 44,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: "#E5E7EB",
            backgroundColor: "#FFF",
            justifyContent: "center",
            alignItems: "center",
            marginBottom: 12,
            opacity: busy && submitting !== "cancel" ? 0.5 : 1,
          }}
        >
          {submitting === "cancel" ? (
            <ActivityIndicator size="small" color="#FF3B30" />
          ) : (
            <Text style={{ fontSize: 13, fontWeight: "600", color: "#FF3B30" }}>
              Cancel My Order
            </Text>
          )}
        </TouchableOpacity>

        {/* Not disabled after 6 PM on purpose */}
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={busy}
          onPress={handleConfirm}
          style={{
            height: 44,
            borderRadius: 22,
            backgroundColor: "#000",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {submitting === "confirm" ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={{ fontSize: 13, fontWeight: "600", color: "#FFF" }}>
              {needsGateway
                ? `Pay Rs. ${formatAmount(gatewayAmount)} & Confirm Order`
                : "Confirm & Accept My Order"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>


      <Modal visible={isSubmitting} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.55)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              paddingVertical: 36,
              paddingHorizontal: 40,
              alignItems: "center",
              minWidth: 220,
            }}
          >
            <ActivityIndicator size="large" color="#000000" />
            <Text
              style={{
                marginTop: 16,
                fontSize: 15,
                fontWeight: "600",
                color: "#000000",
                textAlign: "center",
              }}
            >
              Confirming your order...
            </Text>
          </View>
        </View>
      </Modal>

      {/* Payment Gateway Checkout Modal */}
      {checkoutSession && (
        <PaymentCheckoutModal
          visible={checkoutModalVisible}
          gatewayName={checkoutSession.gateway}
          checkoutUrl={checkoutSession.checkoutUrl}
          postBody={checkoutSession.postBody}
          orderId={checkoutSession.orderId}
          amount={checkoutSession.amount}
          customerAddress={checkoutSession.customerAddress}
          onSuccess={(_orderId) => handlePaymentSuccess()}
          onCancel={(_orderId) => handlePaymentCancel()}
          onClose={() => {
            setCheckoutModalVisible(false);
            if (paymentProcessingRef.current) return;
            setCheckoutSession(null);
            setPendingConfirmPayload(null);
            setSubmitting(null);
          }}
        />
      )}

      {/* Success alert — shown briefly after the order is confirmed */}
      <AlertModal
        visible={showSuccessOverlay}
        type="success"
        title="Successful!"
        message={
          successInvoiceNo || validExistingInvoiceNo
            ? `Your order ${successInvoiceNo || validExistingInvoiceNo}\nconfirmed successfully.`
            : "Your order has been\nconfirmed successfully."
        }
        autoClose={true}
        duration={2500}
        onClose={() => {
          setShowSuccessOverlay(false);
          navigation.reset({
            index: 0,
            routes: [{ name: "Home" }],
          });
        }}
      />
    </View>
  );
};

export default OrderConfirmation;