import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Modal,
  Animated,
  TouchableOpacity,
  BackHandler,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Polygon, Rect, Circle } from "react-native-svg";

export const WarningIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 36,
  color = "#C80000",
}) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Polygon
      points="24,9 41,38 7,38"
      fill={color}
      stroke={color}
      strokeWidth={5}
      strokeLinejoin="round"
    />

    <Rect x="22" y="19" width="4" height="10" rx="2" fill="#FFFFFF" />
    <Circle cx="24" cy="33.5" r="2.3" fill="#FFFFFF" />
  </Svg>
);

const FONT = {
  regular: "Poppins_400Regular",
  medium: "Poppins_500Medium",
  semibold: "Poppins_600SemiBold",
  bold: "Poppins_700Bold",
};

const COLORS = {
  black: "#000000",
  title: "#0F0F1A",
  body: "#4B4B63",
  dangerBg: "#FBE4E4",
  danger: "#C81E1E",
  warnBg: "#FEF3C7",
  warn: "#D97706",
  secondaryBg: "#EDEEF2",
  secondaryText: "#4A4D68",
  overlay: "rgba(0, 0, 0, 0.65)",
};

const { width } = Dimensions.get("window");

export interface AlertModalProps {
  visible: boolean;
  title: string;
  message: string;
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  iconName?: keyof typeof Ionicons.glyphMap;
  tone?: "danger" | "warning";
  loadingPrimary?: boolean;
  disabled?: boolean;
  onRequestClose?: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  visible,
  title,
  message,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
  iconName = "warning",
  tone = "danger",
  loadingPrimary = false,
  disabled = false,
  onRequestClose,
}) => (
  <Modal
    transparent
    animationType="fade"
    statusBarTranslucent
    visible={visible}
    onRequestClose={onRequestClose}
  >
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.overlay,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 20,
      }}
    >
      <View
        style={{
          width: Math.min(width - 40, 360),
          backgroundColor: "#FFFFFF",
          borderRadius: 28,
          paddingTop: 28,
          paddingBottom: 24,
          paddingHorizontal: 22,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.25,
          shadowRadius: 18,
          elevation: 10,
        }}
      >
        <AlertBody
          title={title}
          message={message}
          primaryLabel={primaryLabel}
          onPrimaryPress={onPrimaryPress}
          secondaryLabel={secondaryLabel}
          onSecondaryPress={onSecondaryPress}
          iconName={iconName}
          tone={tone}
          loadingPrimary={loadingPrimary}
          disabled={disabled}
        />
      </View>
    </View>
  </Modal>
);

const AlertBody: React.FC<Omit<AlertModalProps, "visible" | "onRequestClose">> = ({
  title,
  message,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
  iconName = "warning",
  tone = "danger",
  loadingPrimary,
  disabled,
}) => (
  <View style={{ alignItems: "center" }}>
    <View
      style={{
        width: 76,
        height: 76,
        borderRadius: 38,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 22,
        backgroundColor: tone === "danger" ? COLORS.dangerBg : COLORS.warnBg,
      }}
    >
      {iconName === "warning" ? (
        <WarningIcon size={38} color={tone === "danger" ? "#C80000" : COLORS.warn} />
      ) : (
        <Ionicons
          name={iconName}
          size={34}
          color={tone === "danger" ? COLORS.danger : COLORS.warn}
        />
      )}
    </View>

    <Text
      style={{
        fontFamily: FONT.bold,
        fontWeight: "700",
        fontSize: 19,
        color: COLORS.title,
        textAlign: "center",
        marginBottom: 10,
      }}
    >
      {title}
    </Text>
    <Text
      style={{
        fontFamily: FONT.regular,
        fontSize: 14,
        lineHeight: 22,
        color: COLORS.body,
        textAlign: "center",
        marginBottom: 22,
        paddingHorizontal: 4,
      }}
    >
      {message}
    </Text>

    <TouchableOpacity
      style={{
        width: "100%",
        height: 54,
        borderRadius: 27,
        backgroundColor: COLORS.black,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        elevation: 8,
        opacity: disabled ? 0.6 : 1,
      }}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPrimaryPress}
    >
      {loadingPrimary ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Text
          style={{
            fontFamily: FONT.semibold,
            fontSize: 16,
            color: "#FFFFFF",
            letterSpacing: 0.4,
          }}
        >
          {primaryLabel}
        </Text>
      )}
    </TouchableOpacity>

    {secondaryLabel && onSecondaryPress && (
      <TouchableOpacity
        style={{
          width: "100%",
          height: 54,
          borderRadius: 27,
          backgroundColor: COLORS.secondaryBg,
          alignItems: "center",
          justifyContent: "center",
          marginTop: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 6,
          elevation: 5,
          opacity: disabled ? 0.6 : 1,
        }}
        activeOpacity={0.85}
        disabled={disabled}
        onPress={onSecondaryPress}
      >
        <Text
          style={{
            fontFamily: FONT.semibold,
            fontSize: 16,
            color: COLORS.secondaryText,
            letterSpacing: 0.4,
          }}
        >
          {secondaryLabel}
        </Text>
      </TouchableOpacity>
    )}
  </View>
);

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmButtonColor?: string;
  confirmButtonTextColor?: string;
  cancelButtonBgColor?: string;
  cancelButtonTextColor?: string;
  iconBackgroundColor?: string;
  iconColor?: string;
  showIcon?: boolean;
  isLoading?: boolean;
  hideCancel?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  confirmButtonColor = COLORS.black,
  confirmButtonTextColor = "#FFFFFF",
  cancelButtonBgColor = COLORS.secondaryBg,
  cancelButtonTextColor = COLORS.secondaryText,
  iconBackgroundColor = COLORS.dangerBg,
  iconColor = "#C80000",
  showIcon = true,
  isLoading = false,
  hideCancel = false,
}) => (
  <Modal
    transparent
    animationType="fade"
    statusBarTranslucent
    visible={visible}
    onRequestClose={onCancel}
  >
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.overlay,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 20,
      }}
    >
      <View
        style={{
          width: Math.min(width - 40, 360),
          backgroundColor: "#FFFFFF",
          borderRadius: 28,
          paddingTop: 28,
          paddingBottom: 24,
          paddingHorizontal: 22,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.25,
          shadowRadius: 18,
          elevation: 10,
        }}
      >
        <View style={{ alignItems: "center" }}>
          {showIcon && (
            <View
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 22,
                backgroundColor: iconBackgroundColor,
              }}
            >
              <WarningIcon size={38} color={iconColor} />
            </View>
          )}

          <Text
            style={{
              fontFamily: FONT.bold,
              fontWeight: "700",
              fontSize: 19,
              color: COLORS.title,
              textAlign: "center",
              marginBottom: 10,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontFamily: FONT.regular,
              fontSize: 14,
              lineHeight: 22,
              color: COLORS.body,
              textAlign: "center",
              marginBottom: 22,
              paddingHorizontal: 4,
            }}
          >
            {message}
          </Text>

          <TouchableOpacity
            style={{
              width: "100%",
              height: 54,
              borderRadius: 27,
              backgroundColor: confirmButtonColor,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 8,
              opacity: isLoading ? 0.6 : 1,
            }}
            activeOpacity={0.85}
            disabled={isLoading}
            onPress={onConfirm}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={confirmButtonTextColor} />
            ) : (
              <Text
                style={{
                  fontFamily: FONT.semibold,
                  fontSize: 16,
                  letterSpacing: 0.4,
                  color: confirmButtonTextColor,
                }}
              >
                {confirmLabel}
              </Text>
            )}
          </TouchableOpacity>

          {!hideCancel && (
            <TouchableOpacity
              style={{
                width: "100%",
                height: 54,
                borderRadius: 27,
                backgroundColor: cancelButtonBgColor,
                alignItems: "center",
                justifyContent: "center",
                marginTop: 12,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 6,
                elevation: 5,
                opacity: isLoading ? 0.6 : 1,
              }}
              activeOpacity={0.85}
              disabled={isLoading}
              onPress={onCancel}
            >
              <Text
                style={{
                  fontFamily: FONT.semibold,
                  fontSize: 16,
                  letterSpacing: 0.4,
                  color: cancelButtonTextColor,
                }}
              >
                {cancelLabel}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  </Modal>
);

export interface ProcessingStep {
  id: string;
  label: string;
  sublabel?: string;
}

export interface UnconfirmedStateProps {
  title: string;
  message: string;
  isPaid?: boolean;
  onCheckStatus: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
  onCancel?: () => void;
  isLoadingStatus?: boolean;
  isLoadingRetry?: boolean;
}

export interface OrderProcessingModalProps {
  visible: boolean;
  currentStepIndex?: number;
  steps?: ProcessingStep[];
  title?: string;
  isReconciling?: boolean;
  unconfirmedState?: UnconfirmedStateProps | null;
  slowThresholdSeconds?: number;
  showSteps?: boolean;
  onCancel?: () => void;
}

export const OrderProcessingModal: React.FC<OrderProcessingModalProps> = ({
  visible,
  currentStepIndex = 0,
  steps = [],
  title = "Processing Your Order",
  isReconciling = false,
  unconfirmedState = null,
  slowThresholdSeconds = 6,
  showSteps = false,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [isCheckingStatusInternal, setIsCheckingStatusInternal] = useState(false);
  const [isRetryingInternal, setIsRetryingInternal] = useState(false);

  const isCheckingStatus =
    isReconciling ||
    Boolean(unconfirmedState?.isLoadingStatus) ||
    isCheckingStatusInternal;

  const isRetrying =
    Boolean(unconfirmedState?.isLoadingRetry) || isRetryingInternal;

  useEffect(() => {
    if (!visible) {
      setIsCheckingStatusInternal(false);
      setIsRetryingInternal(false);
    }
  }, [visible]);

  const handleCheckStatus = async () => {
    if (isCheckingStatus || !unconfirmedState?.onCheckStatus) return;
    try {
      setIsCheckingStatusInternal(true);
      await unconfirmedState.onCheckStatus();
    } catch (error) {
      console.warn("[OrderProcessingModal] Check status error:", error);
    } finally {
      setIsCheckingStatusInternal(false);
    }
  };

  const handleRetry = async () => {
    if (isRetrying || isCheckingStatus || !unconfirmedState?.onRetry) return;
    try {
      setIsRetryingInternal(true);
      await unconfirmedState.onRetry();
    } catch (error) {
      console.warn("[OrderProcessingModal] Retry submission error:", error);
    } finally {
      setIsRetryingInternal(false);
    }
  };

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideWarningAnim = useRef(new Animated.Value(-20)).current;
  const opacityWarningAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    const backHandler = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => backHandler.remove();
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setElapsedSeconds(0);
      setIsSlowNetwork(false);
      return;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= slowThresholdSeconds && !isSlowNetwork) setIsSlowNetwork(true);
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [visible, slowThresholdSeconds, isSlowNetwork]);

  useEffect(() => {
    if (visible) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 900, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [visible]);

  useEffect(() => {
    if (isSlowNetwork && !unconfirmedState) {
      Animated.parallel([
        Animated.timing(slideWarningAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.timing(opacityWarningAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]).start();
    } else if (!isSlowNetwork) {
      slideWarningAnim.setValue(-20);
      opacityWarningAnim.setValue(0);
    }
  }, [isSlowNetwork, unconfirmedState]);

  if (!visible) return null;

  if (!unconfirmedState && !showSteps) return null;

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      visible={visible}
      onRequestClose={() => { }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.overlay,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 20,
        }}
      >
        <View
          style={{
            width: Math.min(width - 40, 360),
            backgroundColor: "#FFFFFF",
            borderRadius: 28,
            paddingTop: 28,
            paddingBottom: 24,
            paddingHorizontal: 22,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.25,
            shadowRadius: 18,
            elevation: 10,
          }}
        >
          {unconfirmedState ? (
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 22,
                  backgroundColor: COLORS.dangerBg,
                }}
              >
                <WarningIcon size={38} color="#C80000" />
              </View>

              <Text
                style={{
                  fontFamily: FONT.bold,
                  fontWeight: "700",
                  fontSize: 19,
                  color: COLORS.title,
                  textAlign: "center",
                  marginBottom: 10,
                }}
              >
                {unconfirmedState.title || "Network Delay Detected"}
              </Text>
              <Text
                style={{
                  fontFamily: FONT.regular,
                  fontSize: 14,
                  lineHeight: 22,
                  color: COLORS.body,
                  textAlign: "center",
                  marginBottom: 22,
                  paddingHorizontal: 4,
                }}
              >
                {unconfirmedState.message}
              </Text>

              {unconfirmedState.isPaid && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#DCFCE7",
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                    marginBottom: 18,
                  }}
                >
                  <Ionicons name="shield-checkmark" size={16} color="#15803D" />
                  <Text
                    style={{
                      fontFamily: FONT.medium,
                      fontSize: 12,
                      color: "#15803D",
                      marginLeft: 6,
                    }}
                  >
                    Payment is recorded. Your order is safe.
                  </Text>
                </View>
              )}

              {/* Primary – black pill */}
              <TouchableOpacity
                style={{
                  width: "100%",
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: COLORS.black,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 8,
                  elevation: 8,
                  opacity: isCheckingStatus || isRetrying ? 0.6 : 1,
                }}
                activeOpacity={0.85}
                disabled={isCheckingStatus || isRetrying}
                onPress={handleCheckStatus}
              >
                {isCheckingStatus ? (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text
                      style={{
                        fontFamily: FONT.semibold,
                        fontSize: 16,
                        color: "#FFFFFF",
                        letterSpacing: 0.4,
                      }}
                    >
                      Checking Status...
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={{
                      fontFamily: FONT.semibold,
                      fontSize: 16,
                      color: "#FFFFFF",
                      letterSpacing: 0.4,
                    }}
                  >
                    Check Order Status
                  </Text>
                )}
              </TouchableOpacity>

              {/* Secondary – gray pill */}
              {unconfirmedState.onRetry && (
                <TouchableOpacity
                  style={{
                    width: "100%",
                    height: 54,
                    borderRadius: 27,
                    backgroundColor: COLORS.secondaryBg,
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 12,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.2,
                    shadowRadius: 6,
                    elevation: 5,
                    opacity: isRetrying || isCheckingStatus ? 0.6 : 1,
                  }}
                  activeOpacity={0.85}
                  disabled={isRetrying || isCheckingStatus}
                  onPress={handleRetry}
                >
                  {isRetrying ? (
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <ActivityIndicator
                        size="small"
                        color={COLORS.secondaryText}
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={{
                          fontFamily: FONT.semibold,
                          fontSize: 16,
                          color: COLORS.secondaryText,
                          letterSpacing: 0.4,
                        }}
                      >
                        Retrying...
                      </Text>
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontFamily: FONT.semibold,
                        fontSize: 16,
                        color: COLORS.secondaryText,
                        letterSpacing: 0.4,
                      }}
                    >
                      Retry Submission
                    </Text>
                  )}
                </TouchableOpacity>
              )}

              {unconfirmedState.onCancel && (
                <TouchableOpacity
                  style={{ alignItems: "center", paddingVertical: 14 }}
                  activeOpacity={0.8}
                  disabled={isCheckingStatus || isRetrying}
                  onPress={unconfirmedState.onCancel}
                >
                  <Text
                    style={{
                      fontFamily: FONT.medium,
                      fontSize: 14,
                      color: COLORS.body,
                      opacity: isCheckingStatus || isRetrying ? 0.5 : 1,
                    }}
                  >
                    Go Back
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            /* ── Normal processing state ── */
            <View>
              <View style={{ alignItems: "center", marginBottom: 12 }}>
                <View
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 38,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 22,
                    backgroundColor: "#F3F4F6",
                  }}
                >
                  <ActivityIndicator size="large" color={COLORS.black} />
                </View>

                <Text
                  style={{
                    fontFamily: FONT.bold,
                    fontWeight: "700",
                    fontSize: 19,
                    color: COLORS.title,
                    textAlign: "center",
                    marginBottom: 10,
                  }}
                >
                  {isReconciling ? "Verifying with Server..." : title}
                </Text>

                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Animated.View
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 4,
                      marginRight: 6,
                      backgroundColor: isReconciling
                        ? "#2563EB"
                        : isSlowNetwork
                          ? "#EAB308"
                          : COLORS.black,
                      transform: [{ scale: pulseAnim }],
                    }}
                  />
                  <Text
                    style={{
                      fontFamily: FONT.medium,
                      fontSize: 12,
                      color: "#6B7280",
                    }}
                  >
                    {isReconciling
                      ? "Verifying order status..."
                      : `Elapsed: ${formatTimer(elapsedSeconds)}`}
                  </Text>
                </View>
              </View>

              {isSlowNetwork && !isReconciling && (
                <Animated.View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#FEF3C7",
                    borderRadius: 14,
                    padding: 10,
                    marginBottom: 16,
                    borderWidth: 1,
                    borderColor: "#FDE68A",
                    transform: [{ translateY: slideWarningAnim }],
                    opacity: opacityWarningAnim,
                  }}
                >
                  <Ionicons name="cellular-outline" size={18} color="#92400E" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text
                      style={{
                        fontFamily: FONT.semibold,
                        fontSize: 12,
                        color: "#92400E",
                      }}
                    >
                      Slow Network Environment
                    </Text>
                    <Text
                      style={{
                        fontFamily: FONT.regular,
                        fontSize: 11,
                        color: "#78350F",
                        marginTop: 2,
                        lineHeight: 15,
                      }}
                    >
                      We are securely processing your request. Please keep this screen open.
                    </Text>
                  </View>
                </Animated.View>
              )}

              <View style={{ marginVertical: 6, paddingHorizontal: 6 }}>
                {steps.map((step, idx) => {
                  const isCompleted = idx < currentStepIndex;
                  const isActive = idx === currentStepIndex;

                  return (
                    <View
                      key={step.id || idx}
                      style={{ flexDirection: "row", minHeight: 46 }}
                    >
                      <View style={{ alignItems: "center", width: 28 }}>
                        {isCompleted ? (
                          <View
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              backgroundColor: COLORS.black,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                          </View>
                        ) : isActive ? (
                          <View
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              borderWidth: 2,
                              borderColor: COLORS.black,
                              backgroundColor: "#F3F4F6",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <ActivityIndicator size="small" color={COLORS.black} />
                          </View>
                        ) : (
                          <View
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 10,
                              borderWidth: 1.5,
                              borderColor: "#D1D5DB",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <View
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: 3,
                                backgroundColor: "#D1D5DB",
                              }}
                            />
                          </View>
                        )}
                        {idx < steps.length - 1 && (
                          <View
                            style={{
                              width: 2,
                              flex: 1,
                              marginVertical: 2,
                              backgroundColor: isCompleted ? COLORS.black : "#E5E7EB",
                            }}
                          />
                        )}
                      </View>

                      <View style={{ flex: 1, marginLeft: 10, paddingTop: 1 }}>
                        <Text
                          style={{
                            fontSize: 13,
                            fontFamily: isActive
                              ? FONT.semibold
                              : isCompleted
                                ? FONT.medium
                                : FONT.regular,
                            color: isActive
                              ? COLORS.black
                              : isCompleted
                                ? "#1F2937"
                                : "#9CA3AF",
                          }}
                        >
                          {step.label}
                        </Text>
                        {step.sublabel && (
                          <Text
                            style={{
                              fontFamily: FONT.regular,
                              fontSize: 11,
                              color: "#6B7280",
                              marginTop: 1,
                            }}
                          >
                            {step.sublabel}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 14,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: "#F3F4F6",
                }}
              >
                <Ionicons name="lock-closed" size={13} color="#6B7280" />
                <Text
                  style={{
                    fontFamily: FONT.regular,
                    fontSize: 11,
                    color: "#6B7280",
                    marginLeft: 5,
                  }}
                >
                  Your data and transaction are encrypted and secured.
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default OrderProcessingModal;