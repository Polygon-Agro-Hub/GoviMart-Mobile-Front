import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  Dimensions,
} from "react-native";
import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import GlobalSearchModal from "@/component/common/GlobalSearchModal";
import CustomCalendarModal, {
  validateDeliveryDate,
  getMinDeliveryDate,
  getSelectableMinDate,
  getRequiredDays,
  isWholesaleBuyer,
} from "@/component/common/CustomCalendarModal";
import CustomHeader from "@/component/common/CustomHeader";
import OrderSummary from "@/component/common/OrderSummary";
import { AlertModal } from "@/component/common/AlertModal";
import productService from "@/services/product/product.service";
import orderService from "@/services/order/order.service";
import {
  SCHEDULE_TYPE_OPTIONS,
  TIME_SLOT_OPTIONS,
  WEEK_OPTIONS,
  DAYS_OF_WEEK,
  MONTH_SHORT,
  MONTH_LONG,
  ScheduleType,
} from "@/constants/schedule";

type ScheduleOrderNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ScheduleOrder"
>;

type ScheduleOrderRouteProp = RouteProp<RootStackParamList, "ScheduleOrder">;

interface Props {
  navigation: ScheduleOrderNavigationProp;
  route: ScheduleOrderRouteProp;
}

const GAP_NOTE_START_DATE = new Date(2026, 11, 10, 0, 0, 0, 0);

const getOrdinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const getEarliestDayId = (date: Date): string => {
  const dayIdx = date.getDay();
  const found = DAYS_OF_WEEK.find((d) => d.dayIndex === dayIdx);
  return found ? found.id : "We";
};

const getTwiceWeekDayIds = (date: Date): string[] => {
  const day1Idx = date.getDay();
  const day2Idx = (day1Idx + 3) % 7;
  const day1 = DAYS_OF_WEEK.find((d) => d.dayIndex === day1Idx)?.id || "We";
  const day2 = DAYS_OF_WEEK.find((d) => d.dayIndex === day2Idx)?.id || "Sa";
  return [day1, day2];
};

const ScheduleOrderScreen: React.FC<Props> = ({ navigation, route }) => {
  const orderContext = route.params?.orderContext;
  const cartPackages = useSelector((state: RootState) => state.cart.packages);
  const userProfile = useSelector(
    (state: RootState) => (state as RootState & { auth: any }).auth?.userProfile,
  );
  const buyerType = userProfile?.buyerType || orderContext?.buyerType || "Retail";
  const isWholesale = isWholesaleBuyer(buyerType);

  const isSubscription = Boolean(
    orderContext?.isSubscription && orderContext?.subscriptionPlan,
  );

  const activePackages = useMemo(() => {
    const contextPkgs = Array.isArray(orderContext?.packages)
      ? orderContext.packages
      : [];
    if (isSubscription) {
      return contextPkgs;
    }
    return [
      ...(Array.isArray(cartPackages) ? cartPackages : []),
      ...contextPkgs,
    ];
  }, [isSubscription, cartPackages, orderContext?.packages]);

  const isAlaCarteOnly = useMemo(() => {
    return activePackages.length === 0;
  }, [activePackages]);

  const showGapNote = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today >= GAP_NOTE_START_DATE;
  }, []);

  const [scheduleType, setScheduleType] = useState<ScheduleType>(
    isSubscription ? "Once a Week" : "One Time",
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [selectedDays, setSelectedDays] = useState<string[]>(() => [
    getEarliestDayId(getSelectableMinDate(buyerType, isAlaCarteOnly)),
  ]);
  const [selectedWeeks, setSelectedWeeks] = useState<string>(() =>
    isSubscription && orderContext?.subscriptionPlan?.weeks
      ? String(orderContext.subscriptionPlan.weeks)
      : "02",
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [typeModalVisible, setTypeModalVisible] = useState(false);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [slotModalVisible, setSlotModalVisible] = useState(false);
  const [weeksModalVisible, setWeeksModalVisible] = useState(false);
  const [viewOrdersModalVisible, setViewOrdersModalVisible] = useState(false);
  const [zeroOrdersAlertVisible, setZeroOrdersAlertVisible] = useState(false);

  const isDelivery = orderContext?.deliveryMethod === "home";
  const rawDeliveryFee = isDelivery
    ? Number(orderContext?.deliveryCharge) || 0
    : 0;
  const baseTotal =
    (orderContext?.packageTotal || 0) +
    (orderContext?.productTotal || 0) -
    (orderContext?.discount || 0);
  const [matchedSubDate, setMatchedSubDate] = useState<string | null>(null);

  const handleDayToggle = (dayId: string) => {
    if (scheduleType === "Once a Week") {
      setSelectedDays([dayId]);
    } else if (scheduleType === "Twice a Week") {
      if (selectedDays.includes(dayId)) {
        if (selectedDays.length > 1) {
          setSelectedDays(selectedDays.filter((id) => id !== dayId));
        }
      } else {
        if (selectedDays.length < 2) {
          setSelectedDays([...selectedDays, dayId]);
        } else {
          setSelectedDays([selectedDays[1], dayId]);
        }
      }
    }
  };

  const [livePackageDates, setLivePackageDates] = useState<
    Record<
      number,
      { endDate?: string; startDate?: string; packageType?: string }
    >
  >({});

  useEffect(() => {
    activePackages.forEach((p) => {
      const pid = p.id || p.packageId;
      if (pid) {
        productService
          .getPackageDetails(pid)
          .then((res) => {
            if (res?.data) {
              const returnedType =
                res.data.packageType || res.data.packageInfo?.packageType;
              const returnedEndDate =
                res.data.endDate || res.data.packageInfo?.endDate;
              const returnedStartDate =
                res.data.startDate || res.data.packageInfo?.startDate;
              if (returnedEndDate || returnedStartDate || returnedType) {
                setLivePackageDates((prev) => ({
                  ...prev,
                  [pid]: {
                    endDate: returnedEndDate || prev[pid]?.endDate,
                    startDate: returnedStartDate || prev[pid]?.startDate,
                    packageType: returnedType || prev[pid]?.packageType,
                  },
                }));
              }
            }
          })
          .catch(() => { });
      }
    });
  }, [activePackages]);

  // ─── SEASONAL PACKAGE CUTOFF & BANNER LOGIC ─────────────────────────────
  const seasonalInfo = useMemo(() => {
    const allPkgs: any[] = activePackages.map((pkg) => {
      const pid = pkg.id || pkg.packageId;
      const live = pid ? livePackageDates[pid] : null;
      return {
        ...pkg,
        endDate: live?.endDate !== undefined ? live.endDate : pkg.endDate,
        startDate:
          live?.startDate !== undefined ? live.startDate : pkg.startDate,
        packageType:
          live?.packageType !== undefined ? live.packageType : pkg.packageType,
      };
    });

    const seasonalPackages = allPkgs.filter((pkg) => {
      if (!pkg?.endDate && !pkg?.startDate) return false;
      const type = (pkg.packageType || "").trim().toLowerCase();
      return type === "one time" || !pkg.packageType || type.includes("one");
    });

    if (seasonalPackages.length === 0) return null;

    const parseDateStr = (dateStr: any) => {
      if (!dateStr) return null;
      if (dateStr instanceof Date) return dateStr;
      const str = String(dateStr).trim();
      if (str.includes("T") || str.includes("Z")) {
        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
          return new Date(
            parsed.getFullYear(),
            parsed.getMonth(),
            parsed.getDate(),
          );
        }
      }
      if (str.includes("-")) {
        const parts = str.split("T")[0].split("-");
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
          return new Date(y, m, d);
        }
      }
      const parsed = new Date(str);
      return isNaN(parsed.getTime()) ? null : parsed;
    };

    let earliestExpiryDate: Date | null = null;
    let hasStartDate = false;
    for (const pkg of seasonalPackages) {
      if (pkg.endDate) {
        const d = parseDateStr(pkg.endDate);
        if (d) {
          if (!earliestExpiryDate || d < earliestExpiryDate) {
            earliestExpiryDate = d;
          }
        }
      }
      if (pkg.startDate) {
        hasStartDate = true;
      }
    }

    if (!earliestExpiryDate && !hasStartDate) return null;

    const gapDays = getRequiredDays(buyerType, isAlaCarteOnly) - 1;

    const minAvailDate = getSelectableMinDate(buyerType, isAlaCarteOnly);
    minAvailDate.setHours(0, 0, 0, 0);
    const effectiveStartDate = minAvailDate;

    let expiryDay = 0;
    let cutoffDate: Date | null = null;
    let sorryExpiryDate: Date | null = null;
    if (earliestExpiryDate) {
      expiryDay = earliestExpiryDate.getDate();

      cutoffDate = new Date(earliestExpiryDate.getTime());
      cutoffDate.setDate(cutoffDate.getDate() - 2);
      cutoffDate.setHours(23, 59, 59, 999);
      sorryExpiryDate = new Date(cutoffDate.getTime());
    }

    const expiryDayOrdinal = cutoffDate ? getOrdinal(cutoffDate.getDate()) : "";
    const expiryMonthFull = cutoffDate ? MONTH_LONG[cutoffDate.getMonth()] : "";
    const expiryYear = cutoffDate ? cutoffDate.getFullYear() : 0;
    const sorryExpiryDay = sorryExpiryDate ? sorryExpiryDate.getDate() : 0;
    const sorryExpiryMonth = sorryExpiryDate
      ? MONTH_LONG[sorryExpiryDate.getMonth()]
      : "";
    const sorryExpiryYear = sorryExpiryDate ? sorryExpiryDate.getFullYear() : 0;
    const startMonth = MONTH_SHORT[effectiveStartDate.getMonth()];
    const startMonthLong = MONTH_LONG[effectiveStartDate.getMonth()];
    const startYear = effectiveStartDate.getFullYear();
    const startDay = effectiveStartDate.getDate();
    const startDayOrdinal = getOrdinal(startDay);
    const endMonth = cutoffDate ? MONTH_SHORT[cutoffDate.getMonth()] : "";
    const endMonthLong = cutoffDate ? MONTH_LONG[cutoffDate.getMonth()] : "";
    const endDay = cutoffDate ? cutoffDate.getDate() : 0;
    const endDayOrdinal = cutoffDate ? getOrdinal(endDay) : "";
    const endYear = cutoffDate ? cutoffDate.getFullYear() : 0;
    const rangeTextLong = cutoffDate
      ? `${startDayOrdinal} ${startMonthLong} ${startYear} - ${endDayOrdinal} ${endMonthLong} ${endYear}`
      : `From ${startDayOrdinal} ${startMonthLong} ${startYear} onward`;

    const rangeTextShort = cutoffDate
      ? `${startMonth} ${startDay}, ${startYear} – ${endMonth} ${endDay}, ${endYear}`
      : `From ${startMonth} ${startDay}, ${startYear}`;

    const isAvailableNow = cutoffDate ? effectiveStartDate <= cutoffDate : true;
    const hasPackageUnavailableOnEarliest = false;

    return {
      gapDays,
      expiryDay,
      expiryDayOrdinal,
      expiryMonthFull,
      expiryYear,
      sorryExpiryDay,
      sorryExpiryMonth,
      sorryExpiryYear,
      cutoffDate,
      minAvailDate,
      earliestStartDate: null as Date | null,
      effectiveStartDate,
      hasPackageUnavailableOnEarliest,
      rangeTextLong,
      rangeTextShort,
      startDateFormatted: `${startMonth} ${startDay}, ${startYear}`,
      isAvailableNow,
    };
  }, [
    activePackages,
    orderContext,
    livePackageDates,
    buyerType,
    isWholesale,
    isAlaCarteOnly,
  ]);

  useEffect(() => {
    const earliestDate =
      seasonalInfo?.effectiveStartDate ||
      getSelectableMinDate(buyerType, isAlaCarteOnly);
    if (scheduleType === "Once a Week") {
      setSelectedDays([getEarliestDayId(earliestDate)]);
    } else if (scheduleType === "Twice a Week") {
      setSelectedDays(getTwiceWeekDayIds(earliestDate));
    }

    if (seasonalInfo?.effectiveStartDate && selectedDate) {
      const currentSelected = new Date(selectedDate.replace(/\//g, "-"));
      currentSelected.setHours(0, 0, 0, 0);
      const minStart = new Date(seasonalInfo.effectiveStartDate);
      minStart.setHours(0, 0, 0, 0);
      if (currentSelected < minStart) {
        const yyyy = minStart.getFullYear();
        const mm = String(minStart.getMonth() + 1).padStart(2, "0");
        const dd = String(minStart.getDate()).padStart(2, "0");
        setSelectedDate(`${yyyy}/${mm}/${dd}`);
      }
    }
  }, [seasonalInfo?.effectiveStartDate, scheduleType, buyerType, isAlaCarteOnly]);

  useEffect(() => {
    if (!selectedDate) return;
    const minDate = seasonalInfo?.effectiveStartDate
      ? new Date(seasonalInfo.effectiveStartDate)
      : getSelectableMinDate(buyerType, isAlaCarteOnly);
    minDate.setHours(0, 0, 0, 0);
    const picked = new Date(selectedDate.replace(/\//g, "-"));
    picked.setHours(0, 0, 0, 0);
    if (picked < minDate) {
      setSelectedDate(null);
    }

  }, [isAlaCarteOnly, buyerType]);

  const { calculatedOrders, unfilteredFirstScheduledDate } = useMemo<{
    calculatedOrders: Array<{
      index: number;
      label: string;
      dateStr: string;
      isoDate: string;
      dateObj: Date;
    }>;
    unfilteredFirstScheduledDate: Date | null;
  }>(() => {
    if (scheduleType === "One Time") {
      return { calculatedOrders: [], unfilteredFirstScheduledDate: null };
    }

    const numWeeks =
      isSubscription && orderContext?.subscriptionPlan?.weeks
        ? orderContext.subscriptionPlan.weeks
        : parseInt(selectedWeeks, 10) || 2;
    const minDate = seasonalInfo?.effectiveStartDate
      ? new Date(seasonalInfo.effectiveStartDate)
      : getSelectableMinDate(buyerType, isAlaCarteOnly);
    minDate.setHours(0, 0, 0, 0);

    const dayIndices = selectedDays.map((id) => {
      const found = DAYS_OF_WEEK.find((d) => d.id === id);
      return found !== undefined ? found.dayIndex : 1;
    });

    let rawFirstDate: Date | null = null;
    let allDates: Date[] = [];

    dayIndices.forEach((targetDayIndex) => {
      const firstDate = new Date(minDate);
      while (firstDate.getDay() !== targetDayIndex) {
        firstDate.setDate(firstDate.getDate() + 1);
      }
      if (!rawFirstDate || firstDate < rawFirstDate) {
        rawFirstDate = firstDate;
      }

      for (let w = 0; w < numWeeks; w++) {
        const nextDate = new Date(firstDate);
        nextDate.setDate(firstDate.getDate() + w * 7);
        allDates.push(nextDate);
      }
    });

    allDates.sort((a, b) => a.getTime() - b.getTime());

    if (seasonalInfo?.cutoffDate) {
      const cutoff = seasonalInfo.cutoffDate;
      allDates = allDates.filter((d) => d <= cutoff);
    }

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    const formattedOrders = allDates.map((date, idx) => {
      const month = MONTH_LONG[date.getMonth()];
      const day = pad(date.getDate());
      const year = date.getFullYear();
      const formatted = `${month} ${day}, ${year}`;
      const isoDate = `${year}-${pad(date.getMonth() + 1)}-${day}`;
      const label = `${getOrdinal(idx + 1)} Order`;
      return {
        index: idx + 1,
        label,
        dateStr: formatted,
        isoDate,
        dateObj: date,
      };
    });

    return {
      calculatedOrders: formattedOrders,
      unfilteredFirstScheduledDate: rawFirstDate,
    };
  }, [
    scheduleType,
    selectedDays,
    selectedWeeks,
    isSubscription,
    orderContext?.subscriptionPlan?.weeks,
    seasonalInfo,
    buyerType,
    isAlaCarteOnly,
  ]);

  const targetScheduleDate = useMemo(() => {
    if (isSubscription || !isDelivery) return null;
    if (scheduleType === "One Time") {
      return selectedDate ? selectedDate.replace(/\//g, "-") : null;
    }
    return calculatedOrders[0]?.isoDate || null;
  }, [isSubscription, isDelivery, scheduleType, selectedDate, calculatedOrders]);

  useEffect(() => {
    let active = true;

    if (!targetScheduleDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetScheduleDate)) {
      setMatchedSubDate(null);
      return;
    }

    const checkConfirmedSub = async () => {
      try {
        const res = await orderService.checkConfirmedSubscriptionOnDate(
          targetScheduleDate,
        );
        if (!active) return;
        if (res?.data?.status && res?.data?.hasConfirmedSubscription) {
          setMatchedSubDate(res.data.sheduleDate || targetScheduleDate);
        } else {
          setMatchedSubDate(null);
        }
      } catch (err) {
        console.error("Error checking confirmed subscription on date:", err);
        if (active) setMatchedSubDate(null);
      }
    };

    checkConfirmedSub();
    return () => {
      active = false;
    };
  }, [targetScheduleDate]);

  const isFreeDeliveryBySub = Boolean(
    !isSubscription && isDelivery && matchedSubDate && matchedSubDate === targetScheduleDate,
  );
  const deliveryFee = isFreeDeliveryBySub ? 0 : rawDeliveryFee;
  const finalTotal = Math.max(0, baseTotal + deliveryFee);

  const formattedSubDate = useMemo(() => {
    if (!matchedSubDate) return "";
    const parts = matchedSubDate.split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
      return matchedSubDate;
    }
    const [year, month, day] = parts;
    return `${getOrdinal(day)} ${MONTH_LONG[month - 1]} ${year}`;
  }, [matchedSubDate]);

  const handleOpenViewOrders = () => {
    if (calculatedOrders.length === 0) {
      setZeroOrdersAlertVisible(true);
    } else {
      setViewOrdersModalVisible(true);
    }
  };


  const isReady = useMemo(() => {
    if (scheduleType === "One Time") {
      return selectedDate !== null && selectedTimeSlot !== null;
    }
    if (scheduleType === "Once a Week") {
      return (
        selectedDays.length === 1 &&
        selectedWeeks !== null &&
        selectedTimeSlot !== null
      );
    }
    if (scheduleType === "Twice a Week") {
      return (
        selectedDays.length === 2 &&
        selectedWeeks !== null &&
        selectedTimeSlot !== null
      );
    }
    return false;
  }, [
    scheduleType,
    selectedDate,
    selectedDays,
    selectedWeeks,
    selectedTimeSlot,
  ]);

  const handleProceed = () => {
    if (scheduleType === "One Time") {
      if (!selectedDate) {
        Alert.alert("Required", "Please select a delivery date.");
        return;
      }

      const dateValidation = validateDeliveryDate(
        selectedDate,
        seasonalInfo?.effectiveStartDate
          ? seasonalInfo.effectiveStartDate
          : undefined,
        buyerType,
        isAlaCarteOnly,
      );
      if (!dateValidation.isValid) {
        Alert.alert("Invalid Date", dateValidation.error);
        return;
      }

      if (seasonalInfo?.cutoffDate) {
        const selected = new Date(selectedDate.replace(/\//g, "-"));
        selected.setHours(0, 0, 0, 0);
        const cutoff = new Date(seasonalInfo.cutoffDate);
        cutoff.setHours(23, 59, 59, 999);
        if (selected > cutoff) {
          Alert.alert(
            "Package Expired",
            `Selected package is not available after ${seasonalInfo.rangeTextShort.split("–")[1]?.trim() || "the cutoff date"}.`,
          );
          return;
        }
      }

      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot.");
        return;
      }
    } else if (scheduleType === "Once a Week") {
      if (selectedDays.length !== 1) {
        Alert.alert("Required", "Please select 1 delivery day for the week.");
        return;
      }
      if (calculatedOrders.length === 0) {
        setZeroOrdersAlertVisible(true);
        return;
      }
      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot.");
        return;
      }
    } else if (scheduleType === "Twice a Week") {
      if (selectedDays.length !== 2) {
        Alert.alert("Required", "Please select 2 delivery days for the week.");
        return;
      }
      if (calculatedOrders.length === 0) {
        setZeroOrdersAlertVisible(true);
        return;
      }
      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot.");
        return;
      }
    }

    const effectiveFirstDate =
      scheduleType === "One Time"
        ? selectedDate?.replace(/\//g, "-")
        : calculatedOrders[0]?.isoDate || "";

    const sysEarliestDate = getMinDeliveryDate(buyerType, isAlaCarteOnly);
    sysEarliestDate.setHours(0, 0, 0, 0);

    const hasPackageUnavailableOnEarliest = Boolean(
      seasonalInfo?.hasPackageUnavailableOnEarliest,
    );

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const earliestDateStr = `${sysEarliestDate.getFullYear()}-${pad(
      sysEarliestDate.getMonth() + 1,
    )}-${pad(sysEarliestDate.getDate())}`;

    const updatedContext = {
      ...orderContext,
      buyerType: buyerType,
      grandTotal: finalTotal,
      deliveryCharge: deliveryFee,
      checkoutDetails: {
        ...(orderContext?.checkoutDetails || {
          deliveryMethod: (orderContext?.deliveryMethod || "home") as
            | "home"
            | "pickup",
        }),
        scheduleType,
        deliveryDate: effectiveFirstDate,
        earliestDeliveryDate: hasPackageUnavailableOnEarliest
          ? null
          : earliestDateStr,
        hasPackageUnavailableOnEarliest,
        recurringDays: selectedDays,
        validityWeeks:
          isSubscription && orderContext?.subscriptionPlan?.weeks
            ? String(orderContext.subscriptionPlan.weeks)
            : selectedWeeks,
        timeSlot: selectedTimeSlot || undefined,
        calculatedOrders: calculatedOrders.map((o) => ({
          index: o.index,
          label: o.label,
          date: o.isoDate || o.dateStr,
        })),
      },
    };

    navigation.navigate("PaymentMethod", {
      total: finalTotal,
      orderContext: updatedContext,
    });
  };

  const renderInfoBanner = () => {
    if (seasonalInfo && seasonalInfo.expiryDay) {
      return (
        <View
          style={{
            backgroundColor: "#FFF5E9",
            borderWidth: 1,
            borderColor: "#FFD8A8",
            borderRadius: 16,
            padding: 14,
            marginBottom: 16,
          }}
        >
          <Text style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}>
            <Text style={{ fontWeight: "700" }}>Note : </Text>
            {showGapNote ? `A ${seasonalInfo.gapDays}-day gap is required. ` : ""}
            Packages expiring on the {seasonalInfo.expiryDayOrdinal}
            {seasonalInfo.expiryMonthFull
              ? ` ${seasonalInfo.expiryMonthFull}`
              : ""}
            {seasonalInfo.expiryYear ? ` ${seasonalInfo.expiryYear}` : ""} can
            be ordered between the {seasonalInfo.rangeTextLong}.
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              marginTop: 10,
            }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: "#EA580C",
                marginRight: 8,
                marginTop: 5,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, color: "#1E293B" }}>
                Available schedule dates:
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: "#1E293B",
                  marginTop: 2,
                }}
              >
                {seasonalInfo.rangeTextShort}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    const gapDays =
      seasonalInfo?.gapDays ?? getRequiredDays(buyerType, isAlaCarteOnly) - 1;
    const startDateStr =
      seasonalInfo?.startDateFormatted ||
      (() => {
        const minDate = getSelectableMinDate(buyerType, isAlaCarteOnly);
        return `${MONTH_SHORT[minDate.getMonth()]} ${minDate.getDate()}, ${minDate.getFullYear()}`;
      })();

    return (
      <View
        style={{
          backgroundColor: "#FFF5E9",
          borderWidth: 1,
          borderColor: "#FFD8A8",
          borderRadius: 16,
          padding: 14,
          marginBottom: 16,
        }}
      >
        {showGapNote && (
          <Text style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}>
            <Text style={{ fontWeight: "700" }}>Note : </Text>A {gapDays}-day
            gap is required.
          </Text>
        )}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: showGapNote ? 8 : 0,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: "#EA580C",
              marginRight: 8,
            }}
          />
          <Text style={{ fontSize: 13, color: "#1E293B" }}>
            Scheduling available from{" "}
            <Text style={{ fontWeight: "700" }}>{startDateStr}</Text> onward.
          </Text>
        </View>
      </View>
    );
  };

  const renderDayButton = (day: { id: string; label: string }) => {
    const isSelected = selectedDays.includes(day.id);
    return (
      <TouchableOpacity
        key={day.id}
        activeOpacity={0.8}
        onPress={() => handleDayToggle(day.id)}
        style={{
          width: 46,
          height: 46,
          borderRadius: 10,
          backgroundColor: isSelected ? "#000000" : "#FFFFFF",
          borderWidth: 1,
          borderColor: isSelected ? "#000000" : "#BAC2C7",
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOpacity: isSelected ? 0.2 : 0.04,
          shadowOffset: { width: 0, height: 1 },
          shadowRadius: 2,
          elevation: isSelected ? 3 : 1,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: isSelected ? "700" : "500",
            color: isSelected ? "#FFFFFF" : "#64748B",
          }}
        >
          {day.label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderTimeSlotField = (placeholder: string) => (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => setSlotModalVisible(true)}
      style={{
        height: 64,
        borderRadius: 32,
        borderWidth: 1,
        borderColor: "#BAC2C7",
        backgroundColor: "#FFFFFF",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        marginBottom: 16,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#000000",
          justifyContent: "center",
          alignItems: "center",
          marginRight: 12,
        }}
      >
        <FontAwesome5 name="clock" size={18} color="#FFFFFF" solid />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 12, color: "#64748B" }}>
          Schedule Time Slot
        </Text>
        <Text
          style={{
            fontSize: 14,
            fontWeight: selectedTimeSlot ? "600" : "400",
            color: selectedTimeSlot ? "#000000" : "#9CA3AF",
            marginTop: 2,
          }}
        >
          {selectedTimeSlot || placeholder}
        </Text>
      </View>

      <Ionicons name="chevron-down" size={18} color="#111111" />
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* ─── HEADER ──────────────────────────────────────────────────────── */}
      <CustomHeader
        title="Schedule the Order"
        showBackButton
        navigation={navigation}
      />

      {/* ─── CONTENT ─────────────────────────────────────────────────────── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 5 }}>
          <Text
            style={{
              textAlign: "center",
              fontSize: 12,
              color: "#6B7280",
              marginBottom: 24,
            }}
          >
            We'll deliver your order within this time slot.
          </Text>

          {/* 1. Schedule Type */}
          <TouchableOpacity
            activeOpacity={isSubscription ? 1 : 0.85}
            disabled={isSubscription}
            onPress={() => {
              if (!isSubscription) setTypeModalVisible(true);
            }}
            style={{
              height: 64,
              borderRadius: 32,
              borderWidth: 1,
              borderColor: "#BAC2C7",
              backgroundColor: "#FFFFFF",
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 14,
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "#000000",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 12,
              }}
            >
              <FontAwesome5 name="bars" size={16} color="#FFFFFF" solid />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>
                Schedule Type
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: "#000000",
                  marginTop: 2,
                }}
              >
                {scheduleType}
              </Text>
            </View>

            {!isSubscription && (
              <Ionicons name="chevron-down" size={18} color="#111111" />
            )}
          </TouchableOpacity>

          {/* HR Divider */}
          <View
            style={{
              height: 1,
              backgroundColor: "#E1E7EE",
              marginVertical: 14,
            }}
          />

          {/* Seasonal Package Info Banner or General Gap Banner */}
          {renderInfoBanner()}

          {/* ONE TIME ORDER FLOW */}
          {scheduleType === "One Time" && (
            <>
              {/* Schedule Date */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setDateModalVisible(true)}
                style={{
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "#F2F2F6",
                  borderColor: "#BAC2C7",
                  borderWidth: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  marginBottom: 20,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "#000000",
                    justifyContent: "center",
                    alignItems: "center",
                    marginRight: 12,
                  }}
                >
                  <FontAwesome5
                    name="calendar"
                    size={18}
                    color="#FFFFFF"
                    solid
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, color: "#64748B" }}>
                    Schedule Date
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: selectedDate ? "600" : "400",
                      color: selectedDate ? "#000000" : "#9CA3AF",
                      marginTop: 2,
                    }}
                  >
                    {selectedDate || "YYYY/MM/DD"}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Schedule Time Slot */}
              {renderTimeSlotField("Select Time Slot")}
            </>
          )}

          {/* ONCE A WEEK / TWICE A WEEK RECURRING FLOW */}
          {scheduleType !== "One Time" && (
            <>
              {/* Day Selector Heading */}
              <Text
                style={{
                  textAlign: "center",
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111111",
                  marginBottom: 14,
                }}
              >
                {scheduleType === "Once a Week"
                  ? "Select a day"
                  : "Select 2 days"}
              </Text>

              {/* Days Grid */}
              <View style={{ alignItems: "center", marginBottom: 20 }}>
                <View
                  style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
                >
                  {DAYS_OF_WEEK.slice(0, 4).map(renderDayButton)}
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  {DAYS_OF_WEEK.slice(4, 7).map(renderDayButton)}
                </View>
              </View>

              {isSubscription ? (
                <>
                  {/* Subscription Label */}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#111111",
                      marginBottom: 10,
                      marginLeft: 4,
                    }}
                  >
                    Subscription
                  </Text>

                  {/* Fixed Subscription Duration Box */}
                  <View
                    style={{
                      height: 64,
                      borderRadius: 32,
                      borderWidth: 1,
                      borderColor: "#BAC2C7",
                      backgroundColor: "#FFFFFF",
                      justifyContent: "center",
                      paddingHorizontal: 18,
                      marginBottom: 16,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: "#64748B" }}>
                      You will get this pack once a week for :
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: "#000000",
                        marginTop: 2,
                      }}
                    >
                      {orderContext?.subscriptionPlan?.title || "12 Months"}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  {/* Validity Period Label */}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: "#111111",
                      marginBottom: 10,
                      marginLeft: 4,
                    }}
                  >
                    Select Validity Period
                  </Text>

                  {/* Validity Period Dropdown */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setWeeksModalVisible(true)}
                    style={{
                      height: 64,
                      borderRadius: 32,
                      borderWidth: 1,
                      borderColor: "#BAC2C7",
                      backgroundColor: "#FFFFFF",
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 16,
                      marginBottom: 16,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>
                        Select Weeks
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#000000",
                          marginTop: 2,
                        }}
                      >
                        {WEEK_OPTIONS.find((w) => w.value === selectedWeeks)
                          ?.label || `${selectedWeeks} Weeks`}
                      </Text>
                    </View>

                    <Ionicons name="chevron-down" size={18} color="#111111" />
                  </TouchableOpacity>
                </>
              )}

              {/* Schedule Time Slot */}
              {renderTimeSlotField("Select From Here")}

              {/* View My Orders Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleOpenViewOrders}
                style={{
                  width: 170,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: "#000000",
                  alignSelf: "center",
                  justifyContent: "center",
                  alignItems: "center",
                  marginVertical: 14,
                  shadowColor: "#000",
                  shadowOpacity: 0.15,
                  shadowOffset: { width: 0, height: 2 },
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontSize: 14,
                    fontWeight: "700",
                  }}
                >
                  View My Orders
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* ─── FREE DELIVERY UNLOCKED BANNER (SAME-DAY SUBSCRIPTION) ────── */}
        {isFreeDeliveryBySub && (
          <View
            style={{
              marginHorizontal: 16,
              marginBottom: 12,
              backgroundColor: "#E6FFF9",
              borderRadius: 16,
              paddingHorizontal: 16,
              paddingVertical: 14,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: "#16896C",
                marginBottom: 4,
              }}
            >
              Free Delivery Unlocked!
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: "#16896C",
                lineHeight: 19,
              }}
            >
              {scheduleType === "One Time"
                ? `Your order's delivery is free because it's scheduled for ${formattedSubDate}, the same day as your subscription order. Enjoy free delivery with no additional charges!`
                : `Your first order's delivery is free because it's scheduled for ${formattedSubDate}, the same day as your subscription order. Enjoy free delivery with no additional charges!`}
            </Text>
          </View>
        )}

        {/* ─── BOTTOM SUMMARY & BUTTON ─────────────────────────────────── */}
        <OrderSummary
          packageTotal={orderContext?.packageTotal || 0}
          packageAmountText={
            orderContext?.isSubscription && orderContext?.subscriptionPlan
              ? `Rs. ${orderContext.subscriptionPlan.pricePerWeek.toLocaleString(
                  "en-US",
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  },
                )} X ${orderContext.subscriptionPlan.weeks}`
              : undefined
          }
          productTotal={orderContext?.productTotal || 0}
          discount={orderContext?.discount || 0}
          discountLabel="Received Discount"
          deliveryFee={isSubscription || isDelivery ? deliveryFee : undefined}
          originalDeliveryFee={isFreeDeliveryBySub ? rawDeliveryFee : undefined}
          isFreeDelivery={Boolean(orderContext?.isSubscription) || isFreeDeliveryBySub}
          grandTotal={finalTotal}
          buttonText="Proceed to Payment"
          disabled={!isReady}
          onCheckout={handleProceed}
        />
      </ScrollView>

      {/* ─── POPUP: SCHEDULE TYPE ─────────────────────────────────────── */}
      <GlobalSearchModal
        visible={!isSubscription && typeModalVisible}
        onClose={() => setTypeModalVisible(false)}
        title="Select Schedule Type"
        searchPlaceholder="Search schedule type..."
        data={SCHEDULE_TYPE_OPTIONS.map((type) => ({
          label: type,
          value: type,
        }))}
        selectedItems={[scheduleType]}
        onSelect={(selectedValues) => {
          if (selectedValues.length > 0) {
            const newType = selectedValues[0] as ScheduleType;
            setScheduleType(newType);
            const earliestDate =
              seasonalInfo?.effectiveStartDate ||
              getSelectableMinDate(buyerType, isAlaCarteOnly);
            if (newType === "Once a Week" && selectedDays.length !== 1) {
              setSelectedDays([getEarliestDayId(earliestDate)]);
            } else if (
              newType === "Twice a Week" &&
              selectedDays.length !== 2
            ) {
              setSelectedDays(getTwiceWeekDayIds(earliestDate));
            }
          }
        }}
      />

      {/* ─── POPUP: SCHEDULE DATE ─────────────────────────────────────── */}
      <CustomCalendarModal
        visible={dateModalVisible}
        onClose={() => setDateModalVisible(false)}
        selectedDate={selectedDate}
        buyerType={buyerType}
        alaCarteOnly={isAlaCarteOnly}
        showPreparationNotice={showGapNote}
        minDate={
          seasonalInfo?.effectiveStartDate
            ? seasonalInfo.effectiveStartDate
            : undefined
        }
        maxDate={seasonalInfo?.cutoffDate ? seasonalInfo.cutoffDate : undefined}
        onSelectDate={(newDate) => {
          setSelectedDate(newDate);
        }}
      />

      {/* ─── POPUP: VALIDITY PERIOD (WEEKS) ───────────────────────────── */}
      <GlobalSearchModal
        visible={weeksModalVisible}
        onClose={() => setWeeksModalVisible(false)}
        title="Select Validity Period"
        searchPlaceholder="Search weeks..."
        data={WEEK_OPTIONS}
        selectedItems={[selectedWeeks]}
        onSelect={(selectedValues) => {
          if (selectedValues.length > 0) {
            setSelectedWeeks(selectedValues[0]);
          }
        }}
      />

      {/* ─── POPUP: SCHEDULE TIME SLOT ────────────────────────────────── */}
      <GlobalSearchModal
        visible={slotModalVisible}
        onClose={() => setSlotModalVisible(false)}
        title="Select Time Slot"
        data={TIME_SLOT_OPTIONS.map((slot) => ({
          label: slot,
          value: slot,
        }))}
        selectedItems={selectedTimeSlot ? [selectedTimeSlot] : []}
        showSearch={false}
        onSelect={(selectedValues) => {
          if (selectedValues.length > 0) {
            setSelectedTimeSlot(selectedValues[0]);
          }
        }}
      />

      {/* ─── POPUP: VIEW MY ORDERS (CALCULATED DATES MODAL) ─────────────── */}
      <Modal
        visible={viewOrdersModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setViewOrdersModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 16,
          }}
        >
          <View
            style={{
              width: "92%",
              maxHeight: Dimensions.get("window").height * 0.72,
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              overflow: "hidden",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.18,
              shadowRadius: 10,
              elevation: 8,
            }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: 20,
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderBottomColor: "#E5E7EB",
              }}
            >
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: "700",
                  color: "#111111",
                }}
              >
                Total Orders ({String(calculatedOrders.length).padStart(2, "0")}
                )
              </Text>

              <TouchableOpacity
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => setViewOrdersModalVisible(false)}
              >
                <MaterialIcons name="close" size={24} color="#666666" />
              </TouchableOpacity>
            </View>

            {/* Order Dates List */}
            <ScrollView
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              style={{
                maxHeight: Dimensions.get("window").height * 0.58,
              }}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 14,
                paddingBottom: 20,
              }}
            >
              {/* Same banner as the main screen */}
              {renderInfoBanner()}

              {calculatedOrders.map((order) => (
                <View key={order.index} style={{ marginBottom: 12 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      paddingVertical: 6,
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "500",
                        color: "#64748B",
                        width: 90,
                      }}
                    >
                      {order.label}
                    </Text>

                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: "#111111",
                        marginRight: 6,
                      }}
                    >
                      :
                    </Text>

                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: "#111111",
                        flex: 1,
                      }}
                    >
                      {order.dateStr}
                    </Text>
                  </View>

                  {/* Badge for 1st order */}
                  {order.index === 1 &&
                    (() => {
                      const sysEarliestDate = getMinDeliveryDate(
                        buyerType,
                        isAlaCarteOnly,
                      );
                      sysEarliestDate.setHours(0, 0, 0, 0);

                      const hasPackageUnavailableOnEarliest = Boolean(
                        seasonalInfo?.hasPackageUnavailableOnEarliest,
                      );
                      if (hasPackageUnavailableOnEarliest) return null;

                      const earliestTime = sysEarliestDate.getTime();
                      const orderTime = new Date(
                        order.dateObj.getFullYear(),
                        order.dateObj.getMonth(),
                        order.dateObj.getDate(),
                      ).getTime();

                      if (isSubscription || orderTime !== earliestTime) return null;

                      return (
                        <View
                          style={{
                            width: "100%",
                            alignSelf: "stretch",
                            paddingHorizontal: 12,
                            paddingVertical: 10,
                            borderRadius: 14,
                            borderWidth: 1,
                            borderColor: "#818CF8",
                            backgroundColor: "#F5F6FF",
                            alignItems: "center",
                            justifyContent: "center",
                            marginVertical: 10,
                          }}
                        >
                          <Text
                            style={{
                              color: "#4F46E5",
                              fontSize: 13,
                              fontWeight: "600",
                              textAlign: "center",
                            }}
                          >
                            Only need to pay for this 1st order today.
                          </Text>
                        </View>
                      );
                    })()}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── ALERT MODAL FOR 0 AVAILABLE DATES ───────────────────────── */}
      <AlertModal
        visible={zeroOrdersAlertVisible}
        type="error"
        title="We’re Sorry"
        message={`We’re sorry, but we’re unable to fulfill your request at this time. Unfortunately, there are no available dates within the next two weeks, and your package expires on ${seasonalInfo && seasonalInfo.sorryExpiryDay ? `${seasonalInfo.sorryExpiryMonth} ${seasonalInfo.sorryExpiryDay}, ${seasonalInfo.sorryExpiryYear}` : "this date"}.\n\nWe apologize for the inconvenience and appreciate your understanding.`}
        onClose={() => setZeroOrdersAlertVisible(false)}
        showOkButton={true}
        okButtonText="OK"
      />
    </View>
  );
};

export default ScheduleOrderScreen;