import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  StatusBar,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "@/types/types";
import CustomHeader from "@/component/common/CustomHeader";
import { Ionicons, FontAwesome } from "@expo/vector-icons";

type PrivacyPolicyNavigationProp = StackNavigationProp<
  RootStackParamList,
  "PrivacyPolicy"
>;

interface PrivacyPolicyProps {
  navigation: PrivacyPolicyNavigationProp;
}

/*
 * NOTE: NativeWind on mobile uses 1rem = 14px (not 16px).
 * Values below are the exact numbers NativeWind produced from the
 * original Tailwind classes, so the UI size stays identical.
 * (leading-relaxed = 1.625 x font size)
 */

const PrivacyPolicyScreen: React.FC<PrivacyPolicyProps> = ({ navigation }) => {
  const handleEmailPress = () => {
    Linking.openURL("mailto:info@polygon.lk");
  };

  const handlePhonePress = () => {
    Linking.openURL("tel:0114313433");
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <CustomHeader
        title="Privacy Policy"
        titleColor="black"
        showBackButton={true}
        navigation={navigation}
        backgroundColor="#FFFFFF"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: "#FFFFFF" }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 40,
          paddingTop: 8,
        }}
      >
        {/* Top Header Card */}
        <View
          style={{
            backgroundColor: "#F2F6FF",
            borderRadius: 24,
            padding: 20,
            marginBottom: 20,
          }}
        >
          <Text style={{
            fontSize: 21,
            lineHeight: 28,
            fontWeight: "900",
            color: "#000000",
            marginBottom: 10.5,
          }}>
            Privacy Policy for Polygon
          </Text>

          <View style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 7,
            marginBottom: 14,
          }}>
            <View style={{
              backgroundColor: "#ffffff",
              borderRadius: 9999,
              paddingHorizontal: 10.5,
              paddingVertical: 5.25,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#E2E8F0",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            }}>
              <Ionicons name="calendar-outline" size={14} color="#5A5859" />
              <Text style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#5A5859",
                fontWeight: "500",
                marginLeft: 5.25,
              }}>
                Effective Date : September 22, 2026
              </Text>
            </View>

            <View style={{
              backgroundColor: "#ffffff",
              borderRadius: 9999,
              paddingHorizontal: 10.5,
              paddingVertical: 5.25,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#E2E8F0",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            }}>
              <Ionicons name="calendar-outline" size={14} color="#5A5859" />
              <Text style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#5A5859",
                fontWeight: "500",
                marginLeft: 5.25,
              }}>
                Last Updated : September 22, 2026
              </Text>
            </View>
          </View>

          <Text style={{
            fontSize: 10.5,
            lineHeight: 17.0625,
            color: "#334155",
            marginBottom: 10.5,
          }}>
            <Text style={{
              fontWeight: "700",
              color: "#000000",
            }}>
              Polygon Holdings PVT Ltd (“we,” “our,” or “us”)
            </Text>{" "}
            operates the Polygon mobile application (the “App”). We are committed
            to protecting your privacy. This Privacy Policy explains how we
            collect, use, disclose, and safeguard your information when you use
            our App.
          </Text>

          <Text style={{
            fontSize: 10.5,
            lineHeight: 17.0625,
            color: "#334155",
          }}>
            Please read this Privacy Policy carefully. By downloading, accessing,
            or using the App, you agree to the collection and use of information
            in accordance with this policy.
          </Text>
        </View>

        {/* Main White Box (Contains Sections 01 through 09) */}
        <View
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 24,
            padding: 20,
            marginBottom: 20,
          }}
        >
          {/* 01: Information We Collect */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>01</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Information We Collect
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
              marginBottom: 14,
            }}>
              We collect several types of information to provide and improve our
              services to you, specifically to facilitate the ordering and delivery
              of fresh fruits, vegetables, and curated packages.
            </Text>

            {/* Sub-section A */}
            <View style={{
              backgroundColor: "#F2F6FF",
              borderRadius: 20,
              padding: 16,
              marginBottom: 16,
            }}>
              <Text style={{
                fontSize: 12.25,
                lineHeight: 17.5,
                fontWeight: "700",
                color: "#000000",
                marginBottom: 10.5,
              }}>
                A. Personal Data Provided by You
              </Text>

              {/* Account Information */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Account Information
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  When you register, we collect your name, mobile number, and email
                  address.
                </Text>
              </View>

              {/* Profile Data */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Profile Data
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We may collect your profile picture and package preferences.
                </Text>
              </View>

              {/* Address & Location Data */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Address & Location Data
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We collect your selected city and specific delivery addresses.
                </Text>
              </View>

              {/* Please Note Callout (2-column: icon on left, text aligned on right) */}
              <View style={{
                backgroundColor: "#E8F8EE",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#C6F0D4",
                flexDirection: "row",
                alignItems: "flex-start",
              }}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color="#166534"
                  style={{ marginTop: 1 }}
                />
                <View style={{
                  flex: 1,
                  marginLeft: 8.75,
                }}>
                  <Text style={{
                    fontSize: 10.5,
                    lineHeight: 14,
                    fontWeight: "700",
                    color: "#166534",
                    marginBottom: 3.5,
                  }}>
                    Please Note :
                  </Text>
                  <Text style={{
                    fontSize: 10.5,
                    lineHeight: 17.0625,
                    color: "#166534",
                  }}>
                    As stated inside the App: You must carefully select your
                    current city,{" "}
                    <Text style={{
                      fontWeight: "700",
                    }}>
                      as you will not be able to change it until after your first
                      successful delivery.
                    </Text>
                  </Text>
                </View>
              </View>

              {/* Transaction Data */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Transaction Data
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  Details about the products you purchase, your cart contents (Ala
                  Carte items, Packages), and order history.
                </Text>
              </View>

              {/* Payment Information */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Payment Information
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  If you choose to pay via credit card, your payment details are
                  processed by our secure third-party payment gateways. We do not
                  store your full credit card details on our servers. If you choose
                  Cash on Delivery (COD), we record the transaction amount and
                  delivery status.
                </Text>
              </View>
            </View>

            {/* Sub-section B */}
            <View style={{
              backgroundColor: "#F2F6FF",
              borderRadius: 20,
              padding: 16,
            }}>
              <Text style={{
                fontSize: 12.25,
                lineHeight: 17.5,
                fontWeight: "700",
                color: "#000000",
                marginBottom: 10.5,
              }}>
                B. Automatically Collected Data
              </Text>

              {/* Device Information */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Device Information
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We may collect information about your mobile device, including the
                  hardware model, operating system version, and unique device
                  identifiers.
                </Text>
              </View>

              {/* Usage Data */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Usage Data
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  Information on how you interact with the App, such as which
                  categories you browse (Veggies, Fruits, Cereal), search queries,
                  and notification interactions.
                </Text>
              </View>
            </View>
          </View>

          {/* 02: How We Use Your Information */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>02</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                How We Use Your Information
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
              marginBottom: 14,
            }}>
              We use the collected information for various purposes, including to:
            </Text>

            <View style={{
              backgroundColor: "#F2F6FF",
              borderRadius: 20,
              padding: 16,
            }}>
              {/* 1 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Process and Fulfill Orders
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  To process your purchases, manage your 'My Cart,' and facilitate
                  either Pickup from Centre or Delivery to your Location.
                </Text>
              </View>

              {/* 2 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Manage Your Account
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  To manage your profile, update passwords, track your Polygon Wallet, and manage saved addresses.
                </Text>
              </View>

              {/* 3 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Communicate with You
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  To send you order updates, OTPs, and notifications regarding order
                  processing, delivery status, and 'Action Required' alerts for
                  package finalization.
                </Text>
              </View>

              {/* 4 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Improve Our Services
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  To understand how users interact with the App so we can enhance
                  our product offerings, pricing, and user experience.
                </Text>
              </View>

              {/* 5 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Security
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  To verify your identity, prevent fraud, and ensure the security of
                  our App (e.g., enforcing strong password creation).
                </Text>
              </View>
            </View>
          </View>

          {/* 03: Disclosure of Your Information */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>03</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Disclosure of Your Information
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
              marginBottom: 14,
            }}>
              We do not sell your personal data. We may share your information in
              the following situations:
            </Text>

            <View style={{
              backgroundColor: "#F2F6FF",
              borderRadius: 20,
              padding: 16,
            }}>
              {/* 1 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Service Providers
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We share your delivery address and contact number with our delivery
                  drivers to fulfill your order.
                </Text>
              </View>

              {/* 2 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Payment Processors
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We share necessary transaction data with credit card processing
                  partners to complete your purchase.
                </Text>
              </View>

              {/* 3 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Legal Requirements
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  We may disclose your information if required to do so by law or
                  in response to valid requests by public authorities.
                </Text>
              </View>
            </View>
          </View>

          {/* 04: Location Data */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>04</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Location Data
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
            }}>
              Polygon requires access to your location to determine if you are
              within our delivery zones and to provide accurate delivery
              estimates. You can enable or disable location services at any time
              through your mobile device settings. However, disabling location
              services may prevent you from using certain features, such as
              selecting your delivery city or receiving deliveries.
            </Text>
          </View>

          {/* 05: Security of Your Data */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>05</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Security of Your Data
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
            }}>
              We use administrative, technical, and physical security measures to
              protect your personal information. We require strong passwords (a
              mix of letters, numbers, and symbols) and store your data on secure
              servers. While we strive to protect your data, no method of
              transmission over the internet is 100% secure.
            </Text>
          </View>

          {/* 06: Your Rights and Choices */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>06</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Your Rights and Choices
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
              marginBottom: 14,
            }}>
              Depending on your location, you may have the following rights
              regarding your personal data:
            </Text>

            <View style={{
              backgroundColor: "#F2F6FF",
              borderRadius: 20,
              padding: 16,
            }}>
              {/* 1 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Access and Update
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  You can review and update your personal information (including
                  password and saved addresses) directly through the 'My Account'
                  section of the App.
                </Text>
              </View>

              {/* 2 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                marginBottom: 8.75,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Delete Account
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  You may request the deletion of your account and personal data by
                  contacting us. Please note that we may retain certain
                  transaction records as required by law.
                </Text>
              </View>

              {/* 3 */}
              <View style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: "#E8EEF8",
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#000000",
                  marginBottom: 3.5,
                }}>
                  Notifications
                </Text>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 17.0625,
                  color: "#5A5859",
                }}>
                  You can manage your alert preferences via your device's
                  notification settings.
                </Text>
              </View>
            </View>
          </View>

          {/* 07: Children's Privacy */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>07</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Children's Privacy
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
            }}>
              Our App is not intended for use by children under the age of 13 (or
              16 in certain jurisdictions). We do not knowingly collect
              personally identifiable information from children. If we discover
              that a child has provided us with personal information, we will
              delete it immediately.
            </Text>
          </View>

          {/* 08: Changes to This Privacy Policy */}
          <View style={{
            marginBottom: 21,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>08</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Changes to This Privacy Policy
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
            }}>
              We may update our Privacy Policy from time to time to reflect changes
              in our practices or for other operational, legal, or regulatory
              reasons. We will notify you of any changes by posting the new
              Privacy Policy on this page and updating the 'Last Updated' date.
            </Text>
          </View>

          {/* 09: Contact Us */}
          <View>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8.75,
            }}>
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 10.5,
                backgroundColor: "#E8F8EE",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 10.5,
              }}>
                <Text style={{
                  fontSize: 10.5,
                  lineHeight: 14,
                  fontWeight: "700",
                  color: "#16A34A",
                }}>09</Text>
              </View>
              <Text style={{
                fontSize: 15.75,
                lineHeight: 24.5,
                fontWeight: "700",
                color: "#000000",
                flex: 1,
              }}>
                Contact Us
              </Text>
            </View>

            <Text style={{
              fontSize: 10.5,
              lineHeight: 17.0625,
              color: "#5A5859",
            }}>
              If you have any questions or concerns about this Privacy Policy or
              our data practices, please contact us at:
            </Text>
          </View>
        </View>

        {/* Contact Action Buttons & Office */}
        <View style={{
          marginBottom: 21,
        }}>
          <View style={{
            flexDirection: "row",
            alignItems: "center",
          }}>
            {/* Email Button */}
            <TouchableOpacity
              onPress={handleEmailPress}
              activeOpacity={0.8}
              style={{
                borderRadius: 14,
                flex: 1,
                paddingVertical: 12.25,
                paddingHorizontal: 10.5,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#000000",
                marginRight: 7,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 2,
                elevation: 1,
              }}
            >
              <Ionicons name="mail-outline" size={16} color="white" />
              <Text style={{
                fontWeight: "600",
                fontSize: 10.5,
                lineHeight: 14,
                marginLeft: 7,
                color: "#ffffff",
              }}>
                info@polygon.lk
              </Text>
            </TouchableOpacity>

            {/* Phone Button */}
            <TouchableOpacity
              onPress={handlePhonePress}
              activeOpacity={0.8}
              style={{
                borderRadius: 14,
                flex: 1,
                paddingVertical: 12.25,
                paddingHorizontal: 10.5,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#ffffff",
                borderWidth: 1,
                borderColor: "#E4EBF2",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 2,
                elevation: 1,
              }}
            >
              <Ionicons name="call-outline" size={16} color="black" />
              <Text style={{
                fontWeight: "600",
                fontSize: 10.5,
                lineHeight: 14,
                marginLeft: 7,
                color: "#000000",
              }}>
                011 431 3433
              </Text>
            </TouchableOpacity>
          </View>

          {/* Physical Office Card */}
          <View style={{
            backgroundColor: "#ffffff",
            borderWidth: 1,
            borderColor: "#E4EBF2",
            borderRadius: 14,
            padding: 14,
            flexDirection: "row",
            alignItems: "flex-start",
            marginTop: 10.5,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
          }}>
            <FontAwesome name="building" size={20} color="black" style={{ marginTop: 2 }} />
            <View style={{
              flex: 1,
              marginLeft: 10.5,
            }}>
              <Text style={{
                fontSize: 10.5,
                lineHeight: 14,
                color: "#777A7D",
                fontWeight: "500",
              }}>
                Physical Office
              </Text>
              <Text style={{
                fontSize: 10.5,
                lineHeight: 17.0625,
                color: "#000000",
                fontWeight: "500",
                marginTop: 1.75,
              }}>
                No. 46/42, Nawam Mawatha, Colombo 02, Sri Lanka
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyScreen;