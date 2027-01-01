import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  BackHandler,
} from "react-native";
import { Entypo } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { logoutSuccess, updateUserProfile } from "@/store/authSlice";
import { clearCart } from "@/store/cartSlice";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { tokenStorage } from "@/utils/tokenStorage";
import { StackNavigationProp } from "@react-navigation/stack";
import { useFocusEffect } from "@react-navigation/native";
import { RootStackParamList } from "@/types/types";
import ConfirmationModal from "@/component/common/ConfirmationModal";
import WalletInfoPopup from "@/component/common/WalletInfoPopup";
import ProfileMenuItem from "@/component/my-profile/ProfileMenuItemCard";
import WalletSummaryCards from "@/component/my-profile/WalletSummaryCards";
import BottomNavigation from "@/component/common/BottomNavigationBar";
import customerService from "@/services/customer/customer.service";
import authService from "@/services/auth/auth.service";
import { environment } from "@/environment/environment";

const defaultUserIcon = require("@/assets/images/auth/user-vector-icon.webp");

type ProfileNavigationProp = StackNavigationProp<RootStackParamList, "Profile">;

interface ProfileProps {
  navigation: ProfileNavigationProp;
}

const Profile: React.FC<ProfileProps> = ({ navigation }) => {
  const user = useSelector((state: RootState) => state.auth.userProfile);
  const isWholesale = (user?.buyerType || "").toLowerCase() === "wholesale";

  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [isCreditBalanceLoading, setIsCreditBalanceLoading] =
    useState<boolean>(true);
  const [logoutModalVisible, setLogoutModalVisible] = useState<boolean>(false);
  const [imageError, setImageError] = useState<boolean>(false);

  const [allocatedAmount, setAllocatedAmount] = useState<number>(0);
  const [allocatedCount, setAllocatedCount] = useState<number>(0);

  const fetchAllocations = async () => {
    try {
      const data = await customerService.getSubscriptionAllocations();
      setAllocatedAmount(data.reduce((sum, s) => sum + s.remainingAmount, 0));
      setAllocatedCount(data.length);
    } catch (error) {
      console.log("error fetching allocations: ", error);
    }
  };

  // Wallet info popup
  const infoIconRef = useRef<View>(null);
  const [infoAnchor, setInfoAnchor] = useState<{ x: number; y: number } | null>(
    null,
  );

  const openWalletInfo = () => {
    infoIconRef.current?.measureInWindow((x, y, width, height) => {
      setInfoAnchor({ x: x + width / 2, y: y + height });
    });
  };

  useEffect(() => {
    setImageError(false);
  }, [user?.image]);

  const fetchAcccountDetails = async () => {
    try {
      setIsCreditBalanceLoading(true);
      const response = await customerService.getAccountDetails();
      if (response.data && response.data.data) {
        const data = response.data.data;
        const {
          creditBalance,
          image,
          firstName,
          lastName,
          title,
          buyerType,
          email,
          phoneNumber,
          cusId,
        } = data;
        setCreditBalance(Number(creditBalance || 0));

        const updatedProfile = {
          firstName: firstName || user?.firstName || "",
          lastName: lastName || user?.lastName || "",
          title: title || user?.title,
          image: image !== undefined ? image : user?.image,
          buyerType: buyerType || user?.buyerType || "Retail",
          email: email || user?.email || "",
          phoneNumber: phoneNumber || user?.phoneNumber || "",
          cusId: cusId || user?.cusId,
          nic: data.nic || user?.nic,
          docType: data.docType || user?.docType,
          firstTimeUser: user?.firstTimeUser ?? 0,
          id: data.id || user?.id,
          creditBalance: Number(creditBalance || 0),
        };

        dispatch(updateUserProfile(updatedProfile));
        await AsyncStorage.setItem(
          "userProfile",
          JSON.stringify(updatedProfile),
        );
      }
    } catch (error) {
      console.log("error fetching acc details: ", error);
    } finally {
      setIsCreditBalanceLoading(false);
    }
  };

  const handleBackPress = useCallback(() => {
    navigation.navigate("Home");
    return true;
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      fetchAcccountDetails();
      fetchAllocations();

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        handleBackPress,
      );

      return () => {
        subscription.remove();
        setInfoAnchor(null);
      };
    }, [handleBackPress]),
  );

  const handleLogoutPress = () => {
    setLogoutModalVisible(true);
  };

  const confirmLogout = async () => {
    setLogoutModalVisible(false);
    try {
      await authService.logout().catch((err) => {
        console.log("Server logout failed, proceeding with local logout:", err);
      });
    } catch (e) {
      console.log("Logout API call error:", e);
    } finally {
      try {
        await tokenStorage.clearTokens();
        await AsyncStorage.removeItem("userProfile");
        await AsyncStorage.removeItem("userLoginTime");

        dispatch(clearCart());
        dispatch(logoutSuccess());

        navigation.reset({
          index: 0,
          routes: [{ name: "ChooseAuth" }],
        });
      } catch (e) {
        console.error("Logout error:", e);
      }
    }
  };

  const goToRecharge = () => {
    navigation.navigate("RechargeMyWalletScreen", {
      walletBalance: creditBalance,
    });
  };

  const hasValidUserImage =
    !imageError && user?.image && user.image.trim() !== "";

  const titlePrefix = user?.title ? `${user.title}. ` : "";
  const fullName = user
    ? `${titlePrefix}${user.firstName || ""} ${user.lastName || ""}`.trim()
    : "Guest User";

  return (
    <View
      style={{ flex: 1, backgroundColor: "#FFFFFF", paddingTop: 5 }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
      >
        {/* Back button */}
        <TouchableOpacity
          onPress={handleBackPress}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{
            position: "absolute",
            top: 6,
            left: 16,
            zIndex: 10,
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#FFFFFF",
            borderWidth: 1,
            borderColor: "#E5E7EB",
            elevation: 2,
            shadowColor: "#000",
            shadowOpacity: 0.08,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 1 },
          }}
        >
          <Entypo name="chevron-left" size={26} color="black" />
        </TouchableOpacity>

        <View style={{ alignItems: "center",paddingTop :15 }}>
          {/* Profile Image */}
          <View style={{ alignItems: "center" }}>
            <View
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 5,
                elevation: 3,
                marginTop: 6,
              }}
            >
              <Image
                source={
                  hasValidUserImage ? { uri: user.image } : defaultUserIcon
                }
                onError={() => setImageError(true)}
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 55,
                  borderWidth: 4,
                  borderColor: "#F3F4F6",
                  backgroundColor: "#EAEFF5",
                }}
              />
            </View>

            {/* Name */}
            <Text
              style={{
                color: "#000",
                fontSize: 23,
                fontWeight: "800",
                marginTop: 12,
                textAlign: "center",
                maxWidth: "90%",
                paddingHorizontal: 4,
              }}
              numberOfLines={2}
            >
              {fullName}
            </Text>
          </View>
        </View>

        {/* WALLET CARDS */}
        <View style={{ marginTop: 22, marginBottom: 24 }}>
          <WalletSummaryCards
            loading={isCreditBalanceLoading}
            balance={creditBalance}
            allocatedAmount={allocatedAmount}
            allocatedCount={allocatedCount}
            infoIconRef={infoIconRef}
            onInfoPress={openWalletInfo}
            onAllocatedPress={() =>
              navigation.navigate("AllocatedSubscriptionOrderScreen")
            }
          />

          {!isCreditBalanceLoading && creditBalance < 0 && (
            <>
              <Text
                style={{
                  textAlign: "center",
                  paddingHorizontal: 20,
                  marginTop: 12,
                  fontSize: 13,
                }}
              >
                You won’t be able to place a new order until the negative
                balance is cleared. This balance occurred due to a previous
                return order. Once the outstanding amount is paid, you’ll be
                able to place orders again. Thank you for your understanding!
              </Text>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={goToRecharge}
                style={{
                  marginTop: 12,
                  paddingVertical: 12,
                  borderRadius: 30,
                  backgroundColor: "#FF383C",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{ color: "#FFF", fontSize: 17, fontWeight: "700" }}
                >
                  Clear the negative balance
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* MENU */}
        <View>
          {/* My Account */}
          <ProfileMenuItem
            icon="thumbs-up"
            title="My Account"
            onPress={() => {
              navigation.navigate("MyAccount");
            }}
          />

          {/* Recharge Wallet */}
          <ProfileMenuItem
            icon="wallet"
            title="Recharge Ready-to-Use Wallet"
            onPress={goToRecharge}
          />

          {/* Update Password */}
          <ProfileMenuItem
            icon="lock"
            title="Update My Password"
            onPress={() => {
              navigation.navigate("UpdatePassword", { redirectTo: "Profile" });
            }}
          />

          {/* Package Preferences - Retail Only */}
          {!isWholesale && (
            <ProfileMenuItem
              icon="thumbs-up"
              title="My Package Preferences"
              onPress={() => {
                navigation.navigate("ExcludeListSummery", {
                  customerId: user?.id || 1002,
                  name:
                    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
                    undefined,
                  title: user?.title || undefined,
                  phoneNumber: user?.phoneNumber || undefined,
                  cusId: user?.cusId || undefined,
                  fromAccount: true,
                });
              }}
            />
          )}

          {/* Saved Addresses */}
          <ProfileMenuItem
            icon="house"
            title="My Saved Addresses"
            onPress={() => {
              navigation.navigate("SavedAddresses");
            }}
          />

          {/* Saved Cards */}
          <ProfileMenuItem
            icon="credit-card"
            title="Saved Credit / Debit Card"
            onPress={() => {
              navigation.navigate("SavedCards");
            }}
          />

          {/* Complaint */}
          <ProfileMenuItem
            icon="headset"
            title="Report a Complaint"
            onPress={() => {
              navigation.navigate("ComplaintHistory");
            }}
          />

          {/* Logout */}
          <ProfileMenuItem
            icon="right-from-bracket"
            title="Logout"
            danger={true}
            onPress={handleLogoutPress}
          />

          {/* Developer Mode (Shown only when environment.isDeveloper is true) */}
          {environment.isDeveloper && (
            <ProfileMenuItem
              icon="code-working"
              title="DEVELOPER MODE"
              onPress={() => {
                navigation.navigate("Developer");
              }}
            />
          )}
        </View>
      </ScrollView>

      {/* Wallet Info Popup */}
      <WalletInfoPopup anchor={infoAnchor} onClose={() => setInfoAnchor(null)} />

      {/* Reusable Confirmation Modal for Logout */}
      <ConfirmationModal
        visible={logoutModalVisible}
        title="Confirm Logout"
        message="Are you sure you want to log out?"
        confirmLabel="Logout"
        cancelLabel="Cancel"
        iconName="log-out-outline"
        onConfirm={confirmLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

      {/* Floating Bottom Navigation Bar */}
      <BottomNavigation activeScreen="Profile" navigation={navigation} />
    </View>
  );
};

export default Profile;