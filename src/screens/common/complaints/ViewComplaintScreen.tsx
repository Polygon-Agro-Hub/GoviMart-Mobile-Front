import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  Alert,
  TouchableOpacity,
  BackHandler,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import LoadingPage from "@/component/common/LoadingPage";
import complaintService from "@/services/complaint/complaint.service";

type ViewComplaintNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ViewComplaint"
>;

type ViewComplaintRouteProp = RouteProp<RootStackParamList, "ViewComplaint">;

interface ViewComplaintProps {
  navigation: ViewComplaintNavigationProp;
  route: ViewComplaintRouteProp;
}

interface ComplaintDetail {
  id: number;
  refId: string;
  categoryEnglish?: string;
  complain: string;
  reply?: string | null;
  status: string;
  replyBy?: string | null;
  replyTime?: string | null;
  createdAt: string;
  images?: { id: number; image: string }[];
}

/*
 * NOTE: NativeWind on mobile uses 1rem = 14px (not 16px).
 * Values below are the exact numbers NativeWind produced from the
 * original className tags (arbitrary px values like [13px] stay as-is),
 * so the UI size stays identical.
 */

const formatDateTime = (dateString?: string | null) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";

  const time = date
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\s+/g, "");

  const formattedDate = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return `${time} on ${formattedDate}`;
};

const formatComplaintText = (text?: string | null): string => {
  if (!text) return "";
  return text
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
};

const ViewComplaint: React.FC<ViewComplaintProps> = ({ navigation, route }) => {
  const complaintId = route.params?.id;
  const fromOrderId = route.params?.orderId;
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const handleBack = useCallback(() => {
    if (fromOrderId) {
      navigation.navigate("OrderDetails", { orderId: fromOrderId } as any);
    } else {
      navigation.navigate("ComplaintHistory");
    }
  }, [navigation, fromOrderId]);

  useEffect(() => {
    if (!complaintId) {
      setLoading(false);
      setComplaint(null);
      return;
    }

    const fetchDetails = async () => {
      try {
        setLoading(true);
        const response = await complaintService.getComplaintDetails(
          Number(complaintId),
        );
        if (response.data && response.data.status && response.data.data) {
          setComplaint(response.data.data);
        } else {
          setComplaint(null);
        }
      } catch (error) {
        console.log("failed to fetch complaint details: ", error);
        Alert.alert("Error", "Failed to load complaint details.");
        setComplaint(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [complaintId]);

  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        handleBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onHardwareBack,
      );

      return () => subscription.remove();
    }, [handleBack]),
  );

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
        <CustomHeader
          title="View Complaint"
          titleColor="black"
          showBackButton={true}
          navigation={navigation}
          onBackPress={handleBack}
        />
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <LoadingPage message="Loading..." fullScreen={false} />
        </View>
      </View>
    );
  }

  if (!complaint) {
    return (
      <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
        <CustomHeader
          title="View Complaint"
          titleColor="black"
          showBackButton={true}
          navigation={navigation}
          onBackPress={handleBack}
        />
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 28,
          }}
        >
          <Text style={{ fontSize: 12.25, lineHeight: 17.5, color: "#555555" }}>
            Complaint not found.
          </Text>
        </View>
      </View>
    );
  }

  const isClosed = complaint.status === "Closed";
  const hasPhotos = (complaint.images?.length ?? 0) > 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      {/* HEADER */}
      <CustomHeader
        title="View Complaint"
        titleColor="black"
        showBackButton={true}
        navigation={navigation}
        onBackPress={handleBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: 30,
        }}
      >
        {/* COMPLAINT DETAILS CARD */}

        <View
          style={{
            borderWidth: 1,
            borderColor: "#DCE2E8",
            borderRadius: 14,
            paddingHorizontal: 10.5,
            paddingTop: 7,
            paddingBottom: 12.25,
            backgroundColor: "#ffffff",
            marginBottom: 12.25,
          }}
        >
          {/* Complaint ID */}

          <View
            style={{
              paddingHorizontal: 5.25,
              paddingVertical: 7,
              borderBottomWidth: 1,
              borderBottomColor: "#EEF0F2",
            }}
          >
            <Text style={{ fontSize: 13, color: "#676771", marginBottom: 4 }}>
              Complaint ID
            </Text>

            <Text
              style={{
                fontSize: 15.5,
                color: "#000000",
                fontWeight: "700",
                marginBottom: 3.5,
              }}
            >
              {complaint.refId}
            </Text>

            <Text style={{ fontSize: 13, color: "#5A5859" }}>
              Sent : At {formatDateTime(complaint.createdAt)}
            </Text>
          </View>

          {/* Category */}

          <View
            style={{
              paddingHorizontal: 5.25,
              paddingVertical: 7,
              borderBottomWidth: 1,
              borderBottomColor: "#EEF0F2",
            }}
          >
            <Text style={{ fontSize: 13, color: "#676771", marginBottom: 4 }}>
              Category
            </Text>

            <Text
              style={{
                fontSize: 15.5,
                color: "#000000",
                fontWeight: "700",
                marginBottom: 3.5,
              }}
            >
              {complaint.categoryEnglish || "Complaint"}
            </Text>
          </View>

          {/* Description */}

          <View
            style={{
              paddingHorizontal: 5.25,
              paddingVertical: 7,
              ...(hasPhotos
                ? { borderBottomWidth: 1, borderBottomColor: "#EEF0F2" }
                : {}),
            }}
          >
            <Text style={{ fontSize: 13, color: "#676771", marginBottom: 4 }}>
              Description
            </Text>

            <Text
              style={{
                fontSize: 14.5,
                lineHeight: 22,
                color: "#000000",
                fontWeight: "500",
              }}
            >
              {formatComplaintText(complaint.complain)}
            </Text>
          </View>

          {/* Photos (hidden when there are none) */}

          {hasPhotos && (
            <View
              style={{
                paddingHorizontal: 5.25,
                paddingTop: 7,
                paddingBottom: 0,
              }}
            >
              <Text
                style={{ fontSize: 13, color: "#676771", marginBottom: 5 }}
              >
                Photos ({complaint.images?.length})
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingTop: 8,
                }}
              >
                {complaint.images?.map((photo, index) => (
                  <TouchableOpacity
                    key={`${photo.id}-${index}`}
                    activeOpacity={0.9}
                    style={{
                      width: 70,
                      height: 70,
                      borderRadius: 10,
                      overflow: "hidden",
                      marginRight: 10.5,
                    }}
                  >
                    <Image
                      source={{ uri: photo.image }}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View
          style={{
            borderWidth: 1,
            borderColor: "#DCE2E8",
            borderRadius: 14,
            paddingHorizontal: 8.75,
            paddingVertical: 12.25,
            backgroundColor: "#ffffff",
            position: "relative",
          }}
        >
          {/* Connecting line */}

          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 27,
              top: 46,
              bottom: 46,
              width: 1,
              backgroundColor: "#E1E7EE",
              zIndex: 0,
            }}
          />

          {/* COMPLAINT SUBMITTED */}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 64,
              marginBottom: 17.5,
            }}
          >
            <View
              style={{
                width: 35,
                height: 35,
                borderRadius: 9999,
                justifyContent: "center",
                alignItems: "center",
                zIndex: 10,
                backgroundColor: "#000000",
              }}
            >
              <FontAwesome6
                name="paper-plane"
                solid
                size={19}
                color="#FFFFFF"
              />
            </View>

            <View style={{ flex: 1, marginLeft: 8.75, paddingTop: 1 }}>
              <Text
                style={{
                  fontSize: 15,
                  color: "#000000",
                  fontWeight: "700",
                  marginBottom: 3,
                }}
              >
                Complaint Submitted
              </Text>

              <Text style={{ fontSize: 13, color: "#5A5859", lineHeight: 17 }}>
                Your complaint has been submitted.
              </Text>

              <Text
                style={{ fontSize: 12.5, color: "#5A5859", marginTop: 3.5 }}
              >
                At {formatDateTime(complaint.createdAt)}
              </Text>
            </View>
          </View>

          {/* UNDER REVIEW */}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 64,
              marginBottom: 17.5,
            }}
          >
            <View
              style={{
                width: 35,
                height: 35,
                borderRadius: 9999,
                justifyContent: "center",
                alignItems: "center",
                zIndex: 10,
                backgroundColor: "#000000",
              }}
            >
              <Ionicons name="hourglass" size={19} color="#FFFFFF" />
            </View>

            <View style={{ flex: 1, marginLeft: 8.75, paddingTop: 1 }}>
              <Text
                style={{
                  fontSize: 15,
                  color: "#000000",
                  fontWeight: "700",
                  marginBottom: 3,
                }}
              >
                Under Review
              </Text>

              <Text style={{ fontSize: 13, color: "#5A5859", lineHeight: 17 }}>
                We are reviewing your complaint.
              </Text>
            </View>
          </View>

          {/* PENDING RESOLUTION */}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 64,
              marginBottom: 0,
            }}
          >
            <View
              style={{
                width: 35,
                height: 35,
                borderRadius: 9999,
                justifyContent: "center",
                alignItems: "center",
                zIndex: 10,
                backgroundColor: isClosed ? "#000000" : "#F0F1F4",
              }}
            >
              <Ionicons
                name="chatbubble-ellipses"
                size={16}
                color={isClosed ? "#F0F1F4" : "#000000"}
              />
            </View>

            <View style={{ flex: 1, marginLeft: 8.75, paddingTop: 1 }}>
              <Text
                style={{
                  fontSize: 15,
                  color: "#000000",
                  fontWeight: "700",
                  marginBottom: 3,
                }}
              >
                {isClosed ? "Complaint Closed." : "Pending Resolution"}
              </Text>

              <Text style={{ fontSize: 13, color: "#5A5859", lineHeight: 17 }}>
                {isClosed
                  ? "Please view the reply from our team for more details."
                  : "Our team will get back to you soon."}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default ViewComplaint;