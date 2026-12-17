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

type Props = StackScreenProps<
  RootStackParamList,
  "OrderConfirmedOrderCancelScreen"
>;

const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// "2027-12-12" -> "12th December 2027 at 7:00 AM"
const formatRefundDate = (raw?: string | null): string | null => {
  const m = String(raw || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${ordinal(parseInt(m[3], 10))} ${MONTH_LONG[parseInt(m[2], 10) - 1]} ${m[1]} at 7:00 AM`;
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

  const canCancel = confirmText.toUpperCase() === "CANCEL" && !loading;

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
    <View className="flex-1 bg-white">
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Header */}
      <View className="flex-row items-center px-5 pt-3 pb-2">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="w-11 h-11 rounded-full border border-[#EEEEEE] items-center justify-center"
        >
          <Ionicons name="chevron-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[17px] font-semibold text-black mr-11">
          Order Cancel Confirmation
        </Text>
      </View>

      <View
        ref={rootRef}
        collapsable={false}
        className="flex-1"
        style={{ paddingBottom: keyboardHeight }}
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
          {/* Animation fills the free space above the banner */}
          <View className="flex-1 items-center justify-center py-4">
            <LottieView
              source={require("@/assets/json/order/cancel-order.json")}
              autoPlay
              loop
              style={{ width: 220, height: 220 }}
            />
          </View>

          {/* Warning banner */}
          <View className="bg-[#FFF4F6] rounded-2xl p-4 flex-row">
            <Ionicons
              name="warning"
              size={18}
              color="#FF383C"
              style={{ marginTop: 2 }}
            />
            <View className="ml-3 flex-1">
              <Text className="text-[13px] font-bold text-[#FF383C]">
                You are about to cancel this order.
              </Text>
              {paidAmount > 0 && (
                <Text className="text-[12px] text-[#FF383C] mt-0.5">
                  This action cannot be undone. The amount you have already paid,{" "}
                  <Text className="font-bold">
                    Rs. {formatPrice(paidAmount)}
                  </Text>
                  , will be refunded to your Polygon Wallet
                  {isSubscription && refundDateLabel ? (
                    <>
                      {" "}after your subscription ends on{" "}
                      <Text className="font-bold">{refundDateLabel}</Text>
                    </>
                  ) : null}
                  .
                </Text>
              )}
            </View>
          </View>

          {/* Confirm input */}
          <View className="mt-4 border border-black rounded-2xl p-4">
            <View className="flex-row items-center">
              <FontAwesome6 name="lock" size={20} color="#000" />
              <View className="ml-3 flex-1">
                <Text className="text-[14px] font-bold text-black">
                  To cancel this order
                </Text>
                <Text className="text-[12px] text-[#8A8A8A] mt-0.5">
                  Type <Text className="font-bold text-black">"CANCEL"</Text> in
                  the box below to confirm.
                </Text>
              </View>
            </View>

            <TextInput
              value={confirmText}
              onChangeText={(text) => setConfirmText(text.replace(/\s+/g, ""))}
              placeholder="Type “CANCEL”"
              placeholderTextColor="#B0B0B0"
              autoCapitalize="characters"
              autoCorrect={false}
              className="mt-3 border rounded-full px-4 py-2.5 text-[14px] text-center font-semibold border-[#FF383C] text-black"
            />
          </View>
        </ScrollView>

        {/* Bottom action */}
        <View className="px-5 pt-2 pb-5 bg-white">
          <TouchableOpacity
            onPress={onCancelOrder}
            disabled={!canCancel}
            activeOpacity={0.85}
            className={`rounded-full py-4 items-center ${
              canCancel ? "bg-[#FF383C]" : "bg-[#7F919C]"
            }`}
          >
            <Text className="text-white text-[16px] font-bold">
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