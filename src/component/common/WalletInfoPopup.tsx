import React from "react";
import {
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  // Bottom-center of the info icon on screen; null = hidden
  anchor: { x: number; y: number } | null;
  onClose: () => void;
}

const POINTS = [
  "Polygon Wallet keeps track of your return related balance.",
  "A negative balance means you have an outstanding amount to pay before placing your next order (such as handling or delivery fees).",
  "A positive balance means you have available credit that you can use towards your next purchase, just like regular money.",
];

const WalletInfoPopup: React.FC<Props> = ({ anchor, onClose }) => {
  const { width } = useWindowDimensions();
  const boxWidth = Math.min(width - 32, 360);
  // Center the box under the icon, but keep it inside the screen
  const left = anchor
    ? Math.min(Math.max(anchor.x - boxWidth / 2, 16), width - boxWidth - 16)
    : 0;

  return (
    <Modal
      visible={!!anchor}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* Tap outside to close */}
      <Pressable
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.35)",
        }}
        onPress={onClose}
      />

      {anchor && (
        <View
          style={[
            { position: "absolute" },
            { top: anchor.y + 4, left, width: boxWidth },
          ]}
        >
          <View
            style={[
              {
                width: 0,
                height: 0,
                borderLeftWidth: 8,
                borderRightWidth: 8,
                borderBottomWidth: 10,
                borderLeftColor: "transparent",
                borderRightColor: "transparent",
                borderBottomColor: "#FFFFFF",
              },
              { marginLeft: anchor.x - left - 8 },
            ]}
          />
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 24,
              padding: 16,
              elevation: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingBottom: 10,
                marginBottom: 10,
                borderBottomWidth: 1,
                borderBottomColor: "#EEEEEE",
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: "#DCFCE7",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 8,
                }}
              >
                <Ionicons name="checkmark" size={14} color="#16A34A" />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111827",
                }}
              >
                What is Polygon Wallet?
              </Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <Ionicons name="close-circle" size={22} color="#4B4B66" />
              </TouchableOpacity>
            </View>

            {POINTS.map((point) => (
              <View
                key={point}
                style={{ flexDirection: "row", marginBottom: 4 }}
              >
                <Text
                  style={{
                    width: 16,
                    fontSize: 13,
                    lineHeight: 19,
                    color: "#4B4B66",
                  }}
                >
                  •
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    lineHeight: 19,
                    color: "#4B4B66",
                  }}
                >
                  {point}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Modal>
  );
};

export default WalletInfoPopup;