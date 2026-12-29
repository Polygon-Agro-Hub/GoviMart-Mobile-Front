import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  StyleSheet,
  Pressable,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CustomHeader from "@/component/common/CustomHeader";
import { AddOnPack } from "@/component/my-cart/AddOnPacksSection";
import {
  PackageItemInfoModal,
  usePackageItemInfo,
} from "@/component/package/PackageItemInfoModal";
import productService from "@/services/product/product.service";
import { RootStackParamList } from "@/types/types";

type NavigationProp = StackNavigationProp<
  RootStackParamList,
  "SubuscriptionCart"
>;
type ScreenRouteProp = RouteProp<RootStackParamList, "SubuscriptionCart">;

interface Props {
  navigation: NavigationProp;
  route: ScreenRouteProp;
}

const money = (value: number) =>
  (Number(value) || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const SubuscriptionCart: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const orderContext = route.params?.orderContext;
  const mainPackage = orderContext?.packages?.[0];
  const plan = orderContext?.subscriptionPlan;
  const weeks = plan?.weeks || 12;
  const mainPricePerWeek = Number(
    plan?.pricePerWeek ?? mainPackage?.price ?? 0,
  );
  const mainTotal = Math.round(mainPricePerWeek * weeks * 100) / 100;
  const mainTotalItems = Number(mainPackage?.totalItems ?? 0);

  const [addOns, setAddOns] = useState<AddOnPack[]>([]);
  const [loadingAddOns, setLoadingAddOns] = useState<boolean>(
    Boolean(mainPackage?.id),
  );
  const [addedIds, setAddedIds] = useState<number[]>(
    Array.isArray(orderContext?.addOnPackageIds)
      ? orderContext.addOnPackageIds.map((id) => Number(id))
      : [],
  );
  const [openDetailId, setOpenDetailId] = useState<number | null>(null);
  const iconRefs = useRef<Record<string, View | null>>({});
  const { infoPopup, openInfoForElement, closeInfoPopup } = usePackageItemInfo();

  useEffect(() => {
    let active = true;
    const packageId = Number(mainPackage?.id);

    if (!Number.isInteger(packageId) || packageId <= 0) {
      setAddOns([]);
      setLoadingAddOns(false);
      return;
    }

    const fetchAddOns = async () => {
      setLoadingAddOns(true);
      try {
        const res = await productService.getPackageAddons(packageId);
        const list = Array.isArray(res?.data?.addOnPacks)
          ? res.data.addOnPacks
          : [];
        if (active) {
          setAddOns(list);
          setAddedIds((prev) =>
            prev.filter((id) => list.some((p: AddOnPack) => Number(p.id) === id)),
          );
        }
      } catch (err) {
        console.error("Failed to fetch subscription add-ons:", err);
        if (active) setAddOns([]);
      } finally {
        if (active) setLoadingAddOns(false);
      }
    };

    fetchAddOns();
    return () => {
      active = false;
    };
  }, [mainPackage?.id]);

  const addedList = useMemo(
    () => addOns.filter((pack) => addedIds.includes(Number(pack.id))),
    [addOns, addedIds],
  );

  const addOnsWeeklyTotal = useMemo(
    () =>
      Math.round(
        addedList.reduce((sum, pack) => sum + (Number(pack.price) || 0), 0) *
          100,
      ) / 100,
    [addedList],
  );

  const addOnTotal = Math.round(addOnsWeeklyTotal * weeks * 100) / 100;
  const totalAddOnSavings = useMemo(
    () =>
      Math.round(
        addedList.reduce(
          (sum, pack) => sum + Math.max(0, Number(pack.savings) || 0),
          0,
        ) * 100,
      ) / 100,
    [addedList],
  );
  const combinedWeeklyPrice =
    Math.round((mainPricePerWeek + addOnsWeeklyTotal) * 100) / 100;
  const grandTotal = Math.round((mainTotal + addOnTotal) * 100) / 100;

  const openPack = useMemo(
    () => addOns.find((pack) => Number(pack.id) === openDetailId) || null,
    [addOns, openDetailId],
  );

  const handleAdd = (addOnId: number) => {
    const id = Number(addOnId);
    setAddedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRemove = (addOnId: number) => {
    const id = Number(addOnId);
    setAddedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleCheckout = () => {
    if (!mainPackage) return;

    navigation.navigate("CheckoutScreen", {
      orderContext: {
        ...orderContext,
        packageTotal: grandTotal,
        productTotal: 0,
        discount: 0,
        grandTotal,
        deliveryCharge: 0,
        addOnPackageIds: addedList.map((pack) => Number(pack.id)),
        subscriptionPlan: plan
          ? {
              ...plan,
              pricePerWeek: combinedWeeklyPrice,
            }
          : undefined,
        packages: [
          mainPackage,
          ...addedList.map((pack) => ({
            id: pack.id,
            name: pack.name,
            image: pack.image,
            price: Number(pack.price) || 0,
            quantity: 1,
            totalItems:
              pack.totalItems ??
              (Array.isArray(pack.items)
                ? pack.items.reduce((s, i) => s + (Number(i.count) || 0), 0)
                : 0),
            packageType: pack.packageType || "Recurring",
            endDate: pack.endDate || null,
            useOfPack: "Add-on",
          })),
        ],
      },
    });
  };

  const headerTitle =
    addedList.length > 0 ? "Add-On Packages" : "My Packages";

  if (!mainPackage) {
    return (
      <View style={styles.root}>
        <CustomHeader
          title="My Packages"
          titleColor="#000000"
          backgroundColor="#FFFFFF"
          showBackButton={true}
          navigation={navigation}
        />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No subscription package selected.</Text>
          <TouchableOpacity
            style={styles.checkoutButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <Text style={styles.checkoutButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <CustomHeader
        title={headerTitle}
        titleColor="#000000"
        backgroundColor="#FFFFFF"
        showBackButton={true}
        navigation={navigation}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Package section header */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Main Package</Text>
          <TouchableOpacity
            style={styles.changeButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="sync" size={14} color="#FF9114" />
            <Text style={styles.changeButtonText}>Change Subscription</Text>
          </TouchableOpacity>
        </View>

        {/* Main Package Card */}
        <View style={styles.mainCard}>
          <View style={styles.mainCardTop}>
            {mainPackage.image ? (
              <Image
                source={{ uri: mainPackage.image }}
                style={styles.mainImage}
              />
            ) : (
              <View style={[styles.mainImage, styles.imagePlaceholder]}>
                <Ionicons name="cube-outline" size={24} color="#94A3B8" />
              </View>
            )}

            <View style={styles.mainInfo}>
              <Text style={styles.mainName} numberOfLines={2}>
                {mainPackage.name}
              </Text>
              <Text style={styles.mainPrice}>
                Rs. {money(mainPricePerWeek)} x {weeks}
              </Text>
            </View>
          </View>

          <View style={styles.mainDivider} />

          <Text style={styles.totalItemsText}>
            Total Items : {String(mainTotalItems).padStart(2, "0")}
          </Text>
        </View>

        {/* Add-On Section */}
        {loadingAddOns ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color="#FF9114" />
          </View>
        ) : addOns.length > 0 ? (
          <View style={styles.addOnSection}>
            <Text style={styles.addOnPrompt}>
              Would you like to include an optional add-on pack with your
              subscription?
            </Text>

            <View style={styles.addOnGrid}>
              {addOns.map((pack) => {
                const isAdded = addedIds.includes(Number(pack.id));
                const savings = Number(pack.savings) || 0;
                return (
                  <View key={pack.id} style={styles.addOnCard}>
                    {savings > 0 && (
                      <View style={styles.savesBadge}>
                        <Ionicons
                          name="pricetag-outline"
                          size={11}
                          color="#FFFFFF"
                        />
                        <Text style={styles.savesBadgeText}>
                          Saves Rs. {money(savings)}
                        </Text>
                      </View>
                    )}
                    <View style={styles.addOnCardHeader}>
                      {pack.image ? (
                        <Image
                          source={{ uri: pack.image }}
                          style={styles.addOnImage}
                        />
                      ) : (
                        <View
                          style={[styles.addOnImage, styles.imagePlaceholder]}
                        >
                          <Ionicons
                            name="cube-outline"
                            size={20}
                            color="#94A3B8"
                          />
                        </View>
                      )}

                      <Text style={styles.addOnName} numberOfLines={2}>
                        {pack.name}
                      </Text>

                      <TouchableOpacity
                        onPress={() => setOpenDetailId(Number(pack.id))}
                        hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}
                      >
                        <Text style={styles.detailsLink}>Details</Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.addOnPrice}>
                      Rs. {money(pack.price)}
                      <Text style={styles.perPackText}> / per pack</Text>
                    </Text>

                    {Array.isArray(pack.items) &&
                      pack.items.map((item, idx) => {
                        const refKey = `${pack.id}-${idx}`;
                        return (
                          <View
                            key={`${pack.id}-${item.name}-${idx}`}
                            style={styles.addOnItemRow}
                          >
                            <Text style={styles.addOnItemName} numberOfLines={1}>
                              {item.name}
                            </Text>
                            <Text style={styles.addOnItemCount}>
                              {String(item.count).padStart(2, "0")}
                            </Text>
                            <View
                              ref={(el) => {
                                iconRefs.current[refKey] = el;
                              }}
                              collapsable={false}
                            >
                              <TouchableOpacity
                                onPress={() =>
                                  openInfoForElement(
                                    iconRefs.current[refKey],
                                    item.name,
                                    item.productTypeId,
                                  )
                                }
                                accessibilityLabel={`Info about ${item.name}`}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Ionicons
                                  name="information-circle"
                                  size={16}
                                  color="#000000"
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}

                    <View style={styles.cardActionWrap}>
                      {isAdded ? (
                        <View style={styles.addedRow}>
                          <View style={styles.addedPill}>
                            <Ionicons
                              name="checkmark-circle"
                              size={16}
                              color="#047857"
                            />
                            <Text style={styles.addedPillText}>Added</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleRemove(pack.id)}
                            accessibilityLabel={`Remove ${pack.name}`}
                            style={styles.trashButton}
                            activeOpacity={0.75}
                          >
                            <Ionicons name="trash" size={16} color="#F43F5E" />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => handleAdd(pack.id)}
                          style={styles.addButton}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.addButtonText}>
                            Add to the Cart
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            {totalAddOnSavings > 0 && (
              <View style={styles.congratsBanner}>
                <Text style={styles.congratsTitle}>Congratulations!</Text>
                <Text style={styles.congratsBody}>
                  You&apos;ve saved Rs. {money(totalAddOnSavings)} compared to
                  the average market price by purchasing our add-on packages.
                  Enjoy more value for less!
                </Text>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Summary & CTA */}
      <View
        style={[
          styles.summaryContainer,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Main Packages</Text>
          <Text style={styles.summaryTotalValue}>Rs. {money(mainTotal)}</Text>
        </View>
        <View style={styles.summarySubRow}>
          <Text style={styles.summarySubLabel} numberOfLines={1}>
            {mainPackage.name || plan?.title}
          </Text>
          <Text style={styles.summarySubValue}>
            Rs. {money(mainPricePerWeek)} x {weeks}
          </Text>
        </View>

        {addedList.length > 0 && (
          <>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Add-On Packages</Text>
              <Text style={styles.summaryTotalValue}>
                Rs. {money(addOnTotal)}
              </Text>
            </View>
            {addedList.map((pack) => (
              <View key={`summary-${pack.id}`} style={styles.summarySubRow}>
                <Text style={styles.summarySubLabel} numberOfLines={1}>
                  {pack.name}
                </Text>
                <Text style={styles.summarySubValue}>
                  Rs. {money(pack.price)} x {weeks}
                </Text>
              </View>
            ))}
          </>
        )}

        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={handleCheckout}
          activeOpacity={0.85}
        >
          <Text style={styles.checkoutButtonText}>
            Go to Checkout (Rs. {money(grandTotal)})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Details Modal */}
      <Modal
        visible={Boolean(openPack)}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenDetailId(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setOpenDetailId(null)}
        >
          <Pressable
            style={styles.detailPopover}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.popoverHeader}>
              <Text style={styles.popoverTitle}>{openPack?.name}</Text>
              <TouchableOpacity
                onPress={() => setOpenDetailId(null)}
                accessibilityLabel="Close details"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.popoverBody}>
              {openPack?.description || "No description available."}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
      <PackageItemInfoModal infoPopup={infoPopup} onClose={closeInfoPopup} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  emptyText: {
    fontSize: 15,
    color: "#64748B",
    marginBottom: 16,
    textAlign: "center",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  changeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  changeButtonText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#FF9114",
  },
  mainCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FF9114",
    borderRadius: 16,
    padding: 14,
  },
  mainCardTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  mainImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 14,
  },
  imagePlaceholder: {
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  mainInfo: {
    flex: 1,
  },
  mainName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  mainPrice: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#111827",
  },
  mainDivider: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E5E7EB",
    marginTop: 12,
    marginBottom: 10,
  },
  totalItemsText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#475569",
  },
  loaderWrap: {
    paddingVertical: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  addOnSection: {
    marginTop: 18,
  },
  congratsBanner: {
    marginTop: 14,
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  congratsTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#10B981",
    marginBottom: 4,
  },
  congratsBody: {
    fontSize: 11.5,
    lineHeight: 16,
    color: "#10B981",
  },
  addOnPrompt: {
    fontSize: 13,
    lineHeight: 19,
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  addOnGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  addOnCard: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 10,
    overflow: "hidden",
  },
  savesBadge: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#14805A",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomRightRadius: 12,
  },
  savesBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  addOnCardHeader: {
    alignItems: "center",
    marginTop: 14,
  },
  addOnImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  addOnName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginTop: 8,
  },
  detailsLink: {
    fontSize: 12,
    color: "#FF9114",
    textDecorationLine: "underline",
    marginTop: 3,
  },
  addOnPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginTop: 10,
    marginBottom: 6,
  },
  perPackText: {
    fontSize: 10,
    fontWeight: "400",
    color: "#64748B",
  },
  addOnItemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderColor: "#F1F5F9",
  },
  addOnItemName: {
    flex: 1,
    fontSize: 11.5,
    color: "#64748B",
    marginRight: 4,
  },
  addOnItemCount: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#111827",
    marginRight: 4,
  },
  cardActionWrap: {
    marginTop: "auto",
    paddingTop: 10,
  },
  addButton: {
    height: 36,
    borderRadius: 18,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  addedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addedPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ECFDF5",
  },
  addedPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#047857",
  },
  trashButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryContainer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 13.5,
    fontWeight: "500",
    color: "#64748B",
  },
  summaryTotalValue: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#111827",
  },
  summarySubRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    gap: 12,
  },
  summarySubLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: "#111827",
  },
  summarySubValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 10,
  },
  checkoutButton: {
    width: "100%",
    height: 50,
    borderRadius: 25,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  checkoutButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.18)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  detailPopover: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  popoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 8,
  },
  popoverTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  popoverBody: {
    fontSize: 12.5,
    lineHeight: 18,
    color: "#64748B",
  },
});

export default SubuscriptionCart;
