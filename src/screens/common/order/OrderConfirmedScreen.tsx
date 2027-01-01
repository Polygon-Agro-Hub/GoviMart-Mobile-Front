import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  BackHandler,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import cardStorageService, {
  SavedCard,
} from "@/services/payment/cardStorageService";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import { RootStackParamList } from "@/types/types";
import { RootState } from "@/store";
import { clearCart } from "@/store/cartSlice";
import orderService from "@/services/order/order.service";
import customerService from "@/services/customer/customer.service";
import * as Print from "expo-print";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import * as ImageManipulator from "expo-image-manipulator";
import { buildInvoiceHtml, InvoiceData } from "@/utils/invoiceGenerator";
import { getMinDeliveryDate } from "@/component/common/CustomCalendarModal";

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

type OrderConfirmedNavigationProp = StackNavigationProp<
  RootStackParamList,
  "OrderConfirmed"
>;

type OrderConfirmedRouteProp = RouteProp<RootStackParamList, "OrderConfirmed">;

interface Props {
  navigation: OrderConfirmedNavigationProp;
  route: OrderConfirmedRouteProp;
}

const OrderConfirmed: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const userProfile = useSelector((state: RootState) => state.auth.userProfile);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [apiPayment, setApiPayment] = useState<{
    creditPaid: number;
    moneyPaid: number;
    paymentMethod?: string;
  } | null>(null);
  const orderContext = route.params?.orderContext;
  const isSubscription = Boolean(
    orderContext?.isSubscription && orderContext?.subscriptionPlan,
  );
  const invoiceNo = route.params?.invoiceNumber || "INV-PENDING";
  const passedTotal = route.params?.total;
  const [savedCard, setSavedCard] = useState<SavedCard | null>(
    (orderContext as any)?.savedCard || null
  );

  React.useEffect(() => {
    if (!isSubscription) {
      dispatch(clearCart());
    }
  }, [dispatch, isSubscription]);

  React.useEffect(() => {
    if (!savedCard && userProfile?.id) {
      let isMounted = true;
      cardStorageService
        .getSavedCard(userProfile.id)
        .then((card) => {
          if (isMounted && card) setSavedCard(card);
        })
        .catch(() => { });
      return () => {
        isMounted = false;
      };
    }
  }, [userProfile?.id, savedCard]);

  React.useEffect(() => {
    const orderId = route.params?.orderId;
    const processOrderId = (route.params as any)?.processOrderId;
    const targetQueryId = processOrderId || orderId;
    if (!targetQueryId) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await orderService.getInvoice(targetQueryId, {
          processOrderId: processOrderId ? String(processOrderId) : undefined,
          invNo:
            invoiceNo && invoiceNo !== "INV-PENDING" ? invoiceNo : undefined,
        });
        if (cancelled) return;
        if (res.data?.status && res.data?.invoice) {
          const inv = res.data.invoice.invoice || res.data.invoice;
          setApiPayment({
            creditPaid: parseFloat(String(inv.creditPaid ?? 0)) || 0,
            moneyPaid: parseFloat(String(inv.moneyPaid ?? 0)) || 0,
            paymentMethod: inv.paymentMethod || inv.payment_method,
          });
        }
      } catch (e) {
        // fall back to local order context
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [route.params?.orderId, invoiceNo]);

  const now = new Date();
  const formattedDate = now.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const formattedTime = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const calcOrders = orderContext?.checkoutDetails?.calculatedOrders || [];
  let displayScheduleDate = "As Scheduled";
  if (calcOrders.length > 0) {
    displayScheduleDate =
      calcOrders[0].date || (calcOrders[0] as any).dateStr || "As Scheduled";
  } else if (orderContext?.checkoutDetails?.deliveryDate) {
    displayScheduleDate = orderContext.checkoutDetails.deliveryDate;
  } else if (route.params?.deliveryDate || route.params?.scheduleDate) {
    displayScheduleDate =
      route.params?.deliveryDate ||
      route.params?.scheduleDate ||
      "As Scheduled";
  }

  const displayScheduleTime =
    orderContext?.checkoutDetails?.timeSlot ||
    route.params?.timeSlot ||
    "08:00 AM - 12:00 PM";

  const packageTotal = orderContext?.packageTotal || 0;
  const productTotal = orderContext?.productTotal || 0;
  const discount = orderContext?.discount || 0;
  const deliveryFee = isSubscription ? 0 : (orderContext?.deliveryCharge || 0);
  const hasPackagesInOrder =
    (orderContext?.packages?.length || 0) > 0 || Number(packageTotal) > 0;
  const confirmationPriorDays = isSubscription
    ? 3
    : hasPackagesInOrder
      ? 3
      : 2;

  const scheduleTypeStr = String(
    orderContext?.checkoutDetails?.scheduleType || "",
  )
    .trim()
    .toLowerCase();
  const isOneTimeOrder =
    !isSubscription &&
    (scheduleTypeStr === "one time" ||
      scheduleTypeStr === "onetime" ||
      (!scheduleTypeStr && calcOrders.length <= 1));

  const isEarliestPossibleDate = (() => {
    if (orderContext?.checkoutDetails?.hasPackageUnavailableOnEarliest) {
      return false;
    }
    if (orderContext?.checkoutDetails?.earliestDeliveryDate === null) {
      return false;
    }

    const scheduledDateRaw =
      orderContext?.checkoutDetails?.deliveryDate ||
      calcOrders[0]?.date ||
      route.params?.deliveryDate ||
      route.params?.scheduleDate;
    const scheduledDate = parseDateOnly(scheduledDateRaw);
    if (!scheduledDate) return false;

    const earliestFromContext = parseDateOnly(
      orderContext?.checkoutDetails?.earliestDeliveryDate,
    );
    if (earliestFromContext) {
      return scheduledDate.getTime() === earliestFromContext.getTime();
    }

    const buyerType = userProfile?.buyerType || orderContext?.buyerType;
    const sysEarliestDate = getMinDeliveryDate(buyerType, !hasPackagesInOrder);
    sysEarliestDate.setHours(0, 0, 0, 0);
    return scheduledDate.getTime() === sysEarliestDate.getTime();
  })();

  const isOneTimeEpsd = isOneTimeOrder && isEarliestPossibleDate;

  const subPlan = orderContext?.subscriptionPlan;
  const subPackageName =
    orderContext?.packages?.[0]?.name ||
    (orderContext as any)?.packageInfo?.displayName ||
    "Package Subscription";
  const subSinglePrice =
    Number(subPlan?.pricePerWeek) ||
    Number(orderContext?.packages?.[0]?.price) ||
    Number(packageTotal) ||
    0;
  const subOrderCount = Number(subPlan?.weeks) || 1;
  const subGrandTotal = subSinglePrice * subOrderCount;

  const isFreeDeliveryCoupon = Boolean(
    orderContext?.isFreeDeliveryCoupon ||
    orderContext?.appliedCoupon?.isFreeDelivery ||
    orderContext?.checkoutDetails?.couponType
      ?.toLowerCase()
      ?.includes("free") ||
    orderContext?.checkoutDetails?.couponType
      ?.toLowerCase()
      ?.includes("delivery") ||
    orderContext?.couponType?.toLowerCase()?.includes("free") ||
    orderContext?.couponType?.toLowerCase()?.includes("delivery"),
  );

  const couponDiscount =
    orderContext?.couponDiscount !== undefined &&
      Number(orderContext?.couponDiscount) > 0
      ? parseFloat(String(orderContext.couponDiscount)) || 0
      : orderContext?.couponValue !== undefined &&
        Number(orderContext?.couponValue) > 0
        ? parseFloat(String(orderContext.couponValue)) || 0
        : orderContext?.checkoutDetails?.couponValue !== undefined &&
          Number(orderContext?.checkoutDetails?.couponValue) > 0
          ? parseFloat(String(orderContext.checkoutDetails.couponValue)) || 0
          : orderContext?.appliedCoupon?.discount !== undefined &&
            Number(orderContext?.appliedCoupon?.discount) > 0
            ? parseFloat(String(orderContext.appliedCoupon.discount)) || 0
            : route.params?.couponValue !== undefined &&
              Number(route.params?.couponValue) > 0
              ? parseFloat(String(route.params.couponValue)) || 0
              : 0;

  const total = isSubscription
    ? subGrandTotal
    : passedTotal !== undefined
      ? passedTotal
      : orderContext?.grandTotal !== undefined
        ? orderContext.grandTotal
        : Math.max(
          0,
          packageTotal +
          productTotal -
          discount -
          couponDiscount +
          (isFreeDeliveryCoupon ? 0 : deliveryFee),
        );


  const localCreditPaid =
    parseFloat(
      String(
        (orderContext as any)?.creditPaid ??
        (orderContext as any)?.checkoutDetails?.creditPaid ??
        (route.params as any)?.creditPaid ??
        0,
      ),
    ) || 0;

  const creditPaid: number = isSubscription
    ? localCreditPaid
    : apiPayment && apiPayment.creditPaid > 0
      ? apiPayment.creditPaid
      : localCreditPaid;

  const amountToPay = Math.max(0, Number(total) - creditPaid);

  const methodStr = String(
    apiPayment?.paymentMethod ||
    (orderContext as any)?.paymentMethod ||
    (route.params as any)?.paymentMethod ||
    ""
  ).toLowerCase();
  const isCard = methodStr === "card" || methodStr === "payhere";
  const isCash = methodStr === "cash";

  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const handleBackHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: "Home" }],
    });
  };

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        handleBackHome();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => subscription.remove();
    }, [navigation]),
  );

  const withTimeout = <T,>(
    promise: Promise<T>,
    ms: number,
    label: string,
  ): Promise<T> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`${label} timed out. Please try again.`));
      }, ms);
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        },
      );
    });

  const convertLogoToBase64 = async (): Promise<string> => {
    try {
      const asset = Asset.fromModule(
        require("@/assets/images/public/polygon-logo.png"),
      );
      await withTimeout(asset.downloadAsync(), 5000, "Logo load");
      const sourceUri = asset.localUri || asset.uri;
      if (sourceUri) {
        try {
          const resized = await withTimeout(
            ImageManipulator.manipulateAsync(
              sourceUri,
              [{ resize: { width: 420 } }],
              {
                compress: 0.85,
                format: ImageManipulator.SaveFormat.PNG,
                base64: true,
              },
            ),
            5000,
            "Logo resize",
          );
          if (resized.base64) {
            return `data:image/png;base64,${resized.base64}`;
          }
        } catch (resizeErr) {
          console.warn("Logo resize failed, falling back to raw asset:", resizeErr);
        }

        if (asset.localUri) {
          const base64 = await withTimeout(
            FileSystem.readAsStringAsync(asset.localUri, {
              encoding: FileSystem.EncodingType.Base64,
            }),
            5000,
            "Logo read",
          );
          return `data:image/png;base64,${base64}`;
        }
      }
    } catch (e) {
      console.warn("convertLogoToBase64 error:", e);
    }
    return "";
  };

  const parsePrice = (val: any): number => {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9.-]+/g, "");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  };

  const formatDateStr = (dateVal: any, fallbackStr?: string): string => {
    if (!dateVal && fallbackStr) return fallbackStr;
    if (!dateVal) return fallbackStr || "N/A";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal || fallbackStr || "N/A");
    return d
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");
  };

  const formatPhoneNumber = (rawPhone: any): string => {
    if (!rawPhone || rawPhone === "N/A") return "";
    let cleaned = String(rawPhone).trim();

    cleaned = cleaned.replace(/^\++/, "");

    if (cleaned.startsWith("94")) {
      return `+94 ${cleaned.slice(2).trim()}`;
    }

    if (cleaned.startsWith("0")) {
      return `+94 ${cleaned.slice(1).trim()}`;
    }
    return `+94 ${cleaned}`;
  };

  const resolveInvoiceData = async (): Promise<{
    invoiceData: InvoiceData;
    logoBase64: string;
  }> => {
    const logoBase64 = await convertLogoToBase64();
    const orderId = route.params?.orderId;
    const processOrderId = (route.params as any)?.processOrderId;
    const targetInvoiceNo = route.params?.invoiceNumber || invoiceNo;
    let apiInvoice: any = null;

    const targetQueryId = processOrderId || orderId;

    if (targetQueryId) {
      try {
        const res = await withTimeout(
          orderService.getInvoice(targetQueryId, {
            processOrderId: processOrderId ? String(processOrderId) : undefined,
            invNo: targetInvoiceNo && targetInvoiceNo !== "INV-PENDING" ? targetInvoiceNo : undefined,
          }),
          8000,
          "Fetch invoice",
        );
        if (res.data?.status && res.data?.invoice) {
          apiInvoice = res.data.invoice.invoice || res.data.invoice;
        }
      } catch (e) {
        console.warn(
          "Could not fetch full invoice from API, falling back to local data:",
          e,
        );
      }
    }

    let customerObj: any = userProfile;
    if (!customerObj) {
      try {
        const custRes = await customerService.getAccountDetails();
        if (custRes.data?.data) {
          customerObj = custRes.data.data;
        }
      } catch (e) {
        // ignore
      }
    }

    const checkout: any = orderContext?.checkoutDetails || {};
    const orderCtx: any = orderContext || {};
    const userProf: any = userProfile || {};
    const isApartment =
      (checkout.buildingType || userProf.buildingType || "").toLowerCase() ===
      "apartment";

    const resolvedInvoiceNumber =
      apiInvoice?.invoiceNumber ||
      route.params?.invoiceNumber ||
      invoiceNo ||
      `INV-${Date.now()}`;

    const isSubInvoice = Boolean(
      apiInvoice?.isSubscription ||
      isSubscription ||
      ["subscription", "subcription"].includes(
        String(apiInvoice?.ordType || "").trim().toLowerCase(),
      ),
    );

    const invoiceData: InvoiceData = {
      invoiceNumber: resolvedInvoiceNumber,
      invoiceDate: apiInvoice?.invoiceDate || new Date().toISOString(),
      scheduledDate: apiInvoice?.scheduledDate || displayScheduleDate,
      deliveryMethod:
        apiInvoice?.deliveryMethod ||
        orderCtx.deliveryMethod ||
        "Home Delivery",
      paymentMethod:
        apiInvoice?.paymentMethod || orderCtx.paymentMethod || "Cash",
      isPaid:
        apiInvoice?.isPaid !== undefined
          ? apiInvoice.isPaid
          : orderCtx.paymentMethod?.toLowerCase() === "card"
            ? 1
            : 0,
      creditPaid:
        apiInvoice?.creditPaid !== undefined
          ? apiInvoice.creditPaid
          : orderCtx.creditPaid || 0,
      moneyPaid:
        apiInvoice?.moneyPaid !== undefined
          ? apiInvoice.moneyPaid
          : orderCtx.moneyPaid || 0,
      amountDue: apiInvoice?.amountDue,
      isFreeDeliveryCoupon: apiInvoice?.isFreeDeliveryCoupon,
      hasSameDaySubscriptionFreeDelivery: Boolean(
        apiInvoice?.hasSameDaySubscriptionFreeDelivery,
      ),
      isSubscription: isSubInvoice,
      ordType: apiInvoice?.ordType,
      familyPackItems:
        apiInvoice?.familyPackItems ||
        (orderCtx.packageInfo
          ? [
            {
              id: 1,
              name: orderCtx.packageInfo.displayName || "Family Pack",
              unitPrice: orderCtx.packageInfo.productPrice || packageTotal,
              quantity: 1,
              amount: orderCtx.packageInfo.productPrice || packageTotal,
              packageDetails: orderCtx.packageInfo.packageDetails || [],
            },
          ]
          : []),
      additionalItems:
        (apiInvoice?.additionalItems && apiInvoice.additionalItems.length > 0)
          ? apiInvoice.additionalItems
          : (orderCtx.additionalItems || []).map((item: any, idx: number) => {
            const qtyNum = typeof item.quantity === "number" ? item.quantity : (parseFloat(item.qty || item.quantity) || 1);
            const uPrice = typeof item.unitPrice === "number" ? item.unitPrice : (parseFloat(item.normalPrice || item.unitPrice) || 0);
            const u = item.unit || "kg";
            const factor = (u.toLowerCase() === "g" || u.toLowerCase() === "ml") ? 1 / 1000 : 1;
            const calcAmount = Math.round(uPrice * qtyNum * factor * 100) / 100;
            return {
              id: item.id || idx + 1,
              name: item.displayName || item.name || "Item",
              unitPrice: uPrice,
              quantity: qtyNum,
              unit: u,
              amount: item.amount || item.price || item.finalPrice || calcAmount,
            };
          }),
      familyPackTotal:
        apiInvoice?.familyPackTotal !== undefined
          ? apiInvoice.familyPackTotal
          : packageTotal,
      additionalItemsTotal:
        (apiInvoice?.additionalItems && apiInvoice.additionalItems.length > 0)
          ? apiInvoice.additionalItemsTotal
          : productTotal,
      deliveryFee:
        isSubInvoice || apiInvoice?.hasSameDaySubscriptionFreeDelivery
          ? 0
          : apiInvoice?.deliveryFee !== undefined
            ? apiInvoice.deliveryFee
            : deliveryFee,
      discount:
        apiInvoice?.discount !== undefined ? apiInvoice.discount : discount,
      couponDiscount:
        apiInvoice?.couponDiscount !== undefined
          ? apiInvoice.couponDiscount
          : couponDiscount,
      grandTotal:
        apiInvoice?.fullTotal !== undefined && apiInvoice?.fullTotal !== null
          ? apiInvoice.fullTotal
          : apiInvoice?.grandTotal !== undefined &&
            apiInvoice?.grandTotal !== null
            ? apiInvoice.grandTotal
            : orderCtx?.fullTotal !== undefined && orderCtx?.fullTotal !== null
              ? orderCtx.fullTotal
              : total,
      fullTotal:
        apiInvoice?.fullTotal !== undefined && apiInvoice?.fullTotal !== null
          ? apiInvoice.fullTotal
          : apiInvoice?.grandTotal !== undefined &&
            apiInvoice?.grandTotal !== null
            ? apiInvoice.grandTotal
            : orderCtx?.fullTotal !== undefined && orderCtx?.fullTotal !== null
              ? orderCtx.fullTotal
              : total,
      billingInfo: apiInvoice?.billingInfo
        ? {
          ...apiInvoice.billingInfo,
          phone: formatPhoneNumber(apiInvoice.billingInfo.phone),
        }
        : {
          title: customerObj?.title || userProf.title || "",
          fullName:
            customerObj?.fullName ||
            `${userProf.firstName || ""} ${userProf.lastName || ""}`.trim() ||
            checkout.fullName ||
            "Valued Customer",
          email: customerObj?.email || userProf.email || "N/A",
          phone: formatPhoneNumber(
            customerObj?.phoneNumber ||
            userProf.phoneNumber ||
            checkout.phone1 ||
            "N/A",
          ),
          buildingType: isApartment ? "Apartment" : "House",
          houseNo: checkout.houseNo || "",
          street: checkout.street || checkout.streetName || "",
          city: checkout.cityName || checkout.city || "",
          buildingNo: checkout.buildingNo || "",
          apartmentName: checkout.buildingName || "",
          flatNo: checkout.flatNumber || checkout.flatNo || "",
          floorNo: checkout.floorNumber || checkout.floorNo || "",
        },
      pickupInfo: (() => {
        const apiPickup = apiInvoice?.pickupInfo;
        const localPickup = orderCtx.pickupCenter
          ? {
            centerId: String(
              orderCtx.pickupCenter.id ||
              orderCtx.pickupCenter.centerId ||
              "",
            ),
            centerName:
              orderCtx.pickupCenter.centerName ||
              orderCtx.pickupCenter.name ||
              null,
            contact01:
              orderCtx.pickupCenter.contact01 ||
              orderCtx.pickupCenter.phone1 ||
              null,
            address: {
              street: orderCtx.pickupCenter.street || "",
              city: orderCtx.pickupCenter.city || "",
              district: orderCtx.pickupCenter.district || "",
              province: orderCtx.pickupCenter.province || "",
              country: "Sri Lanka",
              zipCode:
                orderCtx.pickupCenter.zipcode ||
                orderCtx.pickupCenter.zipCode ||
                "",
            },
          }
          : undefined;

        const apiHasName =
          apiPickup?.centerName && apiPickup.centerName !== "Unknown";
        if (apiHasName) return apiPickup;
        return localPickup || apiPickup || undefined;
      })(),
    };
    console.log("API pickupInfo:", JSON.stringify(apiInvoice?.pickupInfo));

    return { invoiceData, logoBase64 };
  };

  const renderPdfFile = async (
    htmlContent: string,
    includeBase64: boolean = false,
    fallbackHtmlContent?: string,
  ) => {
    try {
      return await withTimeout(
        Print.printToFileAsync({
          html: htmlContent,
          width: 595,
          height: 842,
          base64: includeBase64,
        }),
        15000,
        "PDF generation",
      );
    } catch (firstError) {
      console.warn(
        "printToFileAsync with A4 dimensions failed, retrying default:",
        firstError,
      );
      try {
        return await withTimeout(
          Print.printToFileAsync({
            html: htmlContent,
            base64: includeBase64,
          }),
          15000,
          "PDF generation",
        );
      } catch (secondError) {
        if (!fallbackHtmlContent) throw secondError;
        console.warn(
          "printToFileAsync default failed, retrying without embedded logo:",
          secondError,
        );
        return await withTimeout(
          Print.printToFileAsync({
            html: fallbackHtmlContent,
            base64: includeBase64,
          }),
          15000,
          "PDF generation",
        );
      }
    }
  };

  const handleDownloadInvoice = async () => {
    if (isDownloading || isSharing) return;

    try {
      setIsDownloading(true);
      const { invoiceData, logoBase64 } = await resolveInvoiceData();
      const htmlContent = buildInvoiceHtml(invoiceData, logoBase64);
      const fallbackHtmlContent = logoBase64
        ? buildInvoiceHtml(invoiceData, "")
        : undefined;

      const cleanInvoiceNumber = invoiceData.invoiceNumber.replace(
        /[^a-zA-Z0-9_-]/g,
        "_",
      );
      const targetFileName = `Invoice_${cleanInvoiceNumber}.pdf`;

      if (Platform.OS === "android") {
        const printed = await renderPdfFile(
          htmlContent,
          true,
          fallbackHtmlContent,
        );
        let pdfBase64 = printed.base64;
        if (!pdfBase64 && printed.uri) {
          pdfBase64 = await FileSystem.readAsStringAsync(printed.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }
        if (!pdfBase64) {
          throw new Error("Failed to generate invoice PDF.");
        }

        try {
          const permissions =
            await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

          if (!permissions.granted) {
            Alert.alert(
              "Permission denied",
              "Please allow access to save the PDF.",
            );
            return;
          }

          const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
            permissions.directoryUri,
            targetFileName,
            "application/pdf",
          );

          await FileSystem.writeAsStringAsync(fileUri, pdfBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          Alert.alert("Success", "Invoice downloaded successfully.");
          return;
        } catch (safErr) {
          console.warn("SAF save failed, falling back to share sheet:", safErr);
          const isAvailable = await Sharing.isAvailableAsync();
          if (!isAvailable) throw safErr;
          const fallbackUri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${targetFileName}`;
          await FileSystem.deleteAsync(fallbackUri, { idempotent: true });
          await FileSystem.writeAsStringAsync(fallbackUri, pdfBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          await Sharing.shareAsync(fallbackUri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
            dialogTitle: targetFileName,
          });
          return;
        }
      }

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert(
          "Unavailable",
          "Saving files is not available on this device.",
        );
        return;
      }

      const namedUri = await createNamedPdf(
        htmlContent,
        targetFileName,
        fallbackHtmlContent,
      );

      await Sharing.shareAsync(namedUri, {
        mimeType: "application/pdf",
        UTI: "com.adobe.pdf",
        dialogTitle: targetFileName,
      });
    } catch (error: any) {
      console.error("Invoice generation error:", error);
      Alert.alert(
        "Error",
        error?.message || "Failed to generate invoice. Please try again.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const createNamedPdf = async (
    htmlContent: string,
    fileName: string,
    fallbackHtmlContent?: string,
  ): Promise<string> => {
    const namedUri = `${FileSystem.cacheDirectory}${fileName}`;

    if (Platform.OS === "android") {
      const printed = await renderPdfFile(
        htmlContent,
        true,
        fallbackHtmlContent,
      );
      if (printed.base64) {
        const targetUri = FileSystem.cacheDirectory
          ? namedUri
          : `${FileSystem.documentDirectory}${fileName}`;
        await FileSystem.deleteAsync(targetUri, { idempotent: true });
        await FileSystem.writeAsStringAsync(targetUri, printed.base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return targetUri;
      }
      if (printed.uri) return printed.uri;
      throw new Error("Failed to generate invoice PDF.");
    }

    const printed = await renderPdfFile(
      htmlContent,
      false,
      fallbackHtmlContent,
    );

    try {
      await FileSystem.deleteAsync(namedUri, { idempotent: true });
      await FileSystem.copyAsync({ from: printed.uri, to: namedUri });
      return namedUri;
    } catch (copyError) {
      console.warn(
        "Copy rename failed, falling back to documentDirectory:",
        copyError,
      );
    }

    const fallbackPrinted = await renderPdfFile(
      htmlContent,
      true,
      fallbackHtmlContent,
    );
    const pdfBase64 =
      fallbackPrinted.base64 ||
      (fallbackPrinted.uri
        ? await FileSystem.readAsStringAsync(fallbackPrinted.uri, {
          encoding: FileSystem.EncodingType.Base64,
        })
        : "");
    if (!pdfBase64) return printed.uri;

    const fallbackUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.deleteAsync(fallbackUri, { idempotent: true });
    await FileSystem.writeAsStringAsync(fallbackUri, pdfBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return fallbackUri;
  };

  const handleShareInvoice = async () => {
    if (isDownloading || isSharing) return;

    try {
      setIsSharing(true);

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert(
          "Sharing Unavailable",
          "Sharing is not available on this device.",
        );
        return;
      }

      const { invoiceData, logoBase64 } = await resolveInvoiceData();
      const htmlContent = buildInvoiceHtml(invoiceData, logoBase64);
      const fallbackHtmlContent = logoBase64
        ? buildInvoiceHtml(invoiceData, "")
        : undefined;
      const cleanInvoiceNumber = invoiceData.invoiceNumber.replace(
        /[^a-zA-Z0-9_-]/g,
        "_",
      );
      const targetFileName = `Invoice_${cleanInvoiceNumber}.pdf`;

      const namedUri = await createNamedPdf(
        htmlContent,
        targetFileName,
        fallbackHtmlContent,
      );

      await Sharing.shareAsync(namedUri, {
        mimeType: "application/pdf",
        UTI: "com.adobe.pdf",
        dialogTitle: targetFileName,
      });
    } catch (error: any) {
      console.error("Invoice sharing error:", error);
      Alert.alert(
        "Error",
        error?.message || "Failed to share invoice. Please try again.",
      );
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#FFFFFF",
      }}
    >

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: 18,
          paddingTop: 20,
          paddingBottom: 28,
        }}
      >

        <Text
          style={{
            textAlign: "center",
            fontSize: 20,
            fontWeight: "800",
            color: "#111111",
          }}
        >
          {isSubscription ? "Subscription Activated!" : "Order Placed!"}
        </Text>


        <View
          style={{
            alignSelf: "center",
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#F1F1F5",
            borderRadius: 20,
            paddingHorizontal: 10,
            paddingVertical: 4,
            marginTop: 12,
            marginBottom: 10,
          }}
        >
          <Ionicons name="star" size={11} color="#111111" />
          <Text
            style={{
              fontSize: 12,
              color: "#222222",
              fontWeight: "600",
              marginLeft: 4,
            }}
          >
            Placed
          </Text>
        </View>


        <Text
          style={{
            textAlign: "center",
            fontSize: 13,
            lineHeight: 19,
            color: "#62667A",
            marginHorizontal: 16,
            marginBottom: 16,
          }}
        >
          {isOneTimeEpsd
            ? "Thank you! Your order has been placed successfully. We'll deliver it as scheduled."
            : `Thank you! Your order has been placed successfully. We’ll send you a confirmation ${confirmationPriorDays} days prior to the scheduled date.`}
        </Text>


        <View
          style={{
            borderWidth: 1,
            borderColor: "#DDE3E9",
            borderRadius: 12,
            backgroundColor: "#FFFFFF",
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginBottom: 14,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: "#747990",
              fontWeight: "500",
            }}
          >
            {isSubscription ? "First Order ID" : "Order ID"}
          </Text>

          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: "#111111",
              marginTop: 2,
            }}
          >
            [{invoiceNo}]
          </Text>

          <Text
            style={{
              fontSize: 12,
              color: "#747990",
              marginTop: 4,
            }}
          >
            At {formattedTime} on {formattedDate}
          </Text>
        </View>


        <View
          style={{
            height: 59,
            borderRadius: 12,
            backgroundColor: "#F3F3F7",
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 12,
            marginBottom: 10,
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: "#000000",
              justifyContent: "center",
              alignItems: "center",
              marginRight: 10,
            }}
          >
            <Ionicons name="calendar" size={18} color="#FFFFFF" />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 12,
                color: "#747990",
              }}
            >
              {isSubscription ? "First Order's Schedule Date" : "Schedule Date"}
            </Text>

            <Text
              style={{
                fontSize: 14,
                color: "#111111",
                fontWeight: "600",
                marginTop: 1,
              }}
            >
              {displayScheduleDate}
            </Text>
          </View>
        </View>


        <View
          style={{
            height: 59,
            borderRadius: 12,
            backgroundColor: "#F3F3F7",
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 12,
            marginBottom: 16,
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: "#000000",
              justifyContent: "center",
              alignItems: "center",
              marginRight: 10,
            }}
          >
            <Ionicons name="time" size={18} color="#FFFFFF" />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 12,
                color: "#747990",
              }}
            >
              Schedule Time Slot
            </Text>

            <Text
              style={{
                fontSize: 14,
                color: "#111111",
                fontWeight: "600",
                marginTop: 1,
              }}
            >
              {displayScheduleTime}
            </Text>
          </View>
        </View>


        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: "#111111",
            marginBottom: 6,
            marginLeft: 2,
          }}
        >
          Order Summary
        </Text>

        <View
          style={{
            borderWidth: 1,
            borderColor: "#DDE3E9",
            borderRadius: 12,
            backgroundColor: "#FFFFFF",
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginBottom: 14,
          }}
        >

          {isSubscription ? (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                For Packages
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#222222" }}
              >
                Rs. {formatAmount(subSinglePrice)} X {subOrderCount}
              </Text>
            </View>
          ) : (
            packageTotal > 0 && (
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 13, color: "#60647A" }}>
                  For Packages
                </Text>
                <Text
                  style={{ fontSize: 13, fontWeight: "600", color: "#222222" }}
                >
                  Rs. {formatAmount(packageTotal)}
                </Text>
              </View>
            )
          )}


          {productTotal > 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Ala Carte Items
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#222222" }}
              >
                Rs. {formatAmount(productTotal)}
              </Text>
            </View>
          )}


          {discount > 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Received Discount
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#16A34A" }}
              >
                - Rs. {formatAmount(discount)}
              </Text>
            </View>
          )}


          {couponDiscount > 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Coupon Discount
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#16A34A" }}
              >
                - Rs. {formatAmount(couponDiscount)}
              </Text>
            </View>
          )}


          {isSubscription && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Delivery Fee
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#222222" }}
              >
                + Rs. 0.00
              </Text>
            </View>
          )}


          {!isSubscription && deliveryFee > 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Delivery Fee
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#222222" }}
              >
                + Rs. {formatAmount(deliveryFee)}
              </Text>
            </View>
          )}


          {!isSubscription && isFreeDeliveryCoupon && deliveryFee === 0 && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 4,
              }}
            >
              <Text style={{ fontSize: 13, color: "#60647A" }}>
                Delivery Fee
              </Text>
              <Text
                style={{ fontSize: 13, fontWeight: "600", color: "#16A34A" }}
              >
                FREE (Coupon)
              </Text>
            </View>
          )}


          <View
            style={{
              height: 1,
              backgroundColor: "#E4E6EA",
              marginVertical: 6,
            }}
          />


          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 4,
            }}
          >
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: "700",
                color: "#111111",
              }}
            >
              Total
            </Text>

            <Text
              style={{
                fontSize: 15.5,
                fontWeight: "800",
                color: "#111111",
              }}
            >
              Rs. {formatAmount(total)}
            </Text>
          </View>


          {creditPaid > 0 && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 13, color: "#60647A" }}>
                  Paid using Polygon Wallet
                </Text>
                <Text
                  style={{ fontSize: 13, fontWeight: "600", color: "#16A34A" }}
                >
                  - Rs. {formatAmount(creditPaid)}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingVertical: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: "700",
                    color: "#111111",
                  }}
                >
                  Amount to Pay
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "800",
                    color: "#111111",
                  }}
                >
                  Rs. {formatAmount(amountToPay)}
                </Text>
              </View>
            </>
          )}
        </View>

        <View
          style={{
            height: 38,
            borderRadius: 20,
            backgroundColor: "#F3F3F5",
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 10,
            marginBottom: 14,
          }}
        >
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: "#000000",
              justifyContent: "center",
              alignItems: "center",
              marginRight: 8,
            }}
          >
            <Ionicons name="notifications" size={12} color="#FFFFFF" />
          </View>

          <Text
            style={{
              fontSize: 12,
              color: "#555A68",
              flex: 1,
            }}
          >
            We'll notify you once your order is on the way.
          </Text>
        </View>


        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleBackHome}
          style={{
            height: 48,
            borderRadius: 25,
            backgroundColor: "#000000",
            justifyContent: "center",
            alignItems: "center",
            marginBottom: 14,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.18,
            shadowRadius: 5,
            elevation: 5,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 15,
              fontWeight: "800",
            }}
          >
            Direct Back to Home
          </Text>
        </TouchableOpacity>


        <View
          style={{
            flexDirection: "row",
            gap: 10,
          }}
        >
          {/* Download */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleDownloadInvoice}
            disabled={isDownloading || isSharing}
            style={{
              flex: 1,
              height: 48,
              borderWidth: 1,
              borderColor: "#111111",
              borderRadius: 25,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              opacity: isDownloading || isSharing ? 0.6 : 1,
            }}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#111111" />
            ) : (
              <>
                <Ionicons name="download-outline" size={17} color="#111111" />
                <Text
                  style={{
                    fontSize: 13,
                    color: "#111111",
                    marginLeft: 6,
                    fontWeight: "600",
                  }}
                >
                  Download Invoice
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Share */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleShareInvoice}
            disabled={isDownloading || isSharing}
            style={{
              flex: 1,
              height: 48,
              borderWidth: 1,
              borderColor: "#111111",
              borderRadius: 25,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              opacity: isDownloading || isSharing ? 0.6 : 1,
            }}
          >
            {isSharing ? (
              <ActivityIndicator size="small" color="#111111" />
            ) : (
              <>
                <Ionicons name="share-outline" size={17} color="#111111" />
                <Text
                  style={{
                    fontSize: 13,
                    color: "#111111",
                    marginLeft: 6,
                    fontWeight: "600",
                  }}
                >
                  Share Invoice
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default OrderConfirmed;