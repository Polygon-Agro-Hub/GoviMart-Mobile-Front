import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types/types";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";

type ChooseAuthNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ChooseAuth"
>;

interface ChooseAuthProps {
  navigation: ChooseAuthNavigationProp;
}

const ChooseAuth: React.FC<ChooseAuthProps> = ({ navigation }) => {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#ffffff" }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar backgroundColor="#ffffff" barStyle="dark-content" />

      {/* Back button to return to Home if navigated from Home */}
      {navigation.canGoBack?.() && (
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            position: "absolute",
            top: 48,
            left: 20,
            zIndex: 30,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "rgba(255, 255, 255, 0.9)",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 4,
            elevation: 4,
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
      )}

      {/* Top Header Section */}
      <View
        style={{
          position: "relative",
          width: "100%",
          height: 320,
          paddingHorizontal: 21,
          paddingTop: 42,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {/* Left side text content */}
        <View
          style={{
            zIndex: 10,
            width: "55%",
            alignItems: "flex-start",
            justifyContent: "center",
            paddingRight: 7,
          }}
        >
          <Text
            style={{
              fontSize: 26.25,
              lineHeight: 32.8125,
              fontWeight: "900",
              color: "#000000",
              textAlign: "left",
            }}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {"Good food,\ndelivered fresh."}
          </Text>
          <Text
            style={{
              fontSize: 10.5,
              lineHeight: 15.75,
              color: "#5A5859",
              textAlign: "left",
              marginTop: 10.5,
            }}
          >
            {"All your organic buying needs,\nright at your fingertips."}
          </Text>
        </View>

        {/* Right side half-screen image with mist */}
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "100%",
            height: 820,
            overflow: "hidden",
          }}
        >
          <Image
            source={require("@/assets/images/auth/good-food.webp")}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        </View>
      </View>

      {/* Info Features Box */}
      <View style={{ marginHorizontal: 21, borderRadius: 14 }}>
        {/* Feature 1: Leaf */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 7,
          }}
        >
          <View
            style={{
              width: 35,
              height: 35,
              borderRadius: 5.25,
              backgroundColor: "#F8F6F4",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 14,
            }}
          >
            <FontAwesome6 name="leaf" size={18} color="black" />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                lineHeight: 21,
                fontWeight: "700",
                color: "#000000",
              }}
            >
              Farm to door step
            </Text>
            <Text
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#5A5859",
                marginTop: 1.75,
              }}
            >
              Sourced with delivered within 24 hours
            </Text>
          </View>
        </View>

        {/* Border line 1 */}
        <View
          style={{
            borderBottomWidth: 1,
            borderBottomColor: "#E4EBF2",
            marginVertical: 7,
            width: "50%",
          }}
        />

        {/* Feature 2: Lorry */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 7,
          }}
        >
          <View
            style={{
              width: 35,
              height: 35,
              borderRadius: 5.25,
              backgroundColor: "#F8F6F4",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 14,
            }}
          >
            <FontAwesome6 name="truck" size={18} color="black" />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                lineHeight: 21,
                fontWeight: "700",
                color: "#000000",
              }}
            >
              Fast Delivery
            </Text>
            <Text
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#5A5859",
                marginTop: 1.75,
              }}
            >
              Right to your door
            </Text>
          </View>
        </View>

        {/* Border line 2 */}
        <View
          style={{
            borderBottomWidth: 1,
            borderBottomColor: "#E4EBF2",
            marginVertical: 7,
            width: "50%",
          }}
        />

        {/* Feature 3: Secure */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 7,
          }}
        >
          <View
            style={{
              width: 35,
              height: 35,
              borderRadius: 5.25,
              backgroundColor: "#F8F6F4",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 14,
            }}
          >
            <FontAwesome6 name="shield-halved" size={18} color="black" />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                lineHeight: 21,
                fontWeight: "700",
                color: "#000000",
              }}
            >
              Secure & Easy
            </Text>
            <Text
              style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#5A5859",
                marginTop: 1.75,
              }}
            >
              Safe payments
            </Text>
          </View>
        </View>
      </View>

      {/* Action Buttons Section */}
      <View style={{ marginTop: 35, paddingHorizontal: 21, paddingBottom: 28 }}>
        {/* Sign Up Button */}
        <TouchableOpacity
          style={{
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 3,
            },
            shadowOpacity: 0.18,
            shadowRadius: 5,
            elevation: 5,
            height: 50,
            width: "100%",
            backgroundColor: "#000000",
            borderRadius: 9999,
            alignItems: "center",
            justifyContent: "center",
          }}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("DeliveryLocation")}
        >
          <Text
            style={{
              color: "#ffffff",
              fontSize: 14,
              lineHeight: 21,
              fontWeight: "700",
            }}
          >
            Sign up
          </Text>
        </TouchableOpacity>

        {/* Text label with side lines */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginVertical: 28,
            justifyContent: "center",
          }}
        >
          <View style={{ flex: 1, height: 1, backgroundColor: "#E4EBF2" }} />
          <Text
            style={{
              marginHorizontal: 14,
              fontSize: 10.5,
              lineHeight: 14,
              color: "#5A5859",
              fontWeight: "500",
            }}
          >
            If already have an account
          </Text>
          <View style={{ flex: 1, height: 1, backgroundColor: "#E4EBF2" }} />
        </View>

        {/* Sign In Button */}
        <TouchableOpacity
          style={{
            shadowColor: "#000",
            shadowOffset: {
              width: 0,
              height: 3,
            },
            shadowOpacity: 0.18,
            shadowRadius: 5,
            elevation: 5,
            height: 50,
            width: "100%",
            backgroundColor: "#FF9114",
            borderRadius: 9999,
            alignItems: "center",
            justifyContent: "center",
          }}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Login")}
        >
          <Text
            style={{
              color: "#ffffff",
              fontSize: 14,
              lineHeight: 21,
              fontWeight: "700",
            }}
          >
            Sign in
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default ChooseAuth;