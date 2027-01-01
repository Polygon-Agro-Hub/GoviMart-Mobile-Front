import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  Keyboard,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackScreenProps } from "@react-navigation/stack";
import LottieView from "lottie-react-native";
import { RootStackParamList } from "@/types/types";
import orderService from "@/services/order/order.service";
import { AlertModal } from "@/component/common/AlertModal";
import CustomHeader from "@/component/common/CustomHeader";
import { MONTH_NAMES } from "@/constants/days_month";
import { noPasteProps, preventPaste } from "@/utils/noPasteInput";

type Props = StackScreenProps<
  RootStackParamList,
  "OrderConfirmedOrderCancelScreen"
>;

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// "2027-12-12" -> "12th December 2027 at 7:00 AM"
const formatRefundDate = (raw?: string | null): string | null => {
  const m = String(raw || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${ordinal(parseInt(m[3], 10))} ${MONTH_NAMES[parseInt(m[2], 10) - 1]} ${m[1]} at 7:00 AM`;
};

const formatPrice = (value: number): string => {
  if (!isFinite(value)) return "0.00";
  const [intPart, decPart] = value.toFixed(2).split(".");
  return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${decPart}`;
};

const OrderConfirmedOrderCancelScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const {
    orderId,
    processOrderId,
    sheduleDate,
    totalPaid,
    totalPaidCard,
    totalPaidCredit,
    processOrderTotal,
    isSubscription,
    subscriptionRefundDate,
  } = (route.params || {}) as any;

  // Amount the customer has already paid (shown in the banner)
  const orderTotal = Number(processOrderTotal ?? totalPaid ?? 0);
  const paidCredit = Math.min(Number(totalPaidCredit ?? 0), orderTotal);
  const paidCard = Math.min(
    Number(totalPaidCard ?? 0),
    Math.max(0, orderTotal - paidCredit),
  );
  const paidAmount = isSubscription
    ? Number(totalPaid ?? orderTotal)
    : paidCredit + paidCard;
  const refundDateLabel = formatRefundDate(subscriptionRefundDate);

  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [alert, setAlert] = useState({
    visible: false,
    title: "",
    message: "",
    type: "error" as "success" | "error",
  });

  const scrollRef = useRef<ScrollView>(null);
  const rootRef = useRef<View>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      const keyboardTop = e.endCoordinates.screenY;
      setTimeout(() => {
        rootRef.current?.measureInWindow((_x, y, _w, h) => {
          setKeyboardHeight(Math.max(0, y + h - keyboardTop));
        });
      }, 100);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardHeight(0),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Exact match: lowercase "cancel" keeps the button disabled
  const canCancel = confirmText === "CANCEL" && !loading;

  const onCancelOrder = async () => {
    if (!canCancel) return;
    setLoading(true);
    try {
      if (orderId) {
        await orderService.cancelOrderBeforeConfirm({
          orderId,
          processOrderId: processOrderId || undefined,
          sheduleDate: sheduleDate || undefined,
        });
      }
      setAlert({
        visible: true,
        title: "Order Cancelled",
        message: "Your order has been cancelled successfully.",
        type: "success",
      });
    } catch (err: any) {
      console.error("Failed to cancel order:", err);
      setAlert({
        visible: true,
        title: "Cancellation Failed",
        message:
          err?.response?.data?.message ||
          "Unable to cancel your order at this moment. Please try again or contact support.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlertClose = () => {
    setAlert((prev) => ({ ...prev, visible: false }));
    if (alert.type === "success") {
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Header */}
      <CustomHeader
        title="Order Cancel Confirmation"
        showBackButton
        navigation={navigation}
      />

      <View
        ref={rootRef}
        collapsable={false}
        style={{ flex: 1, paddingBottom: keyboardHeight }}
      >
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingBottom: 12,
          }}
        >
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 16,
            }}
          >
            <LottieView
              source={require("@/assets/json/order/cancel-order.json")}
              autoPlay
              loop
              style={{ width: 220, height: 220 }}
            />
          </View>

          {/* Warning banner */}
          <View
            style={{
              backgroundColor: "#FFF4F6",
              borderRadius: 16,
              padding: 16,
              flexDirection: "row",
            }}
          >
            <Ionicons
              name="warning"
              size={18}
              color="#FF383C"
              style={{ marginTop: 2 }}
            />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text
                style={{ fontSize: 13, fontWeight: "700", color: "#FF383C" }}
              >
                You are about to cancel this order.
              </Text>
              {paidAmount > 0 && (
                <Text style={{ fontSize: 12, color: "#FF383C", marginTop: 2 }}>
                  This action cannot be undone. The amount you have already paid,{" "}
                  <Text style={{ fontWeight: "700" }}>
                    Rs. {formatPrice(paidAmount)}
                  </Text>
                  , will be refunded to your Polygon Wallet
                  {isSubscription && refundDateLabel ? (
                    <>
                      {" "}
                      after your subscription ends on{" "}
                      <Text style={{ fontWeight: "700" }}>
                        {refundDateLabel}
                      </Text>
                    </>
                  ) : null}
                  .
                </Text>
              )}
            </View>
          </View>

          {/* Confirm input */}
          <View
            style={{
              marginTop: 16,
              borderWidth: 1,
              borderColor: "#000000",
              borderRadius: 16,
              padding: 16,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <FontAwesome6 name="lock" size={20} color="#000" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text
                  style={{ fontSize: 14, fontWeight: "700", color: "#000000" }}
                >
                  To cancel this order
                </Text>
                <Text style={{ fontSize: 12, color: "#8A8A8A", marginTop: 2 }}>
                  Type{" "}
                  <Text style={{ fontWeight: "700", color: "#000000" }}>
                    "CANCEL"
                  </Text>{" "}
                  in the box below to confirm.
                </Text>
              </View>
            </View>

            <TextInput
              value={confirmText}
              onChangeText={(text) =>
                setConfirmText(
                  preventPaste(text.replace(/\s+/g, ""), confirmText),
                )
              }
              placeholder="Type “CANCEL”"
              placeholderTextColor="#B0B0B0"
              {...noPasteProps}
              // Keep these after the spread so they are not overwritten
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              style={{
                marginTop: 12,
                borderWidth: 1,
                borderColor: "#FF383C",
                borderRadius: 9999,
                paddingHorizontal: 16,
                paddingVertical: 10,
                fontSize: 14,
                textAlign: "center",
                fontWeight: "600",
                color: "#000000",
              }}
            />
          </View>
        </ScrollView>

        {/* Bottom action */}
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 20,
            backgroundColor: "#ffffff",
          }}
        >
          <TouchableOpacity
            onPress={onCancelOrder}
            disabled={!canCancel}
            activeOpacity={0.85}
            style={{
              borderRadius: 9999,
              paddingVertical: 16,
              alignItems: "center",
              backgroundColor: canCancel ? "#FF383C" : "#7F919C",
            }}
          >
            <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "700" }}>
              {loading ? "Cancelling..." : "Cancel Order"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <AlertModal
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onClose={handleAlertClose}
        autoClose={false}
        showOkButton={true}
        okButtonText="OK"
        onOkPress={handleAlertClose}
      />
    </View>
  );
};

export default OrderConfirmedOrderCancelScreen;