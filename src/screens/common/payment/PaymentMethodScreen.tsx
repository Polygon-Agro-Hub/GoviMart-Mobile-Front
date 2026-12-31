import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  BackHandler,
  Modal,
  ActivityIndicator,
  AppState,
  AppStateStatus,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import { RootStackParamList } from "@/types/types";
import { RootState } from "@/store";
import { CartState, clearCart } from "@/store/cartSlice";
import { updateUserProfile } from "@/store/authSlice";
import CustomHeader from "@/component/common/CustomHeader";
import { PaymentOptionCard } from "@/component/payment/PaymentOptionCard";
import PaymentMethodSummary from "@/component/payment/PaymentMethodSummary";
import customerService from "@/services/customer/customer.service";
import orderService from "@/services/order/order.service";
import productService from "@/services/product/product.service";
import CouponModal from "@/component/coupon/CouponModal";
import AppliedCouponCard from "@/component/coupon/AppliedCouponCard";
import UnavailableItemsModal from "@/component/common/UnavailableItemsModal";
import BackConfirmationModal from "@/component/common/BackConfirmationModal";
import cardStorageService, {
  SavedCard,
} from "@/services/payment/cardStorageService";
import { PaymentCheckoutModal } from "@/component/payment/PaymentCheckoutModal";
import { PaymentGatewayFactory } from "@/services/payment/payment.factory";
import { UnifiedCheckoutSession } from "@/services/payment/payment.types";
import { PaymentsLkAdapter } from "@/services/payment/payments-lk.adapter";
import { getMinDeliveryDate } from "@/component/common/CustomCalendarModal";
import {
  OrderProcessingModal,
  ProcessingStep,
  UnconfirmedStateProps,
} from "@/component/common/OrderProcessingModal";
import { orderRecoveryService } from "@/services/order/orderRecovery.service";
import { MONTH_NAMES } from "@/constants/days_month";
import OrderItemsAccordion from "@/component/order/OrderItemsAccordion";

type PaymentMethodNavigationProp = StackNavigationProp<
  RootStackParamList,
  "PaymentMethod"
>;

type PaymentMethodRouteProp = RouteProp<RootStackParamList, "PaymentMethod">;

interface Props {
  navigation: PaymentMethodNavigationProp;
  route: PaymentMethodRouteProp;
}

type PaymentType = "cash" | "card";
type SelectedPaymentOption = "wallet" | "cash" | "card";

let paymentSessionEndTime: number | null = null;

const ALACARTE_GAP_DAYS = 2;
const NORMAL_GAP_DAYS = 3;
const WHOLESALE_GAP_DAYS = 2;
const PACKAGE_GAP_DAYS = 2;

const CHECKOUT_PROCESSING_STEPS: ProcessingStep[] = [
  { id: "validate", label: "Validating order items & pricing" },
  { id: "payment", label: "Awaiting Payment..." },
  { id: "create", label: "Creating order" },
  { id: "invoice", label: "Finalizing order details" },
];

const getOrdinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const parseDateOnly = (val: any): Date | null => {
  if (!val) return null;
  if (val instanceof Date) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  const s = String(val).trim().replace(/\//g, "-");
  if (s.includes("-")) {
    const parts = s.split("T")[0].split("-");
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m, d);
      }
    }
  }

  const englishMonths: Record<string, number> = {
    january: 0,
    jan: 0,
    february: 1,
    feb: 1,
    march: 2,
    mar: 2,
    april: 3,
    apr: 3,
    may: 4,
    june: 5,
    jun: 5,
    july: 6,
    jul: 6,
    august: 7,
    aug: 7,
    september: 8,
    sep: 8,
    sept: 8,
    october: 9,
    oct: 9,
    november: 10,
    nov: 10,
    december: 11,
    dec: 11,
  };

  const match = s.match(/^([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (match) {
    const monthName = match[1].toLowerCase();
    const day = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    if (englishMonths[monthName] !== undefined && !isNaN(day) && !isNaN(year)) {
      return new Date(year, englishMonths[monthName], day);
    }
  }

  const parsed = new Date(s);
  return isNaN(parsed.getTime())
    ? null
    : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const PaymentMethod: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const userProfile = useSelector(
    (state: RootState) => state.auth?.userProfile,
  );
  const orderContext = route.params?.orderContext;
  const isSubscription = Boolean(
    orderContext?.isSubscription && orderContext?.subscriptionPlan,
  );
  const resolvedIsFinalizeImdt = isSubscription
    ? 1
    : orderContext?.isFinalizeImdt === 1
      ? 1
      : 0;
  const subscriptionOrderFields = isSubscription
    ? {
      cartId: 0,
      isSubscription: true,
      subscriptionPackageId: orderContext?.packages?.[0]?.id,
      subscriptionPlan: orderContext?.subscriptionPlan,
      ...(orderContext?.addOnPackageIds?.length
        ? { addOnPackageIds: orderContext.addOnPackageIds }
        : {}),
    }
    : {};
  const isNavigatingAwayRef = useRef(false);
  const isOrderFinalizedRef = useRef(false);
  const isSessionExpiredRef = useRef(false);
  const isTimerStoppedRef = useRef(false);
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const isCreatingOrderRef = useRef(false);
  const checkoutStartedAtRef = useRef<number>(Date.now());
  const timerIntervalRef = useRef<any>(null);
  const sessionExpiredTimeoutRef = useRef<any>(null);
  const [backConfirmVisible, setBackConfirmVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);
  const [isReconciling, setIsReconciling] = useState(false);
  const [unconfirmedState, setUnconfirmedState] =
    useState<UnconfirmedStateProps | null>(null);

  const stopSessionCountdown = useCallback(() => {
    isTimerStoppedRef.current = true;
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (sessionExpiredTimeoutRef.current) {
      clearTimeout(sessionExpiredTimeoutRef.current);
      sessionExpiredTimeoutRef.current = null;
    }
    paymentSessionEndTime = null;
  }, []);

  const clearSessionTimers = useCallback(() => {
    stopSessionCountdown();
    setIsConfirming(false);
  }, [stopSessionCountdown]);

  const navigateToOrigin = useCallback(() => {
    if (isSubscription) {
      const state = navigation.getState?.();
      const routes = state?.routes || [];
      const viewPkgIdx = routes.map((r) => r.name).lastIndexOf("SubuscriptionCart");
      if (viewPkgIdx !== -1) {
        const stepsBack = routes.length - 1 - viewPkgIdx;
        if (stepsBack > 0) {
          navigation.pop(stepsBack);
          return;
        }
      }

      const subPkg = orderContext?.packages?.[0];
      if (subPkg?.id) {
        navigation.reset({
          index: 1,
          routes: [
            { name: "Home" },
            {
              name: "SubuscriptionCart",
              params: {
                packageId: subPkg.id,
                packageName: subPkg.name || "Package",
                image: subPkg.image || "",
                price: Number(subPkg.price) || 0,
                packageType: subPkg.packageType || "Recurring",
                endDate: subPkg.endDate || undefined,
              },
            },
          ],
        });
        return;
      }

      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }
      navigation.navigate("Home");
      return;
    }
    navigation.navigate("MyCart");
  }, [isSubscription, orderContext, navigation]);

  const handleSessionExpiry = useCallback(() => {
    if (
      isOrderFinalizedRef.current ||
      isSessionExpiredRef.current ||
      isTimerStoppedRef.current
    ) {
      return;
    }
    isSessionExpiredRef.current = true;
    setIsSessionExpired(true);
    isNavigatingAwayRef.current = true;
    setIsConfirming(false);
    setSubmitting(false);

    clearSessionTimers();
    setCheckoutModalVisible(false);
    setCouponModalVisible(false);
    setUnavailableModalVisible(false);
    setBackConfirmVisible(false);
    pendingOrderPayloadRef.current = null;
    setPendingOrderPayload(null);

    Alert.alert(
      "Session Expired",
      isSubscription
        ? "Your payment session has expired. You are being redirected back to the package."
        : "Your payment session has expired. You are being redirected to your cart.",
      [
        {
          text: "OK",
          onPress: navigateToOrigin,
        },
      ],
      { cancelable: false },
    );
  }, [clearSessionTimers, isSubscription, navigateToOrigin]);

  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [selectedCardOption, setSelectedCardOption] = useState<
    "saved_card" | "new_card"
  >("saved_card");
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [checkoutSession, setCheckoutSession] =
    useState<UnifiedCheckoutSession | null>(null);
  const [pendingOrderPayload, setPendingOrderPayload] = useState<any>(null);
  const pendingOrderPayloadRef = useRef<any>(null);

  useEffect(() => {
    const checkPendingRecovery = async () => {
      try {
        const pending = await orderRecoveryService.getPendingOrder();
        if (
          pending &&
          pending.isPaid &&
          pending.flowType === "checkout" &&
          Date.now() - pending.timestamp < 10 * 60 * 1000
        ) {
          const check = await orderRecoveryService.reconcileCheckoutOrder(
            pending.amount,
          );
          if (check.reconciled && check.orderData) {
            await orderRecoveryService.clearPendingOrder();
            clearSessionTimers();
            if (!isSubscription) dispatch(clearCart());
            navigation.navigate("OrderConfirmed", {
              orderId: check.orderData.orderId,
              processOrderId: check.orderData.processOrderId,
              invoiceNumber: check.orderData.invoiceNumber,
              total: check.orderData.total || pending.amount,
              couponValue: 0,
              orderContext: {
                ...orderContext,
                paymentMethod: "card",
                savedCard: savedCard,
              },
            });
          }
        }
      } catch (err) {
        console.warn("[PaymentMethod] Error checking pending recovery:", err);
      }
    };
    checkPendingRecovery();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadCard = async () => {
        try {
          const card = await cardStorageService.getSavedCard(userProfile?.id);
          if (isMounted) {
            setSavedCard(card);
            if (card) {
              setSelectedCardOption("saved_card");
            } else {
              setSelectedCardOption("new_card");
            }
          }
        } catch (e) {
          console.log("Error loading saved card in PaymentMethodScreen:", e);
        }
      };
      loadCard();
      return () => {
        isMounted = false;
      };
    }, [userProfile?.id]),
  );

  // 5-MINUTE SESSION TIMER 
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (!paymentSessionEndTime || paymentSessionEndTime <= Date.now()) {
      paymentSessionEndTime = Date.now() + 5 * 60 * 1000;
    }
    return Math.max(0, Math.floor((paymentSessionEndTime - Date.now()) / 1000));
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleBackPress = () => {
    setBackConfirmVisible(true);
  };

  const getScheduledDeliveryDate = (): Date | null => {
    const deliveryDateRaw =
      orderContext?.checkoutDetails?.deliveryDate ||
      orderContext?.checkoutDetails?.calculatedOrders?.[0]?.date;
    return parseDateOnly(deliveryDateRaw);
  };

  const isEarliestDeliveryDate = (): boolean => {
    // 1. If cart has a package that is not available on the system earliest date
    if (orderContext?.checkoutDetails?.hasPackageUnavailableOnEarliest) {
      return false;
    }

    // 2. If earliest delivery date was explicitly null (no earliest date available)
    if (orderContext?.checkoutDetails?.earliestDeliveryDate === null) {
      return false;
    }

    const scheduledDate = getScheduledDeliveryDate();
    if (!scheduledDate) return false;

    const hasPkg = isSubscription
      ? true
      : (cartPackages?.length || 0) > 0 ||
      (orderContext?.packageTotal || 0) > 0;
    const alaCarteOnly = !hasPkg;

    const buyerType = userProfile?.buyerType || orderContext?.buyerType;
    const sysEarliestDate = getMinDeliveryDate(buyerType, alaCarteOnly);
    sysEarliestDate.setHours(0, 0, 0, 0);

    return scheduledDate.getTime() === sysEarliestDate.getTime();
  };

  const getPaymentDueText = (): string => {
    const scheduledDate = getScheduledDeliveryDate();
    if (!scheduledDate) return "your scheduled order date";

    const hasPkg = isSubscription
      ? true
      : (cartPackages?.length || 0) > 0 ||
      (orderContext?.packageTotal || 0) > 0;
    const isPackageFlow = resolvedIsFinalizeImdt !== 1 && hasPkg;
    const alaCarteOnly = !hasPkg;

    const buyerType = userProfile?.buyerType || orderContext?.buyerType;
    const isWholesale = String(buyerType || "").toLowerCase() === "wholesale";

    const offset = isPackageFlow
      ? PACKAGE_GAP_DAYS
      : isWholesale
        ? WHOLESALE_GAP_DAYS
        : alaCarteOnly
          ? ALACARTE_GAP_DAYS
          : NORMAL_GAP_DAYS;
    const due = new Date(scheduledDate);
    due.setDate(due.getDate() - offset);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (due < today) return "today";

    return `${MONTH_NAMES[due.getMonth()]} ${getOrdinal(due.getDate())}`;
  };

  useEffect(() => {
    isOrderFinalizedRef.current = false;
    isSessionExpiredRef.current = false;
    isTimerStoppedRef.current = false;
    setIsSessionExpired(false);
  }, []);

  useEffect(() => {
    if (isTimerStoppedRef.current) {
      return;
    }

    if (!paymentSessionEndTime || paymentSessionEndTime <= Date.now()) {
      paymentSessionEndTime = Date.now() + 5 * 60 * 1000;
    }

    const checkTimer = () => {
      // 1. If order is already completed, navigating away, stopped, or expired, do not tick
      if (
        isOrderFinalizedRef.current ||
        isNavigatingAwayRef.current ||
        isSessionExpiredRef.current ||
        isTimerStoppedRef.current
      ) {
        return;
      }

      // 2. If Payments.lk checkout modal is currently active, extend timer so customer is not interrupted
      if (checkoutModalVisible) {
        paymentSessionEndTime = Date.now() + 5 * 60 * 1000;
        setRemainingSeconds(300);
        return;
      }

      if (!paymentSessionEndTime) return;
      const diff = Math.max(
        0,
        Math.floor((paymentSessionEndTime - Date.now()) / 1000),
      );
      setRemainingSeconds(diff);

      if (diff <= 0) {
        handleSessionExpiry();
      }
    };

    checkTimer();
    timerIntervalRef.current = setInterval(checkTimer, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (sessionExpiredTimeoutRef.current) {
        clearTimeout(sessionExpiredTimeoutRef.current);
        sessionExpiredTimeoutRef.current = null;
      }
    };
  }, [checkoutModalVisible, handleSessionExpiry]);

  // Handle app resuming from background after sleep/multitasking
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active") {
        if (
          isOrderFinalizedRef.current ||
          isSessionExpiredRef.current ||
          isTimerStoppedRef.current
        ) {
          return;
        }
        if (paymentSessionEndTime && paymentSessionEndTime <= Date.now()) {
          setRemainingSeconds(0);
          handleSessionExpiry();
        } else if (paymentSessionEndTime) {
          const diff = Math.max(
            0,
            Math.floor((paymentSessionEndTime - Date.now()) / 1000),
          );
          setRemainingSeconds(diff);
        }
      }
    };

    const sub = AppState.addEventListener("change", handleAppStateChange);
    return () => {
      sub.remove();
    };
  }, [handleSessionExpiry]);

  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        handleBackPress();
        return true;
      };

      const backSub = BackHandler.addEventListener(
        "hardwareBackPress",
        onHardwareBack,
      );
      return () => {
        backSub.remove();
      };
    }, []),
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (isNavigatingAwayRef.current || !navigation.isFocused()) {
        return;
      }

      if (e.data.action.type === "GO_BACK" || e.data.action.type === "POP") {
        e.preventDefault();
        handleBackPress();
      }
    });

    return unsubscribe;
  }, [navigation]);

  // ─── COUPON STATE ─────────────────────────────────────────────────────────
  interface AppliedCouponItem {
    couponId: number;
    code: string;
    type: string;
    category?: string;
    applicatedTo?: string | null;
    discount: number;
    isFreeDelivery: boolean;
  }
  const isSellingCategory = (category?: string | null) =>
    String(category || "").trim().toLowerCase() === "selling";

  const [couponModalVisible, setCouponModalVisible] = useState(false);
  const [appliedCoupons, setAppliedCoupons] = useState<AppliedCouponItem[]>([]);
  const appliedCoupon = appliedCoupons[0] || null;
  const hasSellingVoucher =
    appliedCoupons.length > 0 && isSellingCategory(appliedCoupons[0].category);

  const removeCouponKeepingSellingRule = (
    prev: AppliedCouponItem[],
    removeIndex: number,
  ): AppliedCouponItem[] => {
    if (removeIndex < 0) return prev;
    const next = prev.filter((_, i) => i !== removeIndex);
    if (next.length > 0 && !isSellingCategory(next[0]?.category) && isSellingCategory(prev[0]?.category)) {
      // Stacked free vouchers / promo coupons require a Selling voucher at index 0
      return [];
    }
    return next;
  };

  const handleRemoveAppliedCoupon = (index: number) => {
    setAppliedCoupons((prev) => removeCouponKeepingSellingRule(prev, index));
  };

  const cartProducts = useSelector(
    (state: RootState) =>
      (state as RootState & { cart: CartState }).cart.products,
  );
  const cartPackages = useSelector(
    (state: RootState) =>
      (state as RootState & { cart: CartState }).cart.packages,
  );
  const [unavailableModalVisible, setUnavailableModalVisible] = useState(false);

  const formatPrice = (value: number) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Initial base totals from order context
  const baseTotal = Number(
    route.params?.total || orderContext?.grandTotal || 880,
  );
  const initialDeliveryCharge = orderContext?.deliveryCharge || 0;

  // Adjustments based on all applied coupon(s) / voucher(s)
  const hasAnyFreeDelivery = appliedCoupons.some((c) => c.isFreeDelivery);
  const effectiveDeliveryCharge = hasAnyFreeDelivery
    ? 0
    : initialDeliveryCharge;
  const deliveryFeeDiscount = hasAnyFreeDelivery
    ? initialDeliveryCharge
    : 0;
  const couponDiscountAmount = Number(
    (
      appliedCoupons.reduce((sum, c) => {
        if (c.isFreeDelivery) return sum;
        return sum + Math.round((Number(c.discount) || 0) * 100);
      }, 0) / 100
    ).toFixed(2),
  );

  const totalAmount = Math.max(
    0,
    baseTotal - couponDiscountAmount - deliveryFeeDiscount,
  );

  const initialCouponCartTotal = Math.max(
    0,
    (orderContext?.packageTotal || 0) +
      (orderContext?.productTotal || 0) -
      (orderContext?.discount || 0),
  );
  const initialCouponPackageTotal = Math.max(
    0,
    Number(orderContext?.packageTotal || 0),
  );
  const packageOnlyCouponDiscount = Number(
    (
      appliedCoupons.reduce((sum, c) => {
        if (
          c.isFreeDelivery ||
          String(c.applicatedTo || "").trim().toLowerCase() !== "package only"
        ) {
          return sum;
        }
        return sum + Math.round((Number(c.discount) || 0) * 100);
      }, 0) / 100
    ).toFixed(2),
  );
  const remainingCouponCartTotal = Math.max(
    0,
    Number((initialCouponCartTotal - couponDiscountAmount).toFixed(2)),
  );
  const remainingCouponPackageTotal = Math.max(
    0,
    Math.min(
      remainingCouponCartTotal,
      Number((initialCouponPackageTotal - packageOnlyCouponDiscount).toFixed(2)),
    ),
  );

  const initialCreditBalance = Math.max(
    0,
    Number(
      (orderContext as any)?.creditBalance ??
      (userProfile as any)?.creditBalance ??
      0,
    ) || 0,
  );
  const [creditBalance, setCreditBalance] = useState<number>(initialCreditBalance);
  const [cashLimit, setCashLimit] = useState<number | null>(null);
  const [isLimitLoading, setIsLimitLoading] = useState<boolean>(true);
  const [selectedOption, setSelectedOption] = useState<SelectedPaymentOption>(
    isSubscription ? "card" : "cash",
  );

  const isImmediateFinalize = resolvedIsFinalizeImdt === 1;
  const isZeroCreditLimit = cashLimit !== null && cashLimit <= 0;
  const isExceedCashLimit = cashLimit !== null && totalAmount >= cashLimit;
  const isCashDisabled =
    isSubscription || isImmediateFinalize || isZeroCreditLimit || isExceedCashLimit;

  const hasPackageInCart = isSubscription
    ? true
    : (cartPackages?.length || 0) > 0 ||
    (orderContext?.packages?.length || 0) > 0 ||
    (orderContext?.packageTotal || 0) > 0;

  useEffect(() => {
    let isMounted = true;
    const fetchBalanceAndLimit = async () => {
      try {
        const knownUserId = userProfile?.id;
        const accountPromise = customerService.getAccountDetails();
        const limitPromise = knownUserId
          ? orderService.getDeliveredOrdersTotal(knownUserId).catch((limitErr) => {
            console.log(
              "Error loading delivered total / cash limit:",
              limitErr,
            );
            return null;
          })
          : Promise.resolve(null);

        const [response, deliveredResEarly] = await Promise.all([
          accountPromise,
          limitPromise,
        ]);

        if (!isMounted) return;

        let resolvedUserId = knownUserId;
        if (response && response.data && response.data.data) {
          const rawBal = Number(response.data.data.creditBalance || 0);
          const safeBal = Math.max(0, Number.isFinite(rawBal) ? rawBal : 0);
          setCreditBalance(safeBal);
          dispatch(updateUserProfile({ creditBalance: rawBal }));
          resolvedUserId = response.data.data.id || resolvedUserId;
        }

        let deliveredRes = deliveredResEarly;
        if (!knownUserId && resolvedUserId) {
          try {
            deliveredRes =
              await orderService.getDeliveredOrdersTotal(resolvedUserId);
          } catch (limitErr) {
            console.log(
              "Error loading delivered total / cash limit:",
              limitErr,
            );
            if (isMounted) setCashLimit(2000);
            return;
          }
        }

        if (!isMounted) return;

        if (deliveredRes && deliveredRes.data && deliveredRes.data.data) {
          const rawLimit =
            deliveredRes.data.data.creditLimit ??
            deliveredRes.data.data.creditBalance;
          const parsedLimit =
            rawLimit !== undefined &&
              rawLimit !== null &&
              rawLimit !== ""
              ? Number(rawLimit)
              : NaN;
          setCashLimit(Number.isFinite(parsedLimit) ? parsedLimit : 0);
        } else if (resolvedUserId) {
          setCashLimit(deliveredRes === null && knownUserId ? 2000 : 0);
        }
      } catch (err) {
        console.log("Error loading account details:", err);
      } finally {
        if (isMounted) {
          setIsLimitLoading(false);
        }
      }
    };
    fetchBalanceAndLimit();
    return () => {
      isMounted = false;
    };
  }, []);

  const hasEnoughWalletBalance =
    creditBalance > 0 && creditBalance >= totalAmount;

  useEffect(() => {
    if (selectedOption === "cash" && isCashDisabled) {
      setSelectedOption("card");
    } else if (selectedOption === "wallet" && !hasEnoughWalletBalance) {
      setSelectedOption(isCashDisabled ? "card" : "cash");
    }
  }, [selectedOption, isCashDisabled, hasEnoughWalletBalance]);

  const useCredit = selectedOption === "wallet" && hasEnoughWalletBalance;
  const paymentMethod: PaymentType =
    selectedOption === "cash" ? "cash" : "card";

  const creditUsed = useCredit ? totalAmount : 0;

  const remainingAfterCredit = totalAmount - creditUsed;

  const paymentAmount = useCredit ? 0 : totalAmount;

  const isFullCredit = useCredit && totalAmount > 0 && paymentAmount <= 0;

  const handleCheckoutSuccess = async (orderId: string, cardHolder?: string) => {
    // Prevent double invocation if WebView fires onSuccess multiple times
    if (isCreatingOrderRef.current) return;
    isCreatingOrderRef.current = true;

    // 1. Mark order as finalized immediately & kill the session timer to prevent any expiry alert
    isOrderFinalizedRef.current = true;
    isNavigatingAwayRef.current = true;
    clearSessionTimers();

    setCheckoutModalVisible(false);
    setSubmitting(true);
    setProcessingStage(1);
    setUnconfirmedState(null);
    try {
      if (checkoutSession?.sessionId) {
        const adapter = PaymentGatewayFactory.getGateway(
          "payments_lk",
        ) as PaymentsLkAdapter;
        await adapter.syncCheckout(checkoutSession.sessionId, cardHolder).catch(() => null);
      }

      const payloadToUse =
        pendingOrderPayloadRef.current || pendingOrderPayload;
      if (!payloadToUse) {
        throw new Error(
          "Order details missing. Please contact customer support.",
        );
      }

      // Persist in-flight paid order intent in case connection drops during createOrder
      await orderRecoveryService.savePendingOrder({
        correlationId: orderRecoveryService.generateCorrelationId(),
        flowType: "checkout",
        amount: paymentAmount,
        paymentMethod: "card",
        isPaid: true,
        timestamp: Date.now(),
        payload: payloadToUse,
      });

      setProcessingStage(2);
      const finalPayload = {
        ...payloadToUse,
        checkoutSessionId: checkoutSession?.sessionId ?? null,
      };
      const response = await orderService.createOrder(finalPayload);
      if (!response.data || !response.data.status || !response.data.data) {
        throw new Error(response.data?.message || "Failed to finalize order");
      }

      setProcessingStage(3);
      await orderRecoveryService.clearPendingOrder();
      const orderData = response.data.data;
      clearSessionTimers();
      if (!isSubscription) dispatch(clearCart());
      navigation.navigate("OrderConfirmed", {
        orderId: orderData.orderId,
        processOrderId: orderData.processOrderId,
        invoiceNumber: orderData.invoiceNumber,
        total: orderData.total || paymentAmount,
        couponValue: couponDiscountAmount,
        orderContext: {
          ...orderContext,
          paymentMethod: "card",
          savedCard: savedCard,
        },
      });
    } catch (err: any) {
      isOrderFinalizedRef.current = false;
      isNavigatingAwayRef.current = false;
      isCreatingOrderRef.current = false;
      console.error(
        "[PaymentMethod] Order finalization error after payment:",
        err,
      );
      const isTimeout =
        err?.code === "ECONNABORTED" ||
        err?.message?.includes("timeout") ||
        !err?.response ||
        err?.message?.includes("Network Error");

      const isCartMissingOrCleared =
        err?.response?.status === 403 ||
        err?.response?.data?.message?.includes("Cart does not belong") ||
        err?.response?.data?.message?.includes("Active cart not found");

      if (isTimeout || isCartMissingOrCleared) {
        setIsReconciling(true);
        const check = await orderRecoveryService.reconcileCheckoutOrder({
          expectedTotal: paymentAmount,
          checkoutStartedAt: checkoutStartedAtRef.current,
        });
        setIsReconciling(false);

        if (check.reconciled && check.orderData) {
          await orderRecoveryService.clearPendingOrder();
          clearSessionTimers();
          if (!isSubscription) dispatch(clearCart());
          setSubmitting(false);
          navigation.navigate("OrderConfirmed", {
            orderId: check.orderData.orderId,
            processOrderId: check.orderData.processOrderId,
            invoiceNumber: check.orderData.invoiceNumber,
            total: check.orderData.total || paymentAmount,
            couponValue: couponDiscountAmount,
            orderContext: {
              ...orderContext,
              paymentMethod: "card",
              savedCard: savedCard,
            },
          });
          return;
        }

        setUnconfirmedState({
          title: "Order Taking Longer Than Expected",
          message:
            "Your payment was received, but server confirmation timed out due to slow network. We saved your transaction securely.",
          isPaid: true,
          onCheckStatus: async () => {
            setIsReconciling(true);
            const statusCheck =
              await orderRecoveryService.reconcileCheckoutOrder({
                expectedTotal: paymentAmount,
                checkoutStartedAt: checkoutStartedAtRef.current,
              });
            setIsReconciling(false);
            if (statusCheck.reconciled && statusCheck.orderData) {
              await orderRecoveryService.clearPendingOrder();
              clearSessionTimers();
              if (!isSubscription) dispatch(clearCart());
              setUnconfirmedState(null);
              setSubmitting(false);
              navigation.navigate("OrderConfirmed", {
                orderId: statusCheck.orderData.orderId,
                processOrderId: statusCheck.orderData.processOrderId,
                invoiceNumber: statusCheck.orderData.invoiceNumber,
                total: statusCheck.orderData.total || paymentAmount,
                couponValue: couponDiscountAmount,
                orderContext: {
                  ...orderContext,
                  paymentMethod: "card",
                  savedCard: savedCard,
                },
              });
            } else {
              Alert.alert(
                "Processing in Background",
                "The server is still processing your order. Please check again in a few moments.",
              );
            }
          },
          onRetry: async () => {
            setUnconfirmedState(null);
            handleCheckoutSuccess(orderId);
          },
          onCancel: () => {
            setUnconfirmedState(null);
            setSubmitting(false);
          },
        });
        return;
      }

      setSubmitting(false);
      const cardErrData = err?.response?.data;
      if (cardErrData?.code === "COUPON_INVALID") {
        setAppliedCoupons([]);
        await orderRecoveryService.clearPendingOrder().catch(() => null);
        Alert.alert(
          "Coupon Unavailable",
          cardErrData?.message ||
          "The coupon has already reached its maximum number of uses.",
        );
        return;
      }
      Alert.alert(
        "Order Processing Issue",
        cardErrData?.message ||
        err?.message ||
        "Payment was received, but there was an issue finalizing your order. Please contact customer support.",
      );
    } finally {
      isCreatingOrderRef.current = false;
      if (!unconfirmedState) {
        pendingOrderPayloadRef.current = null;
        setPendingOrderPayload(null);
      }
    }
  };

  const handleCheckoutCancel = async (orderId: string) => {
    setCheckoutModalVisible(false);
    pendingOrderPayloadRef.current = null;
    setPendingOrderPayload(null);

    if (!isTimerStoppedRef.current) {
      paymentSessionEndTime = Date.now() + 5 * 60 * 1000;
      setRemainingSeconds(300);
    }

    let failureReason = "";
    if (checkoutSession?.sessionId) {
      try {
        const adapter = PaymentGatewayFactory.getGateway(
          "payments_lk"
        ) as PaymentsLkAdapter;
        const syncRes = await adapter.syncCheckout(checkoutSession.sessionId);
        const payment = syncRes?.checkout?.payment || syncRes?.payment || {};
        if (payment.failureMessage) {
          failureReason = payment.failureMessage;
        } else if (payment.failure?.reason) {
          failureReason = payment.failure.reason;
        }
      } catch { }
    }

    if (failureReason) {
      Alert.alert(
        "Card Payment Unsuccessful",
        `${failureReason} Please verify your card details or try with another card.`
      );
    } else {
      Alert.alert(
        "Payment Cancelled",
        "The card payment was not completed. You can try again whenever you are ready."
      );
    }
  };

  const handleConfirm = async () => {
    // 0. Strict guard against duplicate submissions or unresolved credit limit
    if (isLimitLoading || isConfirming || (submitting && !unconfirmedState)) return;

    // 1. Strict guard: NEVER proceed or enter payment flow if session is expired or navigating away
    const isExpired =
      isSessionExpired ||
      isSessionExpiredRef.current ||
      isNavigatingAwayRef.current ||
      remainingSeconds <= 0 ||
      (paymentSessionEndTime !== null && paymentSessionEndTime <= Date.now());

    if (isExpired) {
      handleSessionExpiry();
      return;
    }

    stopSessionCountdown();
    checkoutStartedAtRef.current = Date.now();
    setIsConfirming(true);

    // Proactively check availability of items (subscription prioritizes only the subscribed package)
    const productIds: number[] = isSubscription
      ? []
      : (cartProducts || []).map((p: any) => p.id);
    const packageIds: number[] = isSubscription
      ? (orderContext?.packages || []).map((p: any) => p.id)
      : (cartPackages || []).map((p: any) => p.id);
    if (productIds.length > 0 || packageIds.length > 0) {
      try {
        const availRes = await productService.checkAvailability(
          productIds,
          packageIds,
        );

        if (
          isSessionExpiredRef.current ||
          isNavigatingAwayRef.current ||
          (paymentSessionEndTime !== null &&
            paymentSessionEndTime <= Date.now())
        ) {
          setIsConfirming(false);
          handleSessionExpiry();
          return;
        }

        if (availRes.data && availRes.data.status && availRes.data.data) {
          const { products: pMap, packages: pkgMap } = availRes.data.data;
          const hasUnavailProd = productIds.some(
            (id) => pMap && pMap[id] === false,
          );
          const hasUnavailPkg = packageIds.some(
            (id) => pkgMap && pkgMap[id] === false,
          );
          if (hasUnavailProd || hasUnavailPkg) {
            setIsConfirming(false);
            setUnavailableModalVisible(true);
            return;
          }
        }
      } catch (err) {
        console.warn("Availability check error:", err);
      }
    }

    // Guard: check again before initiating payment
    if (
      isSessionExpiredRef.current ||
      isNavigatingAwayRef.current ||
      (paymentSessionEndTime !== null && paymentSessionEndTime <= Date.now())
    ) {
      setIsConfirming(false);
      handleSessionExpiry();
      return;
    }

    // Re-validate all applied coupons/vouchers before charging card or creating order
    if (!isSubscription && appliedCoupons.length > 0) {
      const couponCartTotal = Math.max(
        0,
        (orderContext?.packageTotal || 0) +
        (orderContext?.productTotal || 0) -
        (orderContext?.discount || 0),
      );
      for (const couponItem of appliedCoupons) {
        try {
          const couponCheckRes = await orderService.checkCoupon({
            coupon: couponItem.code,
            deliveryMethod: orderContext?.deliveryMethod || "home",
            cartTotal: couponCartTotal,
            packageTotal: orderContext?.packageTotal || 0,
            hasPackages: hasPackageInCart,
            cartId: isSubscription ? undefined : orderContext?.cartId,
            isSubscription,
          });
          if (!couponCheckRes.data || !couponCheckRes.data.status) {
            setIsConfirming(false);
            setAppliedCoupons((prev) =>
              removeCouponKeepingSellingRule(
                prev,
                prev.findIndex((c) => c.code === couponItem.code),
              ),
            );
            Alert.alert(
              "Coupon Unavailable",
              couponCheckRes.data?.message ||
              `Coupon ${couponItem.code} is no longer valid or has reached its usage limit.`,
            );
            return;
          }
        } catch (couponErr: any) {
          setIsConfirming(false);
          setAppliedCoupons((prev) =>
            removeCouponKeepingSellingRule(
              prev,
              prev.findIndex((c) => c.code === couponItem.code),
            ),
          );
          Alert.alert(
            "Coupon Unavailable",
            couponErr?.response?.data?.message ||
            `Coupon ${couponItem.code} is no longer valid or has reached its usage limit.`,
          );
          return;
        }
      }
    }

    const itemDiscount = orderContext?.discount || 0;
    const isFreeDelivery = hasAnyFreeDelivery;
    const couponVal = couponDiscountAmount;
    const couponsPayload = appliedCoupons.map((c) => ({
      couponId: c.couponId,
      code: c.code,
      type: c.type,
      category: c.category || null,
      couponValue: c.isFreeDelivery ? 0 : c.discount,
      isFreeDelivery: c.isFreeDelivery,
    }));
    const deliveryChargeToSave = isFreeDelivery ? 0 : effectiveDeliveryCharge;

    if (paymentMethod === "card" && paymentAmount > 0) {
      const isEarliest = isEarliestDeliveryDate();

      if (isEarliest || isSubscription) {
        // Earliest possible date or Subscription order: User pays full amount NOW via payment gateway
        try {
          if (
            isSessionExpiredRef.current ||
            isNavigatingAwayRef.current ||
            (paymentSessionEndTime !== null &&
              paymentSessionEndTime <= Date.now())
          ) {
            setIsConfirming(false);
            handleSessionExpiry();
            return;
          }
          const payload = {
            cartId: isSubscription ? 0 : orderContext?.cartId || 0,
            ...subscriptionOrderFields,
            paymentMethod: "card",
            grandTotal: totalAmount,
            discountAmount: itemDiscount,
            deliveryCharge: deliveryChargeToSave,
            creditPaid: creditUsed,
            moneyPaid: paymentAmount,
            isPaid: 1,
            amount: totalAmount,
            isFinalizeImdt: resolvedIsFinalizeImdt,
            checkoutDetails: {
              ...(orderContext?.checkoutDetails || {
                deliveryMethod: orderContext?.deliveryMethod || "home",
              }),
              isCoupon: appliedCoupons.length > 0,
              couponId: appliedCoupon?.couponId ?? null,
              couponValue: couponVal,
              couponType: appliedCoupon?.type || null,
              couponCode: appliedCoupon?.code || null,
              coupons: couponsPayload,
              normalDeliveryCharge: initialDeliveryCharge,
            },
          };

          const adapter = PaymentGatewayFactory.getGateway(
            "payments_lk",
          ) as PaymentsLkAdapter;

          // If user has a saved card, navigate to "Place My Order" screen
          if (savedCard) {
            setIsConfirming(false);
            setSubmitting(false);
            navigation.navigate("PlaceMyOrderCard", {
              orderContext: {
                ...orderContext,
                paymentMethod: "card",
                savedCard: savedCard,
              },
              payload,
              paymentAmount,
              totalAmount,
              couponVal,
              savedCard,
              initialDeliveryCharge,
            });
            return;
          }

          // Option 2: Launch Payments.lk Hosted Modal (When no saved card exists)
          if (
            isSessionExpiredRef.current ||
            isNavigatingAwayRef.current ||
            (paymentSessionEndTime !== null &&
              paymentSessionEndTime <= Date.now())
          ) {
            setIsConfirming(false);
            handleSessionExpiry();
            return;
          }

          // Store order payload in ref/state — order will ONLY be created upon payment success!
          pendingOrderPayloadRef.current = payload;
          setPendingOrderPayload(payload);

          const session = await adapter.initiatePayment({
            amount: paymentAmount,
            paymentType: "order",
            itemsDescription: "Polygon Order Payment",
            saveCard: true,
          });

          setIsConfirming(false);
          setCheckoutSession(session);
          setCheckoutModalVisible(true);
        } catch (err: any) {
          setIsConfirming(false);
          setSubmitting(false);
          console.error("[PaymentMethod] Card payment error:", err);
          Alert.alert(
            "Payment Failed",
            err?.response?.data?.message ||
            err?.message ||
            "Could not process card payment. Please try again or pay with cash.",
          );
        } finally {
          setIsConfirming(false);
          setSubmitting(false);
        }
        return;
      } else {
        // NOT earliest possible date: Do NOT navigate to payment gateway. Confirm order directly with isPaid = 0, amount = 0.0, moneyPaid = 0.0
        if (
          isSessionExpiredRef.current ||
          isNavigatingAwayRef.current ||
          (paymentSessionEndTime !== null &&
            paymentSessionEndTime <= Date.now())
        ) {
          setIsConfirming(false);
          handleSessionExpiry();
          return;
        }
        try {
          setIsConfirming(false);
          setSubmitting(true);
          const payload = {
            cartId: isSubscription ? 0 : orderContext?.cartId || 0,
            ...subscriptionOrderFields,
            paymentMethod: "card",
            grandTotal: totalAmount,
            discountAmount: itemDiscount,
            deliveryCharge: deliveryChargeToSave,
            creditPaid: creditUsed,
            moneyPaid: 0,
            isPaid: 0,
            amount: 0,
            isFinalizeImdt: resolvedIsFinalizeImdt,
            checkoutDetails: {
              ...(orderContext?.checkoutDetails || {
                deliveryMethod: orderContext?.deliveryMethod || "home",
              }),
              isCoupon: appliedCoupons.length > 0,
              couponId: appliedCoupon?.couponId ?? null,
              couponValue: couponVal,
              couponType: appliedCoupon?.type || null,
              couponCode: appliedCoupon?.code || null,
              coupons: couponsPayload,
              normalDeliveryCharge: initialDeliveryCharge,
            },
          };

          const response = await orderService.createOrder(payload);
          if (response.data && response.data.status && response.data.data) {
            const orderData = response.data.data;
            isOrderFinalizedRef.current = true;
            isNavigatingAwayRef.current = true;
            clearSessionTimers();
            if (!isSubscription) dispatch(clearCart());
            navigation.navigate("OrderConfirmed", {
              orderId: orderData.orderId,
              processOrderId: orderData.processOrderId,
              invoiceNumber: orderData.invoiceNumber,
              total: orderData.total || totalAmount,
              couponValue: couponVal,
              orderContext: {
                ...(orderContext as any),
                paymentMethod: paymentMethod,
                grandTotal: totalAmount,
                deliveryCharge: deliveryChargeToSave,
                discount: itemDiscount,
                creditPaid: creditUsed,
                moneyPaid: 0,
                appliedCoupon,
                isCoupon: Boolean(appliedCoupon),
                couponId: appliedCoupon?.couponId ?? null,
                couponValue: couponVal,
                couponDiscount: couponVal,
                couponType: appliedCoupon?.type || null,
                couponCode: appliedCoupon?.code || null,
                isFreeDeliveryCoupon: isFreeDelivery,
                checkoutDetails: {
                  ...(orderContext?.checkoutDetails || {
                    deliveryMethod: orderContext?.deliveryMethod || "home",
                  }),
                  isCoupon: Boolean(appliedCoupon),
                  couponId: appliedCoupon?.couponId ?? null,
                  couponValue: couponVal,
                  couponType: appliedCoupon?.type || null,
                  couponCode: appliedCoupon?.code || null,
                  normalDeliveryCharge: initialDeliveryCharge,
                },
              },
            });
            return;
          } else {
            throw new Error(
              response.data?.message || "Failed to finalize order",
            );
          }
        } catch (err: any) {
          setIsConfirming(false);
          setSubmitting(false);
          console.error("[PaymentMethod] Future card order error:", err);
          const futureErrData = err?.response?.data;
          if (futureErrData?.code === "COUPON_INVALID") {
            setAppliedCoupons([]);
            Alert.alert(
              "Coupon Unavailable",
              futureErrData?.message ||
              "The coupon has already reached its maximum number of uses.",
            );
            return;
          }
          const isTimeout =
            err?.code === "ECONNABORTED" || err?.message?.includes("timeout");
          Alert.alert(
            isTimeout ? "Order Processing Delay" : "Order Failed",
            isTimeout
              ? "Your order is taking longer than usual to process. Please check your Order History or contact support before trying again."
              : futureErrData?.message ||
              err?.message ||
              "Could not place your order. Please try again.",
          );
        } finally {
          setIsConfirming(false);
          setSubmitting(false);
        }
        return;
      }
    }

    if (
      isSessionExpiredRef.current ||
      isNavigatingAwayRef.current ||
      (paymentSessionEndTime !== null && paymentSessionEndTime <= Date.now())
    ) {
      setIsConfirming(false);
      handleSessionExpiry();
      return;
    }

    try {
      setIsConfirming(false);
      setSubmitting(true);
      setProcessingStage(0);
      setUnconfirmedState(null);

      await orderRecoveryService.savePendingOrder({
        correlationId: orderRecoveryService.generateCorrelationId(),
        flowType: "checkout",
        amount: totalAmount,
        paymentMethod: paymentMethod === "card" ? "card" : "cash",
        isPaid: Boolean(isFullCredit),
        timestamp: Date.now(),
        payload: null,
      });

      setProcessingStage(1);
      const payload = {
        cartId: isSubscription ? 0 : orderContext?.cartId || 0,
        ...subscriptionOrderFields,
        paymentMethod:
          paymentAmount === 0
            ? "card"
            : paymentMethod === "card"
              ? "card"
              : "cash",
        grandTotal: totalAmount,
        discountAmount: itemDiscount,
        deliveryCharge: deliveryChargeToSave,
        creditPaid: creditUsed,
        moneyPaid: paymentAmount,
        // Full credit payment: processorders.isPaid = 1 and amount = total
        ...(isFullCredit ? { isPaid: 1, amount: totalAmount } : {}),
        isFinalizeImdt: resolvedIsFinalizeImdt,
        checkoutDetails: {
          ...(orderContext?.checkoutDetails || {
            deliveryMethod: orderContext?.deliveryMethod || "home",
          }),
          isCoupon: appliedCoupons.length > 0,
          couponId: appliedCoupon?.couponId ?? null,
          couponValue: couponVal,
          couponType: appliedCoupon?.type || null,
          couponCode: appliedCoupon?.code || null,
          coupons: couponsPayload,
          normalDeliveryCharge: initialDeliveryCharge,
        },
      };

      setProcessingStage(2);
      const response = await orderService.createOrder(payload);
      if (response.data && response.data.status && response.data.data) {
        setProcessingStage(3);
        await orderRecoveryService.clearPendingOrder();
        isOrderFinalizedRef.current = true;
        isNavigatingAwayRef.current = true;
        clearSessionTimers();
        if (!isSubscription) dispatch(clearCart());
        setSubmitting(false);
        navigation.navigate("OrderConfirmed", {
          orderId: response.data.data.orderId,
          processOrderId: response.data.data.processOrderId,
          invoiceNumber: response.data.data.invoiceNumber,
          total: response.data.data.total,
          couponValue: couponVal,
          orderContext: {
            ...(orderContext as any),
            grandTotal: totalAmount,
            deliveryCharge: deliveryChargeToSave,
            discount: itemDiscount,
            creditPaid: creditUsed,
            moneyPaid: paymentAmount,
            appliedCoupon,
            isCoupon: Boolean(appliedCoupon),
            couponId: appliedCoupon?.couponId ?? null,
            couponValue: couponVal,
            couponDiscount: couponVal,
            couponType: appliedCoupon?.type || null,
            couponCode: appliedCoupon?.code || null,
            isFreeDeliveryCoupon: isFreeDelivery,
            checkoutDetails: {
              ...(orderContext?.checkoutDetails || {
                deliveryMethod: orderContext?.deliveryMethod || "home",
              }),
              isCoupon: Boolean(appliedCoupon),
              couponId: appliedCoupon?.couponId ?? null,
              couponValue: couponVal,
              couponType: appliedCoupon?.type || null,
              couponCode: appliedCoupon?.code || null,
            },
            paymentMethod:
              paymentAmount === 0
                ? "Card"
                : paymentMethod === "card"
                  ? "Card"
                  : "Cash",
          },
        });
      } else {
        setSubmitting(false);
        Alert.alert(
          "Order Failed",
          response.data?.message || "Failed to create order. Please try again.",
        );
      }
    } catch (error: any) {
      const errorData = error?.response?.data;
      const isTimeout =
        error?.code === "ECONNABORTED" ||
        error?.message?.includes("timeout") ||
        !error?.response ||
        error?.message?.includes("Network Error");

      const isCartMissingOrCleared =
        error?.response?.status === 403 ||
        errorData?.message?.includes("Cart does not belong") ||
        errorData?.message?.includes("Active cart not found");

      if (isTimeout || isCartMissingOrCleared) {
        setIsReconciling(true);
        const check = await orderRecoveryService.reconcileCheckoutOrder({
          expectedTotal: totalAmount,
          checkoutStartedAt: checkoutStartedAtRef.current,
        });
        setIsReconciling(false);
        if (check.reconciled && check.orderData) {
          await orderRecoveryService.clearPendingOrder();
          clearSessionTimers();
          if (!isSubscription) dispatch(clearCart());
          setSubmitting(false);
          navigation.navigate("OrderConfirmed", {
            orderId: check.orderData.orderId,
            processOrderId: check.orderData.processOrderId,
            invoiceNumber: check.orderData.invoiceNumber,
            total: check.orderData.total || totalAmount,
            couponValue: couponVal,
            orderContext: {
              ...orderContext,
              paymentMethod: "card",
              savedCard: savedCard,
            },
          });
          return;
        }

        setUnconfirmedState({
          title: "Network Delay Detected",
          message:
            "Your order was submitted, but the network timed out before receiving confirmation. Check status to see if it was placed.",
          isPaid: Boolean(isFullCredit),
          onCheckStatus: async () => {
            setIsReconciling(true);
            const statusCheck =
              await orderRecoveryService.reconcileCheckoutOrder({
                expectedTotal: totalAmount,
                checkoutStartedAt: checkoutStartedAtRef.current,
              });
            setIsReconciling(false);
            if (statusCheck.reconciled && statusCheck.orderData) {
              await orderRecoveryService.clearPendingOrder();
              clearSessionTimers();
              if (!isSubscription) dispatch(clearCart());
              setUnconfirmedState(null);
              setSubmitting(false);
              navigation.navigate("OrderConfirmed", {
                orderId: statusCheck.orderData.orderId,
                processOrderId: statusCheck.orderData.processOrderId,
                invoiceNumber: statusCheck.orderData.invoiceNumber,
                total: statusCheck.orderData.total || totalAmount,
                couponValue: couponVal,
                orderContext: {
                  ...orderContext,
                  paymentMethod: "card",
                  savedCard: savedCard,
                },
              });
            } else {
              Alert.alert(
                "Order Not Found",
                "Your order has not been placed on the server yet. You can retry safely.",
              );
            }
          },
          onRetry: async () => {
            setUnconfirmedState(null);
            setSubmitting(false);
            setIsConfirming(false);
            handleConfirm();
          },
          onCancel: () => {
            setUnconfirmedState(null);
            setSubmitting(false);
          },
        });
        return;
      }

      setIsConfirming(false);
      setSubmitting(false);
      const errorMsg =
        errorData?.message ||
        (Array.isArray(errorData?.details)
          ? errorData.details.join("; ")
          : null) ||
        error?.message ||
        "Failed to place order. Please try again.";
      console.error("Order error in PaymentMethodScreen:", errorMsg, errorData);
      if (errorData?.code === "ITEMS_UNAVAILABLE") {
        setUnavailableModalVisible(true);
      } else if (errorData?.code === "COUPON_INVALID") {
        setAppliedCoupons([]);
        await orderRecoveryService.clearPendingOrder().catch(() => null);
        Alert.alert("Coupon Unavailable", errorMsg);
      } else {
        Alert.alert("Order Failed", errorMsg);
      }
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#FFFFFF",
      }}
    >
      {/* HEADER */}
      <CustomHeader
        title="Select Payment Method"
        navigation={navigation}
        showBackButton
        onBackPress={handleBackPress}
      />

      {/* SCROLL CONTENT */}
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flex: 1, paddingBottom: 16 }}>
          {/* ─── SESSION ACTIVE CARD ──────────────────────────────────────── */}
          <View
            style={{
              marginHorizontal: 15,
              marginTop: 14,
              marginBottom: 4,
              borderRadius: 20,
              borderWidth: 1.5,
              borderColor: "#FF9114",
              backgroundColor: "#FFFFFF",
              paddingHorizontal: 14,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            {/* Left Clock Icon */}
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 22,
                backgroundColor: "#F0F3F6",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 12,
              }}
            >
              <FontAwesome6 name="clock" solid size={23} color="#000000" />
            </View>

            {/* Content & Badge */}
            <View style={{ flex: 1 }}>
              {/* Header row with title & timer badge */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#000000",
                  }}
                >
                  Session Active
                </Text>

                <View
                  style={{
                    backgroundColor: "#FF9114",
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 14,
                      fontWeight: "700",
                      letterSpacing: 0.5,
                    }}
                  >
                    {formatTime(remainingSeconds)}
                  </Text>
                </View>
              </View>

              {/* Description */}
              <Text
                style={{
                  fontSize: 12.5,
                  color: "#6B7280",
                  lineHeight: 18,
                  marginTop: 4,
                  fontWeight: "400",
                }}
              >
                {isSubscription
                  ? "This page will close in 5 minutes and your checkout session will expire."
                  : "This page will close in 5 minutes and you will be redirected to the cart."}
              </Text>
            </View>
          </View>

          {/* ─── APPLY COUPON / VOUCHER SECTION (hidden for subscription packages) ─── */}
          {!isSubscription && (
            <View style={{ marginTop: 14, marginBottom: 6 }}>
              {/* Show Apply Coupon card when no coupon is applied OR when a Selling voucher is applied first */}
              {(appliedCoupons.length === 0 || hasSellingVoucher) && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setCouponModalVisible(true)}
                  style={{
                    marginHorizontal: 15,
                    marginBottom: appliedCoupons.length > 0 ? 10 : 0,
                    borderRadius: 20,
                    borderWidth: hasSellingVoucher ? 1.5 : 1,
                    borderStyle: hasSellingVoucher ? "dashed" : "solid",
                    borderColor: hasSellingVoucher ? "#7C3AED" : "#BAC2C7",
                    backgroundColor: "#FFFFFF",
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.04,
                    shadowRadius: 3,
                    elevation: 1,
                  }}
                >
                  {/* Left Coupon Image */}
                  <Image
                    source={require("@/assets/images/order/coupon.webp")}
                    style={{
                      width: 44,
                      height: 44,
                      resizeMode: "contain",
                      marginRight: 14,
                    }}
                  />

                  {/* Text Details */}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: "#111111",
                      }}
                    >
                      {hasSellingVoucher
                        ? "Apply Coupon"
                        : "Apply Promo Coupon or Voucher"}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: "#6B7280",
                        marginTop: 2,
                        fontWeight: "400",
                      }}
                    >
                      Get discount on your order.
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={20} color="#111111" />
                </TouchableOpacity>
              )}

              {/* All applied voucher / coupon cards */}
              {appliedCoupons.map((couponItem, index) => (
                <AppliedCouponCard
                  key={`${couponItem.couponId}-${couponItem.code}`}
                  code={couponItem.code}
                  type={couponItem.type}
                  category={couponItem.category}
                  discount={couponItem.discount}
                  isFreeDelivery={couponItem.isFreeDelivery}
                  deliveryCharge={initialDeliveryCharge}
                  onRemove={() => handleRemoveAppliedCoupon(index)}
                  style={{
                    marginHorizontal: 15,
                    marginBottom: index === appliedCoupons.length - 1 ? 0 : 10,
                  }}
                />
              ))}
            </View>
          )}

          {/* ORDER ITEMS */}
          {!isSubscription && (
            <OrderItemsAccordion
              packages={cartPackages}
              products={cartProducts}
            />
          )}

          {/* DESCRIPTION */}
          <Text
            style={{
              textAlign: "center",
              color: "#6B7280",
              fontSize: 13,
              marginTop: 14,
              marginBottom: 16,
            }}
          >
            Choose how you want to pay for this order.
          </Text>

          {/* Total Amount Row */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginHorizontal: 15,
              marginBottom: 14,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: "#F2F2F6",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: "#111111",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 10,
                }}
              >
                <FontAwesome6 name="bag-shopping" size={14} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "400",
                  color: "#111111",
                }}
              >
                Total Amount
              </Text>
            </View>

            <Text
              style={{
                fontSize: 16,
                fontWeight: "800",
                color: "#111111",
              }}
            >
              Rs. {formatPrice(totalAmount)}
            </Text>
          </View>

          {/* POLYGON WALLET (hidden when balance <= 0; only selectable when creditBalance >= totalAmount; mutually exclusive with Cash & Card) */}
          {creditBalance > 0 && (
            <>
              <TouchableOpacity
                activeOpacity={hasEnoughWalletBalance ? 0.85 : 1}
                disabled={!hasEnoughWalletBalance}
                onPress={() => {
                  if (hasEnoughWalletBalance) {
                    setSelectedOption("wallet");
                  }
                }}
                style={{
                  marginHorizontal: 15,
                  borderWidth: 1.5,
                  borderColor:
                    useCredit && hasEnoughWalletBalance ? "#FF8A00" : "#E1E7EE",
                  borderRadius: 20,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  backgroundColor:
                    useCredit && hasEnoughWalletBalance ? "#FFF5EA" : "#FFFFFF",
                  opacity: !hasEnoughWalletBalance ? 0.42 : 1,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: useCredit && hasEnoughWalletBalance ? 0.08 : 0.03,
                  shadowRadius: 4,
                  elevation: useCredit && hasEnoughWalletBalance ? 3 : 1,
                  marginBottom: !hasEnoughWalletBalance ? 8 : 14,
                }}
              >
                {/* Radio / Check Circle */}
                <View
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 12,
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor:
                      useCredit && hasEnoughWalletBalance ? "#FF8A00" : "#FFFFFF",
                    borderWidth: useCredit && hasEnoughWalletBalance ? 0 : 2,
                    borderColor: !hasEnoughWalletBalance ? "#CBD5E1" : "#000000",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  {useCredit && hasEnoughWalletBalance && (
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  )}
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  {/* Wallet Icon */}
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: "#FF9114",
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 14,
                    }}
                  >
                    <FontAwesome6 name="wallet" solid size={18} color="#FFFFFF" />
                  </View>

                  {/* Wallet Text Details */}
                  <View style={{ flex: 1, paddingRight: 26 }}>
                    {useCredit && hasEnoughWalletBalance ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          alignSelf: "flex-start",
                          backgroundColor: "#22C55E",
                          borderRadius: 6,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          marginBottom: 4,
                        }}
                      >
                        <Ionicons
                          name="checkmark"
                          size={12}
                          color="#FFFFFF"
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: "600",
                            color: "#FFFFFF",
                          }}
                        >
                          Applied
                        </Text>
                      </View>
                    ) : hasEnoughWalletBalance ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          alignSelf: "flex-start",
                          backgroundColor: "#000000",
                          borderRadius: 6,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          marginBottom: 4,
                        }}
                      >
                        <Ionicons
                          name="star"
                          size={11}
                          color="#FFFFFF"
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: "600",
                            color: "#FFFFFF",
                          }}
                        >
                          Recommended
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "700",
                        color: "#111111",
                      }}
                    >
                      Use My Polygon Wallet
                    </Text>

                    <Text
                      style={{
                        fontSize: 13.5,
                        color:
                          useCredit && hasEnoughWalletBalance
                            ? "#4B5563"
                            : "#6B7280",
                        marginTop: 4,
                      }}
                    >
                      {useCredit && hasEnoughWalletBalance
                        ? "Applied : "
                        : "Available Balance : "}
                      <Text
                        style={{
                          color:
                            useCredit && hasEnoughWalletBalance
                              ? "#FF8A00"
                              : "#111111",
                          fontWeight: "700",
                        }}
                      >
                        Rs.{" "}
                        {(useCredit && hasEnoughWalletBalance
                          ? creditUsed
                          : creditBalance
                        ).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </Text>
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              {!hasEnoughWalletBalance && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    marginHorizontal: 18,
                    marginBottom: 14,
                  }}
                >
                  <Ionicons
                    name="alert-circle"
                    size={16}
                    color="#EF4444"
                    style={{ marginTop: 1, marginRight: 6 }}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 12.5,
                      color: "#EF4444",
                      lineHeight: 17,
                    }}
                  >
                    You only have{" "}
                    <Text style={{ fontWeight: "700" }}>
                      Rs.{" "}
                      {creditBalance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                      .
                    </Text>{" "}
                    Please recharge your polygon wallet to pay using polygon wallet.
                  </Text>
                </View>
              )}
            </>
          )}

          {/* CASH (hidden for subscription orders) */}
          {!isSubscription && (
            <>
              <PaymentOptionCard
                title="Pay with Cash"
                description="Pay the full amount in cash upon delivery."
                total={totalAmount}
                icon="money-bill-wave"
                iconColor="#00B83D"
                selected={selectedOption === "cash"}
                disabled={isCashDisabled || isLimitLoading}
                onPress={() => setSelectedOption("cash")}
              />

              <View style={{ height: 12 }} />
            </>
          )}

          {/* CARD */}
          <PaymentOptionCard
            title="Pay with Card"
            titleImage={require("@/assets/images/payment/cards.webp")}
            description="Pay the full amount in using your card."
            total={totalAmount}
            icon="credit-card"
            iconColor="#0788FF"
            selected={selectedOption === "card"}
            onPress={() => setSelectedOption("card")}
          />

          {/* CASH UNAVAILABLE BANNER */}
          {!isSubscription && isCashDisabled && (
            <View
              style={{
                marginHorizontal: 15,
                marginTop: 14,
                backgroundColor: "#FDE8E8",
                borderRadius: 24,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons
                name="information-circle"
                size={20}
                color="#991B1B"
                style={{ marginRight: 8 }}
              />
              <Text
                style={{
                  flex: 1,
                  fontSize: 12.5,
                  color: "#1F2937",
                  lineHeight: 17,
                  fontWeight: "500",
                }}
              >
                {isImmediateFinalize ? (
                  "Immediate finalization requires payment by card or through your Polygon Wallet."
                ) : isZeroCreditLimit ? (
                  "Cash on delivery payment is not available right now. Please use Online Payment."
                ) : (
                  <>
                    Cash payment is not available for orders equal or greater
                    than{" "}
                    <Text style={{ fontWeight: "700", color: "#991B1B" }}>
                      Rs.{" "}
                      {(cashLimit ?? 2000).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                    .
                  </>
                )}
              </Text>
            </View>
          )}

          {isSubscription && (
            <View
              style={{
                marginHorizontal: 15,
                marginTop: 16,
                backgroundColor: "#FFF5E9",
                borderRadius: 18,
                paddingHorizontal: 16,
                paddingVertical: 14,
              }}
            >
              <Text
                style={{
                  fontSize: 13.5,
                  fontWeight: "700",
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Please Note :
              </Text>
              <Text
                style={{
                  fontSize: 12.5,
                  color: "#4B5563",
                  lineHeight: 18,
                }}
              >
                Cash on delivery is not available for package subscription
                orders.
              </Text>
            </View>
          )}

          {!isFullCredit && !isSubscription && !isEarliestDeliveryDate() && (
            <View
              style={{
                marginHorizontal: 15,
                marginTop: 14,
                backgroundColor: "#FFF5E9",
                borderWidth: 1,
                borderColor: "#FFD8A8",
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 14,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#1E293B",
                  marginBottom: 4,
                }}
              >
                Please Note :
              </Text>
              <Text style={{ fontSize: 13, color: "#475569", lineHeight: 19 }}>
                Please review and finalize your order by{" "}
                <Text style={{ fontWeight: "700", color: "#1E293B" }}>
                  {getPaymentDueText()}
                </Text>
                {" "}after receiving your order confirmation. If paying by card or
                using Polygon Wallet to cover the full order total, complete any
                outstanding payments by the deadline.
              </Text>
            </View>
          )}

          {/* SECURE PAYMENT */}
          <View
            style={{
              marginHorizontal: 15,
              marginTop: 20,
              backgroundColor: "#EDFFF2",
              borderRadius: 18,
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons name="shield-checkmark" size={18} color="#268343" />

              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: "#268343",
                  marginLeft: 6,
                }}
              >
                100% Secure Payments
              </Text>
            </View>

            <Text
              style={{
                fontSize: 12.5,
                color: "#596B5E",
                lineHeight: 17,
                marginTop: 4,
              }}
            >
              Your payment information is safe with us and will be processed
              securely.
            </Text>
          </View>
        </View>

        {/* ─── BOTTOM SUMMARY & BUTTON ──────────────────────────────── */}
        <PaymentMethodSummary
          useCredit={useCredit}
          creditUsed={creditUsed}
          paymentAmount={paymentAmount}
          paymentMethod={paymentMethod}
          totalAmount={totalAmount}
          submitting={submitting}
          loading={isConfirming}
          disabled={isSessionExpired || remainingSeconds <= 0 || isLimitLoading}
          onConfirm={handleConfirm}
        />
      </ScrollView>

      {/* ─── COUPON MODAL ──────────────────────────────────────────────── */}
      {!isSubscription && (
        <CouponModal
          visible={couponModalVisible}
          onClose={() => setCouponModalVisible(false)}
          appliedCouponCodes={appliedCoupons.map((c) => c.code)}
          hasSellingVoucher={hasSellingVoucher}
          onApplyCoupon={(couponResult) => {
            setAppliedCoupons((prev) => {
              const incomingCode = String(couponResult.code || "").trim().toUpperCase();
              if (prev.some((c) => c.code.toUpperCase() === incomingCode)) {
                return prev;
              }
              if (prev.length === 0) {
                return [couponResult];
              }
              if (isSellingCategory(prev[0].category)) {
                return [...prev, couponResult];
              }
              return [couponResult];
            });
          }}
          deliveryMethod={orderContext?.deliveryMethod || "home"}
          deliveryCharge={effectiveDeliveryCharge}
          cartTotal={remainingCouponCartTotal}
          packageTotal={remainingCouponPackageTotal}
          hasPackages={hasPackageInCart}
          cartId={isSubscription ? undefined : orderContext?.cartId}
          isSubscription={isSubscription}
        />
      )}

      {/* ─── UNAVAILABLE ITEMS MODAL ─────────────────────────────────────── */}
      <UnavailableItemsModal
        visible={unavailableModalVisible}
        onClose={() => setUnavailableModalVisible(false)}
        onViewCart={() => {
          setUnavailableModalVisible(false);
          navigateToOrigin();
        }}
      />

      {/* ─── GO BACK CONFIRMATION MODAL ─────────────────────────────────── */}
      <BackConfirmationModal
        visible={backConfirmVisible}
        title="Are you sure you want to go back?"
        message={`Going back will cause you to lose all your\ncheckout and payment details.\nAre you sure you want to go back?`}
        confirmLabel="Yes, Go Back"
        cancelLabel="No, Stay on the page"
        onConfirm={() => {
          setBackConfirmVisible(false);
          isNavigatingAwayRef.current = true;
          clearSessionTimers();
          navigateToOrigin();
        }}
        onCancel={() => {
          setBackConfirmVisible(false);
        }}
      />

      {/* ─── PAYMENTS.LK HOSTED CHECKOUT MODAL ───────────────────────── */}
      <PaymentCheckoutModal
        visible={checkoutModalVisible}
        checkoutUrl={checkoutSession?.checkoutUrl || ""}
        orderId={checkoutSession?.orderId || ""}
        amount={paymentAmount}
        sessionId={checkoutSession?.sessionId}
        customerAddress={checkoutSession?.customerAddress}
        onSuccess={handleCheckoutSuccess}
        onCancel={handleCheckoutCancel}
        onClose={() => setCheckoutModalVisible(false)}
      />

      {/* ─── FULL SCREEN LOADING CONFIRMATION ──────────────────────────── */}
      <Modal
        visible={(submitting || isConfirming) && !checkoutModalVisible && !unconfirmedState}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              paddingVertical: 32,
              paddingHorizontal: 36,
              alignItems: "center",
              minWidth: 230,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 10,
              elevation: 10,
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
              {paymentMethod === "card" &&
                paymentAmount > 0 &&
                (isEarliestDeliveryDate() || isSubscription)
                ? "Awaiting Payment..."
                : "Confirming your order..."}
            </Text>
            <Text
              style={{
                marginTop: 6,
                fontSize: 13,
                fontWeight: "400",
                color: "#6B7280",
                textAlign: "center",
              }}
            >
              Please do not close the app.
            </Text>
          </View>
        </View>
      </Modal>

      {/* ─── ENHANCED ORDER PROCESSING MODAL (PHASE 2 & PHASE 3) ───────────── */}
      <OrderProcessingModal
        visible={submitting}
        currentStepIndex={processingStage}
        title="Processing Your Order"
        isReconciling={isReconciling}
        unconfirmedState={unconfirmedState}
        slowThresholdSeconds={5}
      />
    </View>
  );
};

export default PaymentMethod;