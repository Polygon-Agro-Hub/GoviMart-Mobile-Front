import React from "react";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import {
    Image,
    ImageSourcePropType,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export const PaymentOptionCard = ({
    title,
    titleImage,
    description,
    total,
    icon,
    iconColor,
    selected,
    onPress,
    disabled = false,
}: {
    title: string;
    titleImage?: ImageSourcePropType;
    description: string;
    total: number;
    icon: keyof typeof Ionicons.glyphMap | any;
    iconColor: string;
    selected: boolean;
    onPress: () => void;
    disabled?: boolean;
}) => {
    return (
        <TouchableOpacity
            activeOpacity={disabled ? 1 : 0.85}
            disabled={disabled}
            onPress={disabled ? undefined : onPress}
            style={{
                marginHorizontal: 15,
                minHeight: 96,
                borderWidth: 1.5,
                borderColor: selected && !disabled ? "#FF8A00" : "#E1E7EE",
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 14,
                backgroundColor: "#FFFFFF",
                opacity: disabled ? 0.38 : 1,
                shadowColor: "#000",
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
                shadowOpacity: selected && !disabled ? 0.08 : 0.03,
                shadowRadius: 4,
                elevation: selected && !disabled ? 3 : 1,
            }}
        >
            {/* Radio / Check Circle */}
            <View
                style={{
                    position: "absolute",
                    right: 12,
                    top: 12,
                    width: 22,
                    height: 22,
                    borderRadius: 90,
                    borderWidth: selected && !disabled ? 0 : 2,
                    borderColor: disabled ? "#CBD5E1" : "#BAC2C7",
                    backgroundColor: selected && !disabled ? "#000000" : "#FFFFFF",
                    justifyContent: "center",
                    alignItems: "center",
                }}
            >
                {selected && !disabled && (
                    <Ionicons
                        name="checkmark"
                        size={14}
                        color="#FFFFFF"
                    />
                )}
            </View>

            {/* Content */}
            <View
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                }}
            >
                {/* Left Icon (Bigger) */}
                <View
                    style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: iconColor,
                        justifyContent: "center",
                        alignItems: "center",
                        marginRight: 14,
                    }}
                >
                    <FontAwesome6
                        name={icon}
                        size={20}
                        color="#FFFFFF"
                    />
                </View>

                {/* Text Details (Bigger) */}
                <View
                    style={{
                        flex: 1,
                        paddingRight: 24,
                    }}
                >
                    {/* Title + optional image (e.g. card logos) */}
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                        }}
                    >
                        <Text
                            style={{
                                fontSize: 16,
                                fontWeight: "700",
                                color: "#111111",
                            }}
                        >
                            {title}
                        </Text>

                        {titleImage && (
                            <Image
                                source={titleImage}
                                style={{
                                    width: 90,
                                    height: 20,
                                    marginLeft: 8,
                                }}
                                resizeMode="contain"
                            />
                        )}
                    </View>

                    <Text
                        style={{
                            fontSize: 12.5,
                            color: "#64748B",
                            marginTop: 3,
                            lineHeight: 17,
                        }}
                    >
                        {description}
                    </Text>

                    {/* Total Badge */}
                    <View
                        style={{
                            alignSelf: "flex-start",
                            marginTop: 6,
                            backgroundColor: "#F3F4F6",
                            borderRadius: 6,
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                        }}
                    >
                        <Text
                            style={{
                                fontSize: 12,
                                color: "#4B5563",
                                fontWeight: "500",
                            }}
                        >
                            Total :{" "}
                            <Text
                                style={{
                                    color: "#111111",
                                    fontWeight: "700",
                                }}
                            >
                                Rs.{" "}
                                {total.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}
                            </Text>
                        </Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
};