import React from "react";
import { View, Text } from "react-native";
import LottieView from "lottie-react-native";

interface NoDataFoundProps {
  message?: string;
  containerStyle?: object;
}

const NoDataFound: React.FC<NoDataFoundProps> = ({
  message = "No Data Found",
  containerStyle,
}) => {
  return (
    <View
      style={[
        {
          justifyContent: "center",
          alignItems: "center",
          paddingVertical: 40,
        },
        containerStyle,
      ]}
    >
      <LottieView
        source={require("@/assets/json/public/no-data.json")}
        style={{ width: 150, height: 150 }}
        autoPlay
        loop
      />
      <View
        style={{
          backgroundColor: "transparent",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <Text
          style={{
            color: "#888888",
            fontStyle: "italic",
            textAlign: "center",
            fontSize: 15,
            letterSpacing: 0.3,
          }}
        >
          {message}
        </Text>
      </View>
    </View>
  );
};

export default NoDataFound;