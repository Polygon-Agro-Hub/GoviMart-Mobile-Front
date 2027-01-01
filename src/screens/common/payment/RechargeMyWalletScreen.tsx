import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { FontAwesome, FontAwesome6, Ionicons } from "@expo/vector-icons";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useDispatch, useSelector } from "react-redux";
import CustomHeader from "@/component/common/CustomHeader";
import WalletInfoPopup from "@/component/common/WalletInfoPopup";
import { AlertModal } from "@/component/common/AlertModal";
import { PaymentCheckoutModal } from "@/component/payment/PaymentCheckoutModal";
import apiClient from "@/services/config-service/axio-config";
import { getAuthHeader } from "@/services/config-service/auth-header";
import { ENDPOINTS } from "@/services/config-service/endpoints";
import customerService from "@/services/customer/customer.service";
import cardStorageService, {
  SavedCard,
} from "@/services/payment/cardStorageService";
import { PaymentGatewayFactory } from "@/services/payment/payment.factory";
import { UnifiedCheckoutSession } from "@/services/payment/payment.types";
import { RootState } from "@/store";
import { updateUserProfile } from "@/store/authSlice";
import { RootStackParamList } from "@/types/types";

interface Props {
  navigation: StackNavigationProp<RootStackParamList, "RechargeMyWalletScreen">;
  route: RouteProp<RootStackParamList, "RechargeMyWalletScreen">;
}

type PaymentMethod = "card" | "pgi";

const PRESETS = [10000, 25000, 50000, 75000];
const MAX_WALLET_BALANCE = 999999.99;
const MIN_CUSTOM_AMOUNT = 2;
const MAX_CUSTOM_AMOUNT = 100000;

const formatMoney = (n: number) =>
  n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const formatWhole = (n: number) => formatMoney(n).replace(/\.00$/, "");
// Adds commas while typing, keeping a trailing "." or decimals as entered
const formatInput = (value: string) => {
  const [whole, decimal] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimal === undefined ? grouped : `${grouped}.${decimal}`;
};

// "5" -> "5.00", "5." -> "5.00", "5.5" -> "5.50"
const padDecimals = (value: string) => {
  const n = Number(value);
  return value !== "" && Number.isFinite(n) ? n.toFixed(2) : value;
};
// "5.00" -> "5", so the user can keep typing whole numbers
const stripZeroDecimals = (value: string) => value.replace(/\.00$/, "");

const CardBrandLogo: React.FC<{ scheme?: string }> = ({ scheme }) => {
  const normalized = (scheme || "visa").toLowerCase();
  if (normalized.includes("master")) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View
          style={[
            { width: 16, height: 16, borderRadius: 8 },
            { backgroundColor: "#EB001B", marginRight: -5 },
          ]}
        />
        <View
          style={[
            { width: 16, height: 16, borderRadius: 8 },
            { backgroundColor: "#F79E1B" },
          ]}
        />
      </View>
    );
  }
  if (normalized.includes("amex")) {
    return <FontAwesome name="cc-amex" size={26} color="#2E77BC" />;
  }
  if (normalized.includes("visa")) {
    return <FontAwesome name="cc-visa" size={24} color="#1A1F71" />;
  }
  return <FontAwesome name="credit-card" size={22} color="#1A1F71" />;
};

const RechargeMyWalletScreen: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const userProfile = useSelector(
    (state: RootState) => state.auth?.userProfile,
  );
  const customInputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);

  // Info popup
  const infoIconRef = useRef<View>(null);
  const [infoAnchor, setInfoAnchor] = useState<{ x: number; y: number } | null>(
    null,
  );

  const initialBalance = Number(
    route.params?.walletBalance ?? userProfile?.creditBalance ?? 0,
  );

  const [walletBalance, setWalletBalance] = useState<number>(initialBalance);
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [activeGateway, setActiveGateway] = useState<string>("payments_lk");
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Selection state
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [useCustom, setUseCustom] = useState<boolean>(false);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [method, setMethod] = useState<PaymentMethod>("pgi");

  // Checkout modal state (PGI)
  const [checkoutModalVisible, setCheckoutModalVisible] = useState(false);
  const [checkoutSession, setCheckoutSession] =
    useState<UnifiedCheckoutSession | null>(null);

  // Alert modal state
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

  // Scroll to the input and pay button when the keyboard opens
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      customInputRef.current?.blur();
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Load active gateway config once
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

  // Load live wallet balance & saved card whenever screen comes into focus
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadWalletData = async () => {
        try {
          setLoading(true);
          const [accountRes, card] = await Promise.all([
            customerService.getAccountDetails().catch(() => null),
            cardStorageService.getSavedCard(userProfile?.id).catch(() => null),
          ]);

          if (!isMounted) return;

          if (accountRes?.data?.data) {
            const liveBalance = Number(accountRes.data.data.creditBalance || 0);
            setWalletBalance(liveBalance);
            dispatch(updateUserProfile({ creditBalance: liveBalance }));
          }

          setSavedCard(card);
          // Requirement: If there is a saved card, the default selection must be saved card
          setMethod(card ? "card" : "pgi");
        } finally {
          if (isMounted) setLoading(false);
        }
      };

      loadWalletData();
      return () => {
        isMounted = false;
      };
    }, [dispatch, userProfile?.id]),
  );

  const isDue = walletBalance < 0;
  const isActive = walletBalance > 0;
  const dueAmount = isDue ? Math.abs(walletBalance) : 0;

  // Default preset: due amount when negative, otherwise first preset (10,000)
  const effectivePreset = selectedPreset ?? (isDue ? dueAmount : PRESETS[0]);
  const parsedCustom = Number(customAmount);
  const amount = useCustom
    ? Number.isFinite(parsedCustom) && parsedCustom > 0
      ? parsedCustom
      : 0
    : effectivePreset;
  const isCustomAmountInvalid =
    useCustom &&
    customAmount !== "" &&
    !(parsedCustom >= MIN_CUSTOM_AMOUNT && parsedCustom <= MAX_CUSTOM_AMOUNT);
  const canPay =
    amount > 0 && !isCustomAmountInvalid && !submitting && !loading;

  // Button label strictly follows selected payment method
  const baseButtonLabel =
    method === "card" ? "Make Payment Now" : "Proceed to PGI to Pay";
  const payLabel =
    amount > 0 && !isCustomAmountInvalid
      ? `${baseButtonLabel} (Rs. ${formatMoney(amount)})`
      : baseButtonLabel;

  const handleToggleCustomAmount = () => {
    setUseCustom((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => customInputRef.current?.focus(), 50);
      } else {
        setCustomAmount("");
      }
      return next;
    });
  };

  const handleSelectCustomArea = () => {
    if (!useCustom) {
      setUseCustom(true);
    }
    setTimeout(() => customInputRef.current?.focus(), 50);
  };

  const handleCustomAmountChange = (text: string) => {
    // Store the number without commas (up to 7 digits)
    const raw = text.replace(/,/g, "");
    if (/^\d{0,7}(\.\d{0,2})?$/.test(raw)) {
      setCustomAmount(raw);
    }
  };

  const refreshWalletBalance = async (knownBalance?: number) => {
    if (typeof knownBalance === "number" && Number.isFinite(knownBalance)) {
      setWalletBalance(knownBalance);
      dispatch(updateUserProfile({ creditBalance: knownBalance }));
      return knownBalance;
    }

    try {
      const res = await customerService.getAccountDetails();
      if (res?.data?.data) {
        const liveBalance = Number(res.data.data.creditBalance || 0);
        setWalletBalance(liveBalance);
        dispatch(updateUserProfile({ creditBalance: liveBalance }));
        return liveBalance;
      }
    } catch {
      // Keep current state if refresh fails
    }
    return undefined;
  };

  // Open the popup just below the info icon
  const handleWalletInfoPress = () => {
    infoIconRef.current?.measureInWindow((x, y, width, height) => {
      setInfoAnchor({ x: x + width / 2, y: y + height });
    });
  };

  const handleExecutePayment = async () => {
    if (!canPay) return;
    Keyboard.dismiss();

    // Guard decimal(8,2) column limit on marketplaceusers.creditBalance
    if (walletBalance + amount > MAX_WALLET_BALANCE) {
      showAlert(
        "Amount Limit Exceeded",
        `Maximum allowed wallet balance is Rs. ${formatMoney(MAX_WALLET_BALANCE)}. Please enter a smaller amount.`,
      );
      return;
    }

    // Always use recharge_wallet (WLT_ prefix) so the backend atomically classifies
    // CLEAR_NEGATIVE / split / RECHARGE_BALANCE against the live DB creditBalance
    // and avoids legacy CB_ webhook handlers clearing balance without wallettransaction rows.
    const paymentType = "recharge_wallet";
    const itemsDescription =
      isDue && amount === dueAmount
        ? "Clear Negative Polygon Wallet"
        : isDue && amount > dueAmount
          ? "Clear Negative Balance & Recharge Polygon Wallet"
          : "Recharge Polygon Wallet";

    try {
      setSubmitting(true);
      const adapter = PaymentGatewayFactory.getAdapter(activeGateway as any);

      // 1-click payment via Saved Card
      if (method === "card" && savedCard && adapter.chargeSavedCard) {
        try {
          const chargeRes = await adapter.chargeSavedCard({
            cardId: savedCard.id,
            amount,
            paymentType,
            itemsDescription,
          });

          if (chargeRes.success) {
            const newBalance = chargeRes.rawData?.wallet?.creditBalance;
            await refreshWalletBalance(
              typeof newBalance === "number" ? newBalance : undefined,
            );
            setCustomAmount("");
            setUseCustom(false);
            setSelectedPreset(null);

            const successMsg =
              isDue && amount <= dueAmount
                ? `Rs. ${formatMoney(amount)} has been applied to your Polygon Wallet.`
                : `Your Polygon Wallet has been recharged with Rs. ${formatMoney(amount)}.`;
            showAlert("Payment Successful", successMsg, "success");
            return;
          }
        } catch (chargeErr: any) {
          const isInvalid =
            chargeErr?.response?.data?.cardInvalid ||
            chargeErr?.message?.includes("invalid") ||
            chargeErr?.message?.includes("expired") ||
            chargeErr?.message?.includes("No such object");

          if (isInvalid) {
            setSavedCard(null);
            setMethod("pgi");
            showAlert(
              "Saved Card Expired",
              "Your saved card is no longer valid or has expired. Please proceed with Payment Gateway (PGI) to complete your payment.",
            );
            return;
          }
          throw chargeErr;
        }
      }

      // Hosted Payment Gateway (PGI) flow
      const session = await adapter.initiatePayment({
        amount,
        paymentType,
        itemsDescription,
        saveCard: !savedCard,
      });

      setCheckoutSession(session);
      setCheckoutModalVisible(true);
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Payment initiation failed. Please try again.";
      showAlert("Payment Error", errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = async () => {
    setCheckoutModalVisible(false);
    setSubmitting(true);
    try {
      let synced = false;
      let updatedBalance: number | undefined;

      if (checkoutSession?.sessionId) {
        const paymentsLkAdapter = PaymentGatewayFactory.getGateway(
          "payments_lk",
        ) as any;
        if (paymentsLkAdapter?.syncCheckout) {
          try {
            const syncRes = await paymentsLkAdapter.syncCheckout(
              checkoutSession.sessionId,
            );
            synced = true;
            if (typeof syncRes?.wallet?.creditBalance === "number") {
              updatedBalance = syncRes.wallet.creditBalance;
            }
          } catch (syncErr) {
            console.log(
              "[RechargeMyWalletScreen] syncCheckout error:",
              syncErr,
            );
          }
        }
      }

      if (!synced) {
        const fallbackRes = await customerService.updateCreditBalance(amount);
        if (typeof fallbackRes?.data?.data?.creditBalance === "number") {
          updatedBalance = fallbackRes.data.data.creditBalance;
        }
      }

      await refreshWalletBalance(updatedBalance);
      setCustomAmount("");
      setUseCustom(false);
      setSelectedPreset(null);

      const successMsg =
        isDue && amount <= dueAmount
          ? `Rs. ${formatMoney(amount)} has been applied to your Polygon Wallet.`
          : `Your Polygon Wallet has been recharged with Rs. ${formatMoney(amount)}.`;
      showAlert("Payment Successful", successMsg, "success");
    } catch (err: any) {
      console.error("[RechargeMyWalletScreen] Balance sync error:", err);
      await refreshWalletBalance();
      showAlert(
        "Payment Successful",
        "Your payment was received and your wallet balance is being updated.",
        "success",
      );
    } finally {
      setSubmitting(false);
      setCheckoutSession(null);
    }
  };

  const handlePaymentCancel = () => {
    setCheckoutModalVisible(false);
    setCheckoutSession(null);
    showAlert(
      "Payment Cancelled",
      "The payment was not completed. You can try again whenever you are ready.",
    );
  };

  const handleAlertClose = () => {
    setAlertVisible(false);
    if (alertType === "success") {
      navigation.goBack();
    }
  };

  const renderPresetButton = (value: number, label: string, full = false) => {
    const selected = effectivePreset === value;
    return (
      <TouchableOpacity
        key={label}
        activeOpacity={0.8}
        onPress={() => setSelectedPreset(value)}
        style={[
          {
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 999,
            borderWidth: 1.5,
            paddingVertical: 12,
            backgroundColor: "#FFFFFF",
          },
          full ? { width: "100%" } : { width: "48%" },
          selected ? { borderColor: "#FF8A00" } : { borderColor: "#E5E7EB" },
        ]}
      >
        <Text
          style={[
            { fontSize: 12.5, fontWeight: "600" },
            selected ? { color: "#FF8A00" } : { color: "#374151" },
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderMethodCard = (
    key: PaymentMethod,
    title: string,
    subtitle: string,
    right: React.ReactNode,
    inlineWithTitle = false,
  ) => {
    const selected = method === key;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setMethod(key)}
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            borderRadius: 16,
            borderWidth: 1.5,
            padding: 14,
            marginBottom: 12,
          },
          selected
            ? { borderColor: "#FF8A00", backgroundColor: "#FFFAF3" }
            : { borderColor: "#E5E7EB", backgroundColor: "#FFFFFF" },
        ]}
      >
        <Ionicons
          name={selected ? "radio-button-on" : "radio-button-off"}
          size={19}
          color={selected ? "#FF8A00" : "#111827"}
        />
        <View style={{ flex: 1, marginLeft: 12 }}>
          {/* First line: title + optional logos */}
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text
              style={{
                flex: 1,
                fontSize: 12.5,
                fontWeight: "700",
                color: "#111827",
              }}
            >
              {title}
            </Text>
            {inlineWithTitle && right}
          </View>
          <Text
            style={{
              fontSize: 11,
              color: "#6B7280",
              marginTop: 2,
              lineHeight: 15,
            }}
          >
            {subtitle}
          </Text>
        </View>
        {!inlineWithTitle && right}
      </TouchableOpacity>
    );
  };

  const walletBgStyle = isDue
    ? { backgroundColor: "#FFE4E4" }
    : isActive
      ? { backgroundColor: "#D1FFF3" }
      : { backgroundColor: "#F3F3F7" };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
      behavior="padding"
    >
      <CustomHeader
        title="Recharge My Wallet"
        navigation={navigation}
        showBackButton={true}
      />

      {loading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color="#FF8A00" />
          <Text style={{ marginTop: 10, fontSize: 13, color: "#6B7280" }}>
            Loading Wallet...
          </Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
          {/* Wallet Balance Card */}
          <View
            style={[
              {
                marginHorizontal: 16,
                marginTop: 8,
                flexDirection: "row",
                alignItems: "center",
                borderRadius: 16,
                padding: 16,
              },
              walletBgStyle,
            ]}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: "#111827",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <FontAwesome6 name="credit-card" size={14} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Text
                  style={{ fontSize: 13, color: "#1F2937", fontWeight: "500" }}
                >
                  My Polygon Wallet
                </Text>
                <View ref={infoIconRef} collapsable={false}>
                  <TouchableOpacity
                    onPress={handleWalletInfoPress}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="information-circle"
                      size={15}
                      color="#111827"
                    />
                  </TouchableOpacity>
                </View>
                {isActive && (
                  <View
                    style={{
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: "#16896C",
                      paddingHorizontal: 8,
                      paddingVertical: 1,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        color: "#161C26",
                        fontWeight: "600",
                      }}
                    >
                      ● Active
                    </Text>
                  </View>
                )}
              </View>

              <Text
                style={[
                  { fontSize: 22, fontWeight: "800", marginTop: 2 },
                  isDue ? { color: "#EF2B2B" } : { color: "#111827" },
                ]}
              >
                {isDue ? "- " : ""}Rs. {formatMoney(Math.abs(walletBalance))}
              </Text>

              {isActive && (
                <Text style={{ fontSize: 12, color: "#374151", marginTop: 2 }}>
                  Available for instant checkout & subscriptions
                </Text>
              )}

              {isDue && (
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 15,
                    color: "#1F2937",
                    marginTop: 4,
                  }}
                >
                  You won't be able to place a new order until the negative
                  balance is cleared. This balance occurred due to a previous
                  return order. Once the outstanding amount is paid, you'll be
                  able to place orders again. Thank you for your understanding!
                </Text>
              )}
            </View>
          </View>

          <View
            style={{
              height: 1,
              backgroundColor: "#EEEEEE",
              marginVertical: 18,
            }}
          />

          {/* Recharge Amount Section */}
          <View style={{ paddingHorizontal: 16 }}>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: "#111827",
                marginBottom: 12,
              }}
            >
              Recharge My Wallet
            </Text>

            {!useCustom && (
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  rowGap: 10,
                }}
              >
                {isDue &&
                  renderPresetButton(
                    dueAmount,
                    `Due Amount (+ Rs. ${formatWhole(dueAmount)})`,
                    true,
                  )}
                {PRESETS.map((value) =>
                  renderPresetButton(value, `+ Rs. ${formatWhole(value)}`),
                )}
              </View>
            )}

            {/* Custom Amount Toggle */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleToggleCustomAmount}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 14,
                marginBottom: 10,
              }}
            >
              <Ionicons
                name={useCustom ? "checkbox" : "square-outline"}
                size={19}
                color="#111827"
              />
              <Text
                style={{
                  marginLeft: 8,
                  fontSize: 12.5,
                  color: "#111827",
                  fontWeight: "500",
                }}
              >
                Or enter custom amount (Rs.)
              </Text>
            </TouchableOpacity>

            {/* Custom Amount Input Area */}
            {useCustom && (
              <>
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={handleSelectCustomArea}
                  style={{
                    borderRadius: 24,
                    borderWidth: 1.5,
                    borderColor: isCustomAmountInvalid ? "#EF2B2B" : "#FFD9A8",
                    backgroundColor: "#FFFFFF",
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    marginTop: 2,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      color: "#4B5563",
                      marginBottom: 2,
                    }}
                  >
                    Enter recharge amount (Rs.)
                  </Text>
                  <TextInput
                    ref={customInputRef}
                    value={formatInput(customAmount)}
                    onFocus={() => {
                      handleSelectCustomArea();
                      setCustomAmount(stripZeroDecimals);
                    }}
                    onBlur={() => setCustomAmount(padDecimals)}
                    onChangeText={handleCustomAmountChange}
                    placeholder="0.00"
                    placeholderTextColor="#111827"
                    keyboardType="decimal-pad"
                    style={{
                      fontSize: 15,
                      fontWeight: "700",
                      color: "#111827",
                      paddingVertical: 2,
                    }}
                  />
                </TouchableOpacity>

                {isCustomAmountInvalid && (
                  <Text
                    style={{
                      fontSize: 11.5,
                      color: "#EF2B2B",
                      marginTop: 6,
                      marginLeft: 12,
                    }}
                  >
                    Enter an amount between Rs.{" "}
                    {formatMoney(MIN_CUSTOM_AMOUNT)} and Rs.{" "}
                    {formatMoney(MAX_CUSTOM_AMOUNT)}.
                  </Text>
                )}
              </>
            )}

            <View
              style={{
                height: 1,
                backgroundColor: "#EEEEEE",
                marginVertical: 16,
              }}
            />

            {/* Payment Method Options */}
            {savedCard &&
              renderMethodCard(
                "card",
                `Saved Card — ending in ${savedCard.last4}`,
                "Default payment method",
                <CardBrandLogo scheme={savedCard.scheme} />,
              )}

            {renderMethodCard(
              "pgi",
              "Pay via Payment Gateway (PGI)",
              "Pay securely via IPG Gateway with Visa, Mastercard, or Amex",
              <Image
                source={require("@/assets/images/payment/cards.webp")}
                style={{ width: 76, height: 19, marginLeft: 6 }}
                resizeMode="contain"
              />,
              true,
            )}

            {/* Submit Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleExecutePayment}
              disabled={!canPay}
              style={[
                {
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  paddingVertical: 15,
                  marginTop: 10,
                  minHeight: 50,
                },
                canPay
                  ? { backgroundColor: "#000000" }
                  : { backgroundColor: "#8E9BA5" },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={{ fontSize: 14, fontWeight: "600", color: "#FFFFFF" }}
                >
                  {payLabel}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Hosted Payment Gateway Modal */}
      {checkoutSession && (
        <PaymentCheckoutModal
          visible={checkoutModalVisible}
          gatewayName={checkoutSession.gateway}
          checkoutUrl={checkoutSession.checkoutUrl}
          postBody={checkoutSession.postBody}
          orderId={String(checkoutSession.orderId)}
          sessionId={checkoutSession.sessionId}
          amount={checkoutSession.amount}
          customerAddress={checkoutSession.customerAddress}
          onSuccess={handlePaymentSuccess}
          onCancel={handlePaymentCancel}
          onClose={() => {
            setCheckoutModalVisible(false);
            setCheckoutSession(null);
          }}
        />
      )}

      {/* Wallet Info Popup */}
      <WalletInfoPopup
        anchor={infoAnchor}
        onClose={() => setInfoAnchor(null)}
      />

      {/* Status Alert Modal */}
      <AlertModal
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        type={alertType}
        onClose={handleAlertClose}
        autoClose={false}
        showOkButton={true}
        okButtonText={alertType === "success" ? "Back to Profile" : "OK"}
      />
    </KeyboardAvoidingView>
  );
};

export default RechargeMyWalletScreen;