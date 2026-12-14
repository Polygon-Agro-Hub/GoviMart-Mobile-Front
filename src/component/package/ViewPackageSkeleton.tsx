import React, { useEffect, useRef } from "react";
import { Animated, TouchableOpacity, View, ScrollView, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface ViewPackageSkeletonProps {
  isRecurring: boolean;
  showSeasonalBanner?: boolean;
  onClose: () => void;
}

const SIDE_MARGIN = 20;
const ITEM_ROWS = [0, 1, 2, 3, 4, 5];

const ViewPackageSkeleton: React.FC<ViewPackageSkeletonProps> = ({
  isRecurring,
  showSeasonalBanner = true,
  onClose,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  return (
    <View className="flex-1 bg-[#F2F2F6]">
      <StatusBar backgroundColor="#F2F2F6" barStyle="dark-content" />

      {/* Close Button */}
      <TouchableOpacity
        onPress={onClose}
        className="absolute right-5 top-3 z-50 bg-white w-11 h-11 rounded-full items-center justify-center"
      >
        <Ionicons name="close" size={24} color="#000" />
      </TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {/* Top Image Skeleton */}
        <View
          className="items-center justify-center mt-10 mb-10"
          style={{ height: 200 }}
        >
          <Animated.View
            style={{
              opacity: pulseAnim,
              width: 185,
              height: 185,
              borderRadius: 92.5,
              backgroundColor: "#E5E5EA",
            }}
          />
        </View>

        {/* White Container */}
        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            marginTop: 10,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            paddingHorizontal: SIDE_MARGIN,
            paddingTop: 22,
            paddingBottom: isRecurring ? 32 : 120,
            shadowColor: "#000",
            shadowOpacity: 0.08,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: -2 },
            elevation: 6,
          }}
        >
          {/* Centered Package Name Skeleton */}
          <Animated.View
            style={{
              opacity: pulseAnim,
              width: 150,
              height: 24,
              borderRadius: 8,
              backgroundColor: "#E5E5EA",
              alignSelf: "center",
              marginBottom: isRecurring ? 10 : 12,
            }}
          />

          {isRecurring ? (
            /* ─── RECURRING PACKAGE SKELETON ──────────────────────────── */
            <View style={{ marginBottom: 22 }}>
              {/* "Choose your plan" subtitle skeleton */}
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  width: 120,
                  height: 15,
                  borderRadius: 6,
                  backgroundColor: "#E5E5EA",
                  alignSelf: "center",
                  marginBottom: 12,
                }}
              />

              {/* Divider */}
              <View
                style={{
                  height: 1,
                  backgroundColor: "#DBDBF8",
                  marginBottom: 18,
                }}
              />

              {/* 2x2 Plan Cards Skeleton */}
              {[0, 1].map((rowIndex) => (
                <View
                  key={`skel-row-${rowIndex}`}
                  style={{
                    flexDirection: "row",
                    gap: 12,
                    marginBottom: rowIndex === 0 ? 14 : 0,
                  }}
                >
                  {[0, 1].map((colIndex) => (
                    <View
                      key={`skel-card-${rowIndex}-${colIndex}`}
                      style={{
                        flex: 1,
                        borderRadius: 14,
                        borderWidth: 1.5,
                        borderColor: "#DBDBF8",
                        backgroundColor: "#FFFFFF",
                        paddingHorizontal: 14,
                        paddingVertical: 14,
                        position: "relative",
                      }}
                    >
                      {rowIndex === 0 && (
                        <Animated.View
                          style={{
                            opacity: pulseAnim,
                            position: "absolute",
                            top: -10,
                            left: 10,
                            width: 78,
                            height: 18,
                            borderRadius: 999,
                            backgroundColor: "#E5E5EA",
                          }}
                        />
                      )}

                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Animated.View
                            style={{
                              opacity: pulseAnim,
                              width: 74,
                              height: 14,
                              borderRadius: 6,
                              backgroundColor: "#E5E5EA",
                            }}
                          />
                          <Animated.View
                            style={{
                              opacity: pulseAnim,
                              width: 62,
                              height: 11,
                              borderRadius: 5,
                              backgroundColor: "#EFEFF4",
                              marginTop: 6,
                            }}
                          />
                        </View>

                        <View
                          style={{
                            width: 17,
                            height: 17,
                            borderRadius: 9,
                            borderWidth: 1.5,
                            borderColor: "#E2BFB6",
                            backgroundColor: "#FFFFFF",
                            marginTop: 2,
                          }}
                        />
                      </View>

                      <Animated.View
                        style={{
                          opacity: pulseAnim,
                          width: 90,
                          height: 17,
                          borderRadius: 6,
                          backgroundColor: "#E5E5EA",
                          marginTop: 14,
                        }}
                      />
                      <Animated.View
                        style={{
                          opacity: pulseAnim,
                          width: 68,
                          height: 11,
                          borderRadius: 5,
                          backgroundColor: "#EFEFF4",
                          marginTop: 6,
                        }}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ) : (
            /* ─── SEASONAL / ONE TIME SKELETON ────────────────────────── */
            <>
              {/* Centered Price Skeleton */}
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  width: 120,
                  height: 22,
                  borderRadius: 7,
                  backgroundColor: "#E5E5EA",
                  alignSelf: "center",
                  marginBottom: 18,
                }}
              />

              {/* Seasonal Notice Box Skeleton */}
              {showSeasonalBanner && (
                <Animated.View
                  style={{
                    opacity: pulseAnim,
                    backgroundColor: "#E3FFEA",
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 20,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: "#C3EED0",
                        marginRight: 8,
                      }}
                    />
                    <View
                      style={{
                        width: 130,
                        height: 15,
                        borderRadius: 6,
                        backgroundColor: "#C3EED0",
                      }}
                    />
                  </View>
                  <View
                    style={{
                      width: "92%",
                      height: 11,
                      borderRadius: 5,
                      backgroundColor: "#C3EED0",
                      marginBottom: 7,
                    }}
                  />
                  <View
                    style={{
                      width: "80%",
                      height: 11,
                      borderRadius: 5,
                      backgroundColor: "#C3EED0",
                      marginBottom: 7,
                    }}
                  />
                  <View
                    style={{
                      width: "65%",
                      height: 11,
                      borderRadius: 5,
                      backgroundColor: "#C3EED0",
                    }}
                  />
                </Animated.View>
              )}
            </>
          )}

          {/* "All (XX items)" Title Skeleton */}
          <Animated.View
            style={{
              opacity: pulseAnim,
              width: 105,
              height: 16,
              borderRadius: 6,
              backgroundColor: "#E5E5EA",
              marginBottom: 10,
            }}
          />

          {/* Item Rows Skeleton */}
          {ITEM_ROWS.map((row, idx) => (
            <View
              key={`item-skel-${row}`}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingVertical: 15,
                borderBottomWidth: idx === ITEM_ROWS.length - 1 ? 0 : 1,
                borderBottomColor: "#E5E7EB",
              }}
            >
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  width: idx % 2 === 0 ? 145 : 120,
                  height: 14,
                  borderRadius: 6,
                  backgroundColor: "#E5E5EA",
                }}
              />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Animated.View
                  style={{
                    opacity: pulseAnim,
                    width: 22,
                    height: 14,
                    borderRadius: 5,
                    backgroundColor: "#E5E5EA",
                  }}
                />
                <Animated.View
                  style={{
                    opacity: pulseAnim,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: "#E5E5EA",
                  }}
                />
              </View>
            </View>
          ))}

          {/* Scrollable Subscribe Note & Button Skeleton for Recurring */}
          {isRecurring && (
            <View style={{ marginTop: 18 }}>
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  width: 220,
                  height: 12,
                  borderRadius: 5,
                  backgroundColor: "#E5E5EA",
                  alignSelf: "center",
                  marginBottom: 6,
                }}
              />
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  width: 170,
                  height: 12,
                  borderRadius: 5,
                  backgroundColor: "#E5E5EA",
                  alignSelf: "center",
                  marginBottom: 14,
                }}
              />
              <Animated.View
                style={{
                  opacity: pulseAnim,
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: "#E5E5EA",
                }}
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Fixed Bottom CTA Skeleton for Seasonal / One Time */}
      {!isRecurring && (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: "#FFFFFF",
            paddingHorizontal: SIDE_MARGIN,
            paddingTop: 14,
            paddingBottom: 18,
            borderTopWidth: 1,
            borderTopColor: "#F4F3F3",
          }}
        >
          <Animated.View
            style={{
              opacity: pulseAnim,
              height: 54,
              borderRadius: 27,
              backgroundColor: "#E5E5EA",
            }}
          />
        </View>
      )}
    </View>
  );
};

export default ViewPackageSkeleton;
