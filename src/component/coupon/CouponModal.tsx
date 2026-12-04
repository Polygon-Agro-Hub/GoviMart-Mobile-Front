import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
  Image,
} from "react-native";
import { Ionicons, FontAwesome6 } from "@expo/vector-icons";
import orderService from "@/services/order/order.service";
import { CouponItem, getCouponTheme } from "@/constants/coupon.constants";
import AppliedCouponCard from "./AppliedCouponCard";

interface CouponModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyCoupon: (couponResult: {
    couponId: number;
    code: string;
    type: string;
    category?: string;
    applicatedTo?: string | null;
    discount: number;
    isFreeDelivery: boolean;
  }) => void;
  deliveryMethod?: "home" | "pickup" | string;
  cartTotal?: number;
  packageTotal?: number;
  hasPackages?: boolean;
  cartId?: number;
}

// Helper: is this coupon type a "free delivery" type (handles backend typo too)
const isFreeDeliveryType = (type?: string | null) => {
  if (!type) return false;
  const t = type.toLowerCase();
  return (
    type === "Free Delivery" ||
    type === "Free Delivary" ||
    (t.includes("free") && t.includes("deliv"))
  );
};

const isPromoCategory = (category?: string | null) => {
  const c = String(category || "").trim().toLowerCase();
  return c === "promos" || c === "promo";
};

const isVoucherCategory = (category?: string | null) =>
  String(category || "").trim().toLowerCase() === "vouchers";

const isFixedAmountType = (type?: string | null) =>
  String(type || "").trim().toLowerCase() === "fixed amount";

const isPackageOnlyCoupon = (applicatedTo?: string | null) =>
  String(applicatedTo || "").trim().toLowerCase() === "package only";

const formatMoney = (value: any) =>
  (parseFloat(value) || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Shows whole numbers without decimals (Rs. 500) and others with them (Rs. 500.50)
const formatLimit = (value: any) => {
  const num = parseFloat(value) || 0;
  return num.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  });
};

// Validates a Fixed Amount coupon/voucher. Returns an error message or null.
//
// - checkLimit = 1 and priceLimit set (limit comes from the backend data):
//     the package total (Package Only) or order total must be >= priceLimit
// - otherwise:
//     the coupon value must not exceed the package total / order total
const getFixedAmountError = ({
  type,
  category,
  applicatedTo,
  amount,
  checkLimit,
  priceLimit,
  cartTotal,
  packageTotal,
}: {
  type?: string | null;
  category?: string | null;
  applicatedTo?: string | null;
  amount: number;
  checkLimit?: number | string | null;
  priceLimit?: number | string | null;
  cartTotal: number;
  packageTotal: number;
}): string | null => {
  if (!isFixedAmountType(type)) return null;

  const label = isVoucherCategory(category) ? "voucher" : "coupon";
  const pkgOnly = isPackageOnlyCoupon(applicatedTo);
  const base = pkgOnly ? packageTotal : cartTotal;

  const limit = Number(priceLimit) || 0;

  // Case 1: a minimum limit is defined
  if (Number(checkLimit) === 1 && limit > 0) {
    if (base >= limit) return null;

    return pkgOnly
      ? `This ${label} is valid only for packages in your order. A minimum package total of Rs. ${formatLimit(limit)} is required.`
      : `A minimum order total of Rs. ${formatLimit(limit)} is required to use this ${label}.`;
  }

  // Case 2: no limit, so the coupon value must not exceed the total
  if (amount > base) {
    return pkgOnly
      ? `This ${label} is valid only for packages in your order. Package total must be greater than the ${label} value.`
      : `Order total must be greater than the ${label} value.`;
  }

  return null;
};

const CouponModal: React.FC<CouponModalProps> = ({
  visible,
  onClose,
  onApplyCoupon,
  deliveryMethod = "home",
  cartTotal = 0,
  packageTotal = 0,
  hasPackages = false,
  cartId,
}) => {
  const [inputCode, setInputCode] = useState("");
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [applyingCode, setApplyingCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    couponId: number;
    code: string;
    type: string;
    category?: string;
    applicatedTo?: string | null;
    discount: number;
    isFreeDelivery: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      setSuccessModalData(null);
      setErrorMessage(null);
      setInputCode("");
      setApplyingCode(null);
      fetchCoupons();
    }
  }, [visible]);

  const MAX_USES_MESSAGE =
    "The coupon has already reached its maximum number of uses.";

  const isVoucherExhausted = (item?: CouponItem | null) => {
    if (!item) return false;
    if (!isVoucherCategory(item.category)) return false;
    const allowCount = Number(item.allowCount) || 0;
    const usedCount = Number(item.usedCount) || 0;
    return allowCount > 0 && usedCount >= allowCount;
  };

  const fetchCoupons = async () => {
    try {
      setLoadingCoupons(true);
      const res = await orderService.getAvailableCoupons();
      if (res.data && res.data.data) {
        setCoupons(res.data.data);
      }
    } catch (err) {
      console.log("Error loading available coupons:", err);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const formatPrice = (price: any) => formatMoney(price);

  const isValidCoupon = (item: CouponItem) => {
    const statusOk =
      item.status &&
      (item.status.toLowerCase() === "enabled" ||
        item.status.toLowerCase() === "active");
    if (!statusOk) return false;

    const now = new Date();
    if (item.startDate) {
      const start = new Date(item.startDate);
      start.setHours(0, 0, 0, 0);
      if (now < start) return false;
    }
    if (item.endDate) {
      const end = new Date(item.endDate);
      end.setHours(23, 59, 59, 999);
      if (now > end) return false;
    }

    if (isVoucherCategory(item.category)) {
      const allowCount = Number(item.allowCount) || 0;
      const usedCount = Number(item.usedCount) || 0;
      if (allowCount <= 0 || usedCount >= allowCount) return false;
    }

    return true;
  };

  const isPickup = deliveryMethod?.toLowerCase() === "pickup";
  const hasAnyPackage = Boolean(hasPackages || Number(packageTotal) > 0);

  const displayedCoupons = React.useMemo(() => {
    return coupons
      .filter((item) => {
        // Show promos only in the list (vouchers are hidden)
        if (!isPromoCategory(item.category)) return false;
        if (!isValidCoupon(item)) return false;
        if (isPickup && isFreeDeliveryType(item.type)) {
          return false;
        }
        if (isPackageOnlyCoupon(item.applicatedTo) && !hasAnyPackage) {
          return false;
        }

        // Hide Fixed Amount promos that fail the limit / value check
        if (
          getFixedAmountError({
            type: item.type,
            category: item.category,
            applicatedTo: item.applicatedTo,
            amount: Number(item.fixDiscount) || 0,
            checkLimit: item.checkLimit,
            priceLimit: item.priceLimit,
            cartTotal,
            packageTotal: Number(packageTotal) || 0,
          })
        ) {
          return false;
        }

        return true;
      })
      // Sort A to Z by promo code (case-insensitive, natural number order)
      .sort((a, b) =>
        String(a.code || "").localeCompare(String(b.code || ""), undefined, {
          sensitivity: "base",
          numeric: true,
        }),
      );
  }, [coupons, deliveryMethod, hasAnyPackage, cartTotal, packageTotal]);

  const getCouponDescription = (item: CouponItem) => {
    const isFreeDel = isFreeDeliveryType(item.type);
    const hasLimit = item.checkLimit === 1 && item.priceLimit;
    const isPkgOnly = isPackageOnlyCoupon(item.applicatedTo);
    const minText = isPkgOnly ? "min. package value" : "min. order";

    if (item.type === "Percentage") {
      const pct = item.percentage || 0;
      return hasLimit
        ? `Get ${pct}% off for ${minText} Rs. ${formatPrice(item.priceLimit)}`
        : `Get ${pct}% off for any ${isPkgOnly ? "package value" : "order value"}.`;
    }

    if (item.type === "Fixed Amount") {
      const fix = item.fixDiscount || 0;
      return hasLimit
        ? `Get Rs. ${formatPrice(fix)} off for ${minText} Rs. ${formatPrice(item.priceLimit)}`
        : `Get Rs. ${formatPrice(fix)} off for any ${isPkgOnly ? "package value" : "order value"}.`;
    }

    if (isFreeDel) {
      return hasLimit
        ? `Get free delivery for ${minText} Rs. ${formatPrice(item.priceLimit)}`
        : `Get free delivery for any ${isPkgOnly ? "package value" : "order value"}.`;
    }

    return `Get discount on your order.`;
  };

  const handleApply = async (codeToApply: string) => {
    // Always trim and convert to UPPERCASE
    const trimmed = codeToApply.trim().toUpperCase();
    if (!trimmed) {
      setErrorMessage("Please enter a valid coupon code.");
      return;
    }

    // Look up the typed code in the full coupons list (not just displayed promos)
    const localMatch = coupons.find(
      (c) => String(c.code || "").toUpperCase() === trimmed,
    );

    // Client-side guard: free delivery coupons can't be used for pickup orders
    if (isPickup && localMatch && isFreeDeliveryType(localMatch.type)) {
      setErrorMessage(
        "Free delivery coupons are not applicable for pickup orders.",
      );
      return;
    }

    // Client-side guard: voucher has reached its maximum number of uses
    if (isVoucherExhausted(localMatch)) {
      setErrorMessage(MAX_USES_MESSAGE);
      return;
    }

    // Client-side guard: Package Only coupon/voucher requires at least one package
    if (
      localMatch &&
      isPackageOnlyCoupon(localMatch.applicatedTo) &&
      !hasAnyPackage
    ) {
      setErrorMessage("Valid only for orders containing at least one package.");
      return;
    }

    // Client-side guard: Fixed Amount limit / value check
    if (localMatch) {
      const fixedError = getFixedAmountError({
        type: localMatch.type,
        category: localMatch.category,
        applicatedTo: localMatch.applicatedTo,
        amount: Number(localMatch.fixDiscount) || 0,
        checkLimit: localMatch.checkLimit,
        priceLimit: localMatch.priceLimit,
        cartTotal,
        packageTotal: Number(packageTotal) || 0,
      });
      if (fixedError) {
        setErrorMessage(fixedError);
        return;
      }
    }

    try {
      setErrorMessage(null);
      setApplyingCode(trimmed);
      const res = await orderService.checkCoupon({
        coupon: trimmed,
        deliveryMethod,
        cartTotal,
        packageTotal,
        hasPackages: hasAnyPackage,
        cartId,
      });

      if (res.data && res.data.status) {
        const discountVal = parseFloat(res.data.discount) || 0;
        const couponType = res.data.type || "";
        const isFreeDelivery = isFreeDeliveryType(couponType);

        // Safety net: backend accepted a free-delivery coupon on a pickup order
        if (isPickup && isFreeDelivery) {
          setErrorMessage(
            "Free delivery coupons are not applicable for pickup orders.",
          );
          return;
        }

        const matchByCode = coupons.find(
          (c) =>
            String(c.code || "").toUpperCase() ===
            String(res.data.code || trimmed).toUpperCase(),
        );
        const resolvedCategory = res.data.category || matchByCode?.category;
        const resolvedApplicatedTo =
          res.data.applicatedTo ?? matchByCode?.applicatedTo ?? null;

        // Use the voucher's DEFINED fixed amount, not the (possibly capped) discount
        const definedAmount =
          Number(
            localMatch?.fixDiscount ??
            matchByCode?.fixDiscount ??
            res.data.fixDiscount ??
            0,
          ) || 0;

        const resolvedCheckLimit =
          localMatch?.checkLimit ??
          matchByCode?.checkLimit ??
          res.data.checkLimit;
        const resolvedPriceLimit =
          localMatch?.priceLimit ??
          matchByCode?.priceLimit ??
          res.data.priceLimit;

        // Safety net: Fixed Amount limit / value check on the backend result
        const fixedError = getFixedAmountError({
          type: couponType,
          category: resolvedCategory,
          applicatedTo: resolvedApplicatedTo,
          amount: Math.max(definedAmount, discountVal),
          checkLimit: resolvedCheckLimit,
          priceLimit: resolvedPriceLimit,
          cartTotal,
          packageTotal: Number(packageTotal) || 0,
        });
        if (fixedError) {
          setErrorMessage(fixedError);
          return;
        }

        const resolvedCouponId = Number(
          res.data.couponId ?? res.data.id ?? matchByCode?.id ?? 0,
        );

        setSuccessModalData({
          couponId: resolvedCouponId,
          code: String(res.data.code || trimmed).toUpperCase(),
          type: couponType,
          category: resolvedCategory,
          applicatedTo: resolvedApplicatedTo,
          discount: discountVal,
          isFreeDelivery,
          message: res.data.message || "Coupon is valid.",
        });
      } else {
        setErrorMessage(res.data?.message || "Invalid coupon code.");
      }
    } catch (error: any) {
      console.log("Error applying coupon:", error);
      setErrorMessage(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to apply coupon. Please check the code and try again.",
      );
    } finally {
      setApplyingCode(null);
    }
  };

  const handleConfirmSuccess = () => {
    if (successModalData) {
      onApplyCoupon({
        couponId: successModalData.couponId,
        code: successModalData.code,
        type: successModalData.type,
        category: successModalData.category,
        applicatedTo: successModalData.applicatedTo,
        discount: successModalData.discount,
        isFreeDelivery: successModalData.isFreeDelivery,
      });
      setSuccessModalData(null);
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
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
            backgroundColor: "#FFFFFF",
            borderRadius: 24,
            width: "100%",
            maxWidth: 390,
            maxHeight: "88%",
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: 20,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 10,
            elevation: 10,
          }}
        >
          {/* Top Close Icon */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              marginBottom: 4,
            }}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: "#000000",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* ─── SUCCESS POPUP (WHEN APPLIED) ───────────────────────────── */}
          {successModalData ? (
            <View style={{ alignItems: "center", paddingVertical: 10 }}>
              {/* Green Success Check Icon */}
              <View
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: "#DCFCE7",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Ionicons name="checkmark-circle" size={30} color="#16A34A" />
              </View>

              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: "#111111",
                  marginBottom: 4,
                }}
              >
                {isVoucherCategory(successModalData.category)
                  ? "Voucher Applied!"
                  : "Coupon Applied!"}
              </Text>

              <Text
                style={{
                  fontSize: 12,
                  color: "#6B7280",
                  marginBottom: 16,
                  textAlign: "center",
                }}
              >
                {successModalData.message}
              </Text>

              <AppliedCouponCard
                code={successModalData.code}
                type={successModalData.type}
                category={successModalData.category}
                discount={successModalData.discount}
                isFreeDelivery={successModalData.isFreeDelivery}
                deliveryCharge={0}
                onRemove={() => setSuccessModalData(null)}
                style={{
                  width: "100%",
                  marginHorizontal: 0,
                  marginBottom: 18,
                }}
              />

              {/* Continue Pill Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleConfirmSuccess}
                style={{
                  width: "100%",
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: "#000000",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "#FFFFFF",
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  Continue
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Centered Ticket Badge */}
              <View style={{ alignItems: "center", marginBottom: 6 }}>
                <View
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 50,
                    backgroundColor: "#F3E8FF",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Image
                    source={require("@/assets/images/order/coupon.webp")}
                    resizeMode="contain"
                    style={{
                      width: 42,
                      height: 42,
                    }}
                  />
                </View>

                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    color: "#111111",
                    marginTop: 10,
                  }}
                >
                  Apply Promo Coupon or Voucher
                </Text>

                <Text
                  style={{
                    fontSize: 12,
                    color: "#6B7280",
                    marginTop: 4,
                    textAlign: "center",
                    lineHeight: 16,
                  }}
                >
                  Enter your coupon code to get exciting discounts.
                </Text>
              </View>

              {/* Input Field */}
              <View
                style={{
                  height: 67,
                  borderRadius: 40,
                  borderWidth: 1,
                  borderColor: errorMessage ? "#DC2626" : "#D9DEE5",
                  backgroundColor: "#FFFFFF",
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 11,
                  marginTop: 14,
                }}
              >
                {/* Round Icon Badge */}
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "#000000",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <FontAwesome6 name="ticket" solid size={17} color="#FFFFFF" />
                </View>

                {/* Label + TextInput */}
                <View
                  style={{
                    flex: 1,
                    marginLeft: 10,
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#555555",
                      lineHeight: 19,
                      marginBottom: 4,
                    }}
                  >
                    Coupon Code
                  </Text>

                  <TextInput
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: "#111111",
                      padding: 0,
                      margin: 0,
                    }}
                    placeholder="Type Here"
                    placeholderTextColor="#9CA3AF"
                    value={inputCode}
                    onChangeText={(text) => {
                      // Always store the code in UPPERCASE
                      setInputCode(text.toUpperCase());
                      if (errorMessage) setErrorMessage(null);
                    }}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    autoComplete="off"
                    returnKeyType="done"
                    onSubmitEditing={() => handleApply(inputCode)}
                  />
                </View>

                {Boolean(inputCode) ? (
                  <TouchableOpacity
                    onPress={() => {
                      setInputCode("");
                      setErrorMessage(null);
                    }}
                    style={{ padding: 6, marginRight: 4 }}
                  >
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Inline Error Banner (replaces Alert, which fails on iOS inside a Modal) */}
              {errorMessage ? (
                <View
                  style={{
                    marginTop: 10,
                    backgroundColor: "#FDE8E8",
                    borderRadius: 16,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Ionicons
                    name="information-circle"
                    size={18}
                    color="#991B1B"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 12.5,
                      color: "#991B1B",
                      fontWeight: "500",
                      lineHeight: 17,
                    }}
                  >
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              {/* Apply Coupon Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={applyingCode !== null || !inputCode.trim()}
                onPress={() => handleApply(inputCode)}
                style={{
                  height: 48,
                  borderRadius: 24,
                  backgroundColor:
                    inputCode.trim() && applyingCode === null
                      ? "#000000"
                      : "#9CA3AF",
                  justifyContent: "center",
                  alignItems: "center",
                  marginTop: 12,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                {applyingCode !== null &&
                  applyingCode === inputCode.trim().toUpperCase() ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                  >
                    Apply Coupon
                  </Text>
                )}
              </TouchableOpacity>

              {/* Section Divider */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginVertical: 16,
                }}
              >
                <View
                  style={{ flex: 1, height: 1, backgroundColor: "#E5E7EB" }}
                />
                <Text
                  style={{
                    marginHorizontal: 12,
                    fontSize: 12,
                    color: "#6B7280",
                    fontWeight: "500",
                  }}
                >
                  Available Offers
                </Text>
                <View
                  style={{ flex: 1, height: 1, backgroundColor: "#E5E7EB" }}
                />
              </View>

              {/* Available Offers List */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 260 }}
              >
                {loadingCoupons ? (
                  <View style={{ paddingVertical: 20, alignItems: "center" }}>
                    <ActivityIndicator color="#000000" />
                    <Text
                      style={{
                        marginTop: 8,
                        fontSize: 12,
                        color: "#6B7280",
                      }}
                    >
                      Loading available offers...
                    </Text>
                  </View>
                ) : displayedCoupons.length === 0 ? (
                  <View style={{ paddingVertical: 20, alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 13,
                        color: "#6B7280",
                      }}
                    >
                      No available coupons right now.
                    </Text>
                  </View>
                ) : (
                  displayedCoupons.map((item) => {
                    const theme = getCouponTheme(item.type);
                    const isApplyingThis =
                      applyingCode !== null &&
                      applyingCode === String(item.code || "").toUpperCase();

                    return (
                      <View
                        key={String(item.id)}
                        style={{
                          borderRadius: 18,
                          borderWidth: 1,
                          borderColor: theme.border,
                          backgroundColor: theme.background,
                          padding: 12,
                          marginBottom: 10,
                          flexDirection: "row",
                          alignItems: "center",
                        }}
                      >
                        {/* Left Icon Badge */}
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 19,
                            backgroundColor: theme.primary,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          <FontAwesome6
                            name="ticket"
                            size={16}
                            color="#FFFFFF"
                          />
                        </View>

                        {/* Middle Info */}
                        <View
                          style={{
                            flex: 1,
                            marginLeft: 12,
                            marginRight: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: "800",
                              color: "#111111",
                            }}
                          >
                            {item.code}
                          </Text>
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#4B5563",
                              marginTop: 2,
                              lineHeight: 16,
                            }}
                          >
                            {getCouponDescription(item)}
                          </Text>
                        </View>

                        {/* Right Apply Pill Button */}
                        <TouchableOpacity
                          activeOpacity={0.85}
                          disabled={applyingCode !== null}
                          onPress={() => handleApply(item.code)}
                          style={{
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: "#000000",
                            paddingHorizontal: 16,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          {isApplyingThis ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                          ) : (
                            <Text
                              style={{
                                color: "#FFFFFF",
                                fontSize: 12,
                                fontWeight: "700",
                              }}
                            >
                              Apply
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              {/* Bottom Footnote Badge */}
              <View
                style={{
                  backgroundColor: "#F3F4F6",
                  borderRadius: 12,
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  alignSelf: "center",
                  marginTop: 10,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: "#4B5563",
                    fontWeight: "500",
                  }}
                >
                  Only one coupon can be applied for a order.
                </Text>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default CouponModal;