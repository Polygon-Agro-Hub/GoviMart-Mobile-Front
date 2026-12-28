import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  BackHandler,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { useFocusEffect } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import LoadingPage from "@/component/common/LoadingPage";
import complaintService from "@/services/complaint/complaint.service";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import NoDataFound from "@/component/common/NoDataFound";
import AddButton from "@/component/common/AddButton";
import ComplaintReply from "@/component/complaint/ComplaintReply";

type ComplaintHistoryNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ComplaintHistory"
>;

interface ComplaintHistoryProps {
  navigation: ComplaintHistoryNavigationProp;
}

interface Complaint {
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
  userId: number;
}

/*
 * NOTE: NativeWind on mobile uses 1rem = 14px (not 16px).
 * Values below are the exact numbers NativeWind produced from the
 * original className tags (arbitrary px values like [25px] stay as-is),
 * so the UI size stays identical.
 */

const ComplaintHistory: React.FC<ComplaintHistoryProps> = ({ navigation }) => {
  const user = useSelector((state: RootState) => state.auth.userProfile);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchComplaints = async (isManualRefresh = false) => {
    try {
      if (!isManualRefresh) {
        setLoading(true);
      }
      const response = await complaintService.getMyComplaints();
      if (response.data && response.data.status && response.data.data) {
        setComplaints(response.data.data);
      } else {
        setComplaints([]);
      }
    } catch (error) {
      console.log("failed to fetch complaints: ", error);
      setComplaints([]);
    } finally {
      if (!isManualRefresh) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchComplaints(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchComplaints(false);
    }, []),
  );

  const handleView = (id: number) => {
    navigation.navigate("ViewComplaint", { id });
  };

  const handleReply = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setModalVisible(true);
  };

  const handleAddComplaint = () => {
    navigation.navigate("ReportComplaint");
  };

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

  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        navigation.navigate("Profile");
        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onHardwareBack,
      );

      return () => subscription.remove();
    }, [navigation]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <CustomHeader
        title="Complaint History"
        titleColor="black"
        showBackButton={true}
        navigation={navigation}
        onBackPress={() => navigation.navigate("Profile")}
      />

      {loading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <LoadingPage message="Loading Complaints..." fullScreen={false} />
        </View>
      ) : complaints.length === 0 ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 24,
            paddingBottom: 60,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#FF9114"]}
              tintColor="#FF9114"
            />
          }
        >
          <NoDataFound
            message="No Complaint Found"
            containerStyle={{
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
              paddingVertical: 0,
            }}
          />
        </ScrollView>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 18,
            paddingBottom: 30,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#FF9114"]}
              tintColor="#FF9114"
            />
          }
        >
          {complaints.map((complaint) => (
            <View
              key={complaint.id}
              style={{
                width: "100%",
                minHeight: 132,
                borderWidth: 1,
                borderColor: "#DCE2E8",
                borderRadius: 19,
                padding: 14,
                marginBottom: 14,
                backgroundColor: "#ffffff",
              }}
            >
              {/* Complaint ID */}
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: "#111111",
                  marginBottom: 6,
                }}
              >
                #{complaint.refId}
              </Text>

              {/* Category */}
              <Text
                style={{
                  fontSize: 15.5,
                  fontWeight: "700",
                  color: "#111111",
                  marginBottom: 8.75,
                }}
              >
                {complaint.categoryEnglish}
              </Text>

              {/* Sent Date */}
              <Text
                style={{
                  fontSize: 13,
                  color: "#666666",
                  marginBottom: 8.75,
                }}
              >
                Sent : At {formatDateTime(complaint.createdAt)}
              </Text>

              {/* Bottom Actions */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 7,
                }}
              >
                {/* Status */}
                {!(complaint.status === "Closed") ? (
                  <View
                    style={{
                      height: 25,
                      paddingHorizontal: 7,
                      borderRadius: 5,
                      backgroundColor: "#F4F4F4",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 3.5,
                    }}
                  >
                    <Ionicons name="hourglass" size={12} color="#111" />
                    <Text style={{ fontSize: 12, color: "#333333" }}>
                      Waiting..
                    </Text>
                  </View>
                ) : (
                  <View
                    style={{
                      height: 25,
                      paddingHorizontal: 7,
                      borderRadius: 5,
                      backgroundColor: "#E3FFEA",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 3.5,
                      marginRight: 5.25,
                    }}
                  >
                    <Ionicons name="checkmark-circle" size={13} color="#000" />
                    <Text style={{ fontSize: 12, color: "#111111" }}>
                      Closed
                    </Text>
                  </View>
                )}

                {/* View Complaint */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleView(complaint.id)}
                  style={{
                    height: 25,
                    paddingHorizontal: 9,
                    borderRadius: 5,
                    backgroundColor: "#000000",
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 6,
                    elevation: 3,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#ffffff",
                      fontWeight: "600",
                    }}
                  >
                    View Complaint
                  </Text>
                </TouchableOpacity>

                {/* View Reply */}
                <TouchableOpacity
                  activeOpacity={complaint.reply ? 0.8 : 1}
                  disabled={!complaint.reply}
                  onPress={() => handleReply(complaint)}
                  style={{
                    height: 25,
                    paddingHorizontal: 9,
                    borderRadius: 5,
                    backgroundColor: complaint.reply ? "#000000" : "#9EADB5",
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 6,
                    elevation: complaint.reply ? 3 : 0,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#ffffff",
                      fontWeight: "600",
                    }}
                  >
                    View Reply
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Floating Add Button */}
      {!loading && <AddButton onPress={handleAddComplaint} />}

      <ComplaintReply
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        reply={selectedComplaint?.reply}
        replyTime={selectedComplaint?.replyTime}
      />
    </View>
  );
};

export default ComplaintHistory;