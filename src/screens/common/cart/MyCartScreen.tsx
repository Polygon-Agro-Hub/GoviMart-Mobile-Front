import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { useFocusEffect } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import {
  addPackage,
  increasePackageQuantity,
  decreasePackageQuantity,
  removePackage,
  increaseProductWeight,
  decreaseProductWeight,
  removeProduct,
  changeProductUnit,
  updateAvailabilityMap,
  setCartFromBackend,
  clearDeletedProductId,
  clearDeletedPackageId,
  setCartSyncing,
} from "@/store/cartSlice";
import { updateUserProfile } from "@/store/authSlice";
import PackageCartCard from "@/component/my-cart/PackageCartCard";
import ProductCartCard from "@/component/my-cart/ProductCartCard";
import OrderSummary from "@/component/my-cart/OrderSummary";
import CustomHeader from "@/component/common/CustomHeader";
import InfoNoticeCard from "@/component/common/InfoNoticeCard";
import AuthPromptModal from "@/component/common/AuthPromptModal";
import ConfirmationModal from "@/component/common/ConfirmationModal";
import LottieView from "lottie-react-native";
import productService from "@/services/product/product.service";
import cartService from "@/services/cart/cart.service";
import customerService from "@/services/customer/customer.service";
import socketService from "@/services/socket/socket.service";
import { RootStackParamList, OrderContext } from "@/types/types";
import AddOnPacksSection, { AddOnPack } from "@/component/my-cart/AddOnPacksSection";

type NavigationProp = StackNavigationProp<RootStackParamList, "MyCart">;

interface Props {
  navigation: NavigationProp;
}

const MyCart: React.FC<Props> = ({ navigation }) => {
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token);
  const userProfile = useSelector((state: RootState) => state.auth.userProfile);
  const {
    packages,
    products,
    deletedProductIds = [],
    deletedPackageIds = [],
  } = useSelector((state: RootState) => state.cart);
  const activePromisesRef = React.useRef<Map<string, Promise<any>>>(new Map());
  const deletedProductIdsStateRef = React.useRef(deletedProductIds);
  const deletedPackageIdsStateRef = React.useRef(deletedPackageIds);
  React.useEffect(() => {
    deletedProductIdsStateRef.current = deletedProductIds;
    deletedPackageIdsStateRef.current = deletedPackageIds;
  }, [deletedProductIds, deletedPackageIds]);
  const [cartId, setCartId] = useState<number | null>(null);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [isNegativeCreditModalVisible, setIsNegativeCreditModalVisible] =
    useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isCartSyncingRef = React.useRef(false);
  const deletedProductIdsRef = React.useRef<Set<number>>(new Set());
  const deletedPackageIdsRef = React.useRef<Set<number>>(new Set());
  const packageSyncTimersRef = React.useRef<
    Record<number, ReturnType<typeof setTimeout>>
  >({});
  const productSyncTimersRef = React.useRef<
    Record<number, ReturnType<typeof setTimeout>>
  >({});
  const productsRef = React.useRef(products);
  const packagesRef = React.useRef(packages);
  React.useEffect(() => {
    productsRef.current = products;
    packagesRef.current = packages;
  }, [products, packages]);

  const isWholesale =
    String(userProfile?.buyerType || "").toLowerCase() === "wholesale";

  const cartPackageIdSet = React.useMemo(
    () => new Set(packages.map((p) => Number(p.id))),
    [packages],
  );

  const mainPackages = React.useMemo(
    () => packages.filter((p) => String(p.useOfPack || "Main") !== "Add-on"),
    [packages],
  );

  // Add-on packages currently attached to any main package in the cart
  const linkedAddOnIds = React.useMemo(() => {
    const ids = new Set<number>();
    mainPackages.forEach((mp) => {
      (mp.addOnPacks || []).forEach((ao) => ids.add(Number(ao.id)));
    });
    return ids;
  }, [mainPackages]);

  const totalAddOnSavings = React.useMemo(() => {
    const seenIds = new Set<number>();
    let total = 0;
    mainPackages.forEach((mp) => {
      (mp.addOnPacks || []).forEach((ao) => {
        const aoId = Number(ao.id);
        if (!cartPackageIdSet.has(aoId) || seenIds.has(aoId)) return;
        seenIds.add(aoId);
        const cartPkg = packages.find((p) => Number(p.id) === aoId);
        const qty = Number(cartPkg?.quantity) || 1;
        const sav = Math.max(0, Number((ao as AddOnPack).savings) || 0);
        total += sav * qty;
      });
    });
    return Math.round(total * 100) / 100;
  }, [mainPackages, cartPackageIdSet, packages]);

  // Render any orphaned Add-on packages (whose main package was removed) as regular cards
  const standaloneAddOnPackages = React.useMemo(
    () =>
      packages.filter(
        (p) =>
          String(p.useOfPack || "Main") === "Add-on" &&
          !linkedAddOnIds.has(Number(p.id)),
      ),
    [packages, linkedAddOnIds],
  );

  const addAddOn = (addOn: AddOnPack) => {
    if (cartPackageIdSet.has(Number(addOn.id))) return;
    isCartSyncingRef.current = true;
    deletedPackageIdsRef.current.delete(addOn.id);
    dispatch(clearDeletedPackageId(addOn.id));
    dispatch(
      addPackage({
        id: addOn.id,
        name: addOn.name,
        image: addOn.image || "",
        price: Number(addOn.price) || 0,
        quantity: 1,
        totalItems: addOn.totalItems || addOn.items.reduce((s, it) => s + (it.count || 1), 0) || 1,
        packageType: addOn.packageType || null,
        useOfPack: "Add-on",
        endDate: addOn.endDate || null,
        addOnPacks: [],
      }),
    );

    if (token) {
      const promiseKey = `add-addon-${addOn.id}-${Date.now()}`;
      const p = cartService
        .syncCartPackage(addOn.id, 1)
        .catch((err) => {
          console.error("Failed DB sync for addAddOn:", err);
          syncAndCheckCart(true);
        })
        .finally(() => {
          activePromisesRef.current.delete(promiseKey);
          if (activePromisesRef.current.size === 0) {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 400);
          }
        });
      activePromisesRef.current.set(promiseKey, p);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const removeAddOn = (addOnId: number) => {
    deletePackage(addOnId);
  };

  const sortedProducts = React.useMemo(() => {
    return [...products].sort((a, b) =>
      (a.name || "").localeCompare(b.name || "", undefined, {
        sensitivity: "base",
      }),
    );
  }, [products]);

  const totalPackageQuantity = React.useMemo(() => {
    return packages.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0,
    );
  }, [packages]);

  React.useEffect(() => {
    return () => {
      Object.values(packageSyncTimersRef.current).forEach(clearTimeout);
      Object.values(productSyncTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const syncAndCheckCart = useCallback(
    async (force = false) => {
      try {
        if (!force && isCartSyncingRef.current) return;

        if (token) {
          const dbCartRes = await cartService.getUserCart();
          if (isCartSyncingRef.current && !force) return;

          if (dbCartRes.data && dbCartRes.data.status && dbCartRes.data.data) {
            if (dbCartRes.data.data.cartId) {
              setCartId(dbCartRes.data.data.cartId);
            }
            const rawProducts = dbCartRes.data.data.products || [];
            const rawPackages = dbCartRes.data.data.packages || [];

            const dbProducts = rawProducts.filter(
              (p: any) =>
                !deletedProductIdsRef.current.has(p.id) &&
                !deletedProductIdsStateRef.current.includes(p.id),
            );
            const dbPackages = rawPackages.filter(
              (pkg: any) =>
                !deletedPackageIdsRef.current.has(pkg.id) &&
                !deletedPackageIdsStateRef.current.includes(pkg.id),
            );

            dispatch(
              setCartFromBackend({
                products: dbProducts,
                packages: dbPackages,
              }),
            );
          }
        } else {
          const productIds = productsRef.current.map((p) => p.id);
          const packageIds = packagesRef.current.map((p) => p.id);

          if (productIds.length > 0 || packageIds.length > 0) {
            const response = await productService.checkAvailability(
              productIds,
              packageIds,
            );
            if (response.data && response.data.status) {
              dispatch(
                updateAvailabilityMap({
                  products: response.data.products || {},
                  packages: response.data.packages || {},
                }),
              );
            }
          }
        }
      } catch (error) {
        console.error("Cart sync/availability check error:", error);
      }
    },
    [dispatch, token],
  );

  React.useEffect(() => {
    socketService.connect();
    const unsubscribe = socketService.onCatalogUpdate((data) => {
      console.log(
        "📦 [MyCartScreen] Real-time catalog/status update received via Socket.IO:",
        data,
      );
      isCartSyncingRef.current = false;
      syncAndCheckCart(true);
    });

    return () => {
      unsubscribe();
    };
  }, [syncAndCheckCart]);

  const handleBackPress = useCallback(() => {
    navigation.navigate("Home");
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const onHardwareBack = () => {
        handleBackPress();
        return true;
      };

      const backSub = require("react-native").BackHandler.addEventListener(
        "hardwareBackPress",
        onHardwareBack,
      );
      return () => {
        backSub.remove();
      };
    }, [handleBackPress]),
  );

  useFocusEffect(
    useCallback(() => {
      syncAndCheckCart();
    }, [syncAndCheckCart]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      isCartSyncingRef.current = false;
      deletedProductIdsRef.current.clear();
      deletedPackageIdsRef.current.clear();
      await syncAndCheckCart(true);
    } finally {
      setRefreshing(false);
    }
  };

  // ─── HANDLERS ─────────────────────────────────────────────────────────────
  const increaseWeight = (id: number) => {
    const item = productsRef.current.find((p) => p.id === id);
    if (!item) return;
    if (item.maxWeight != null && item.weight >= item.maxWeight) {
      return;
    }
    isCartSyncingRef.current = true;
    dispatch(increaseProductWeight(id));

    if (token) {
      const nextW =
        item.unit === "kg"
          ? parseFloat((item.weight + item.step).toFixed(3))
          : Math.round(item.weight + item.step);
      const newWeight =
        item.maxWeight != null ? Math.min(item.maxWeight, nextW) : nextW;

      if (productSyncTimersRef.current[id]) {
        clearTimeout(productSyncTimersRef.current[id]);
      }
      productSyncTimersRef.current[id] = setTimeout(() => {
        cartService
          .syncCartProduct(id, newWeight, item.unit)
          .catch((err) =>
            console.error("Failed DB sync for increaseWeight:", err),
          )
          .finally(() => {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 800);
          });
      }, 350);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const decreaseWeight = (id: number) => {
    const item = productsRef.current.find((p) => p.id === id);
    if (!item) return;
    if (item.weight <= item.minimumWeight) {
      deleteProduct(id);
      return;
    }
    isCartSyncingRef.current = true;
    dispatch(decreaseProductWeight(id));

    if (token) {
      const decremented =
        item.unit === "kg"
          ? parseFloat((item.weight - item.step).toFixed(3))
          : Math.round(item.weight - item.step);
      const newWeight = Math.max(item.minimumWeight, decremented);

      if (productSyncTimersRef.current[id]) {
        clearTimeout(productSyncTimersRef.current[id]);
      }
      productSyncTimersRef.current[id] = setTimeout(() => {
        cartService
          .syncCartProduct(id, newWeight, item.unit)
          .catch((err) =>
            console.error("Failed DB sync for decreaseWeight:", err),
          )
          .finally(() => {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 800);
          });
      }, 350);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const deleteProduct = (id: number) => {
    isCartSyncingRef.current = true;
    dispatch(setCartSyncing(true));
    deletedProductIdsRef.current.add(id);
    if (productSyncTimersRef.current[id]) {
      clearTimeout(productSyncTimersRef.current[id]);
      delete productSyncTimersRef.current[id];
    }
    dispatch(removeProduct(id));
    if (token) {
      const promiseKey = `del-prod-${id}-${Date.now()}`;
      const p = cartService
        .removeCartProduct(id)
        .then(() => {
          deletedProductIdsRef.current.delete(id);
          dispatch(clearDeletedProductId(id));
        })
        .catch((err) => {
          console.error("Failed DB sync for deleteProduct:", err);
          deletedProductIdsRef.current.delete(id);
          dispatch(clearDeletedProductId(id));
          syncAndCheckCart(true);
        })
        .finally(() => {
          activePromisesRef.current.delete(promiseKey);
          if (activePromisesRef.current.size === 0) {
            setTimeout(() => {
              isCartSyncingRef.current = false;
              dispatch(setCartSyncing(false));
            }, 300);
          }
        });
      activePromisesRef.current.set(promiseKey, p);
    } else {
      isCartSyncingRef.current = false;
      dispatch(setCartSyncing(false));
    }
  };

  const changeProductUnitHandler = (id: number, newUnit: "g" | "kg") => {
    const item = productsRef.current.find((p) => p.id === id);
    if (!item || item.unit === newUnit) return;
    isCartSyncingRef.current = true;
    dispatch(changeProductUnit({ id, newUnit }));
    const newWeight =
      newUnit === "kg"
        ? parseFloat((item.weight / 1000).toFixed(3))
        : Math.round(item.weight * 1000);

    if (token) {
      if (productSyncTimersRef.current[id]) {
        clearTimeout(productSyncTimersRef.current[id]);
      }
      productSyncTimersRef.current[id] = setTimeout(() => {
        cartService
          .syncCartProduct(id, newWeight, newUnit)
          .catch((err) =>
            console.error("Failed DB sync for changeProductUnit:", err),
          )
          .finally(() => {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 800);
          });
      }, 350);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const increasePackage = (id: number) => {
    const pkg = packagesRef.current.find((p) => p.id === id);
    if (!pkg) return;
    isCartSyncingRef.current = true;
    dispatch(increasePackageQuantity(id));
    const newQty = pkg.quantity + 1;

    if (token) {
      if (packageSyncTimersRef.current[id]) {
        clearTimeout(packageSyncTimersRef.current[id]);
      }
      packageSyncTimersRef.current[id] = setTimeout(() => {
        cartService
          .syncCartPackage(id, newQty)
          .catch((err) =>
            console.error("Failed DB sync for increasePackage:", err),
          )
          .finally(() => {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 800);
          });
      }, 350);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const decreasePackage = (id: number) => {
    const pkg = packagesRef.current.find((p) => p.id === id);
    if (!pkg) return;
    if (pkg.quantity <= 1) {
      deletePackage(id);
      return;
    }
    isCartSyncingRef.current = true;
    dispatch(decreasePackageQuantity(id));
    const newQty = pkg.quantity - 1;

    if (token) {
      if (packageSyncTimersRef.current[id]) {
        clearTimeout(packageSyncTimersRef.current[id]);
      }
      packageSyncTimersRef.current[id] = setTimeout(() => {
        cartService
          .syncCartPackage(id, newQty)
          .catch((err) =>
            console.error("Failed DB sync for decreasePackage:", err),
          )
          .finally(() => {
            setTimeout(() => {
              isCartSyncingRef.current = false;
            }, 800);
          });
      }, 350);
    } else {
      isCartSyncingRef.current = false;
    }
  };

  const deletePackage = (id: number) => {
    isCartSyncingRef.current = true;
    dispatch(setCartSyncing(true));

    const remainingAfterDelete = packagesRef.current.filter((p) => p.id !== id);
    const remainingValidAddOnIds = new Set<number>();
    remainingAfterDelete.forEach((p) => {
      if (String(p.useOfPack || "Main") !== "Add-on" && !p.isUnavailable) {
        (p.addOnPacks || []).forEach((ao) =>
          remainingValidAddOnIds.add(Number(ao.id)),
        );
      }
    });
    const orphanedAddOnIds = remainingAfterDelete
      .filter(
        (p) =>
          String(p.useOfPack || "Main") === "Add-on" &&
          !remainingValidAddOnIds.has(Number(p.id)),
      )
      .map((p) => p.id);
    const idsToClear = [id, ...orphanedAddOnIds];

    idsToClear.forEach((pkgId) => {
      deletedPackageIdsRef.current.add(pkgId);
      if (packageSyncTimersRef.current[pkgId]) {
        clearTimeout(packageSyncTimersRef.current[pkgId]);
        delete packageSyncTimersRef.current[pkgId];
      }
    });

    dispatch(removePackage(id));
    if (token) {
      const promiseKey = `del-pkg-${id}-${Date.now()}`;
      const p = cartService
        .removeCartPackage(id)
        .then(() => {
          idsToClear.forEach((pkgId) => {
            deletedPackageIdsRef.current.delete(pkgId);
            dispatch(clearDeletedPackageId(pkgId));
          });
        })
        .catch((err) => {
          console.error("Failed DB sync for deletePackage:", err);
          idsToClear.forEach((pkgId) => {
            deletedPackageIdsRef.current.delete(pkgId);
            dispatch(clearDeletedPackageId(pkgId));
          });
          syncAndCheckCart(true);
        })
        .finally(() => {
          activePromisesRef.current.delete(promiseKey);
          if (activePromisesRef.current.size === 0) {
            setTimeout(() => {
              isCartSyncingRef.current = false;
              dispatch(setCartSyncing(false));
            }, 300);
          }
        });
      activePromisesRef.current.set(promiseKey, p);
    } else {
      isCartSyncingRef.current = false;
      dispatch(setCartSyncing(false));
    }
  };

  // ─── TOTAL CALCULATIONS (Excludes unavailable items) ─────────────────────
  const productTotal = products.reduce((total, product) => {
    if (product.isUnavailable) return total;
    const weightMultiplier =
      product.unit === "kg" ? product.weight : product.weight / 1000;
    return total + product.price * weightMultiplier;
  }, 0);

  const packageTotal = packages.reduce((total, pkg) => {
    if (pkg.isUnavailable) return total;
    return total + pkg.price * pkg.quantity;
  }, 0);

  const totalDiscount = products.reduce((total, product) => {
    if (product.isUnavailable) return total;
    const normalPrice = product.normalPrice || product.price;
    const discountedPrice = product.discountedPrice;
    if (!discountedPrice || discountedPrice >= normalPrice) return total;
    const weightMultiplier =
      product.unit === "kg" ? product.weight : product.weight / 1000;
    return total + (normalPrice - discountedPrice) * weightMultiplier;
  }, 0);

  const savedAmount = products.reduce((total, product) => {
    if (product.isUnavailable) return total;
    const comPrice = product.comPrice || 0;
    const effectivePrice =
      product.discountedPrice && product.discountedPrice > 0
        ? product.discountedPrice
        : product.normalPrice || product.price;
    const marketPrice =
      comPrice > 0
        ? comPrice
        : (product.normalPrice || product.price) > effectivePrice
          ? product.normalPrice || product.price
          : 0;
    const weightMultiplier =
      product.unit === "kg" ? product.weight : product.weight / 1000;
    const diff = (marketPrice - effectivePrice) * weightMultiplier;
    return total + (diff > 0 ? diff : 0);
  }, 0);

  const formatPrice = (value: number) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const flushPendingSyncs = async () => {
    const promises: Promise<any>[] = [];
    Object.entries(productSyncTimersRef.current).forEach(([idStr, timer]) => {
      clearTimeout(timer);
      delete productSyncTimersRef.current[Number(idStr)];
      const prodId = Number(idStr);
      if (!deletedProductIdsRef.current.has(prodId) && !deletedProductIdsStateRef.current.includes(prodId)) {
        const prod = productsRef.current.find((p) => p.id === prodId);
        if (prod && token) {
          promises.push(cartService.syncCartProduct(prodId, prod.weight, prod.unit).catch(() => { }));
        }
      }
    });
    Object.entries(packageSyncTimersRef.current).forEach(([idStr, timer]) => {
      clearTimeout(timer);
      delete packageSyncTimersRef.current[Number(idStr)];
      const pkgId = Number(idStr);
      if (!deletedPackageIdsRef.current.has(pkgId) && !deletedPackageIdsStateRef.current.includes(pkgId)) {
        const pkg = packagesRef.current.find((p) => p.id === pkgId);
        if (pkg && token) {
          promises.push(cartService.syncCartPackage(pkgId, pkg.quantity).catch(() => { }));
        }
      }
    });
    if (activePromisesRef.current.size > 0) {
      promises.push(...Array.from(activePromisesRef.current.values()));
    }
    if (promises.length > 0) {
      await Promise.all(promises);
    }
  };

  const handleCheckout = async () => {
    let resolvedCartId = cartId;
    if (!token) {
      setAuthModalVisible(true);
      return;
    }

    try {
      await flushPendingSyncs();
      if (!resolvedCartId && token) {
        const dbCartRes = await cartService.getUserCart();
        if (dbCartRes?.data?.data?.cartId) {
          resolvedCartId = dbCartRes.data.data.cartId;
          setCartId(resolvedCartId);
        }
      }
    } catch (syncErr) {
      console.warn("Error flushing cart sync before checkout:", syncErr);
    }

    if (packages.length === 0 && products.length === 0) {
      Alert.alert(
        "Empty Cart",
        "Your cart is empty. Please add items to proceed.",
      );
      return;
    }

    const hasUnavailable =
      packages.some((p) => p.isUnavailable) ||
      products.some((p) => p.isUnavailable);
    if (hasUnavailable) {
      Alert.alert(
        "Unavailable Items",
        "Some items in your cart are currently unavailable. Please remove them before proceeding.",
      );
      return;
    }

    let latestCreditBalance = Math.max(0, Number((userProfile as any)?.creditBalance || 0) || 0);
    try {
      const accRes = await customerService.getAccountDetails();
      const bal = parseFloat(accRes?.data?.data?.creditBalance || 0);
      if (Number.isFinite(bal)) {
        latestCreditBalance = Math.max(0, bal);
        dispatch(updateUserProfile({ creditBalance: bal }));
      }
      if (bal < 0) {
        setIsNegativeCreditModalVisible(true);
        return;
      }
    } catch (err) {
      console.log("Error checking credit balance in cart:", err);
    }

    const grandTotal = Math.max(0, packageTotal + productTotal - totalDiscount);
    const orderContext: OrderContext = {
      cartId: resolvedCartId || cartId || undefined,
      grandTotal,
      packageTotal,
      productTotal,
      discount: totalDiscount,
      creditBalance: latestCreditBalance,
      packages: packages.map((p) => ({
        id: p.id,
        name: p.name,
        packageType: p.packageType,
        endDate: p.endDate,
        quantity: p.quantity,
        price: p.price,
      })),
      additionalItems: products.map((p) => ({
        id: p.id,
        name: p.name,
        unitPrice: p.normalPrice || p.price,
        normalPrice: p.normalPrice || p.price,
        quantity: p.weight,
        qty: p.weight,
        unit: p.unit,
        amount: p.price,
        image: p.image,
      })),
    };

    if (packages.length > 0) {

      navigation.navigate("OrderDeliveryMethod", {
        orderContext: {
          ...(orderContext as any),
          isFinalizeImdt: 1,
        },
      });
    } else {

      navigation.navigate("OrderDeliveryMethod", { orderContext });
    }
  };

  const renderSectionHeader = (
    title: string,
    categoryId: "Packages" | "Vegetables",
    marginTop: number,
  ) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop,
        marginBottom: 12,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700" }}>{title}</Text>
      <TouchableOpacity
        onPress={() => navigation.navigate("Home", { categoryId })}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text
          style={{
            fontSize: 14,
            color: "#FF9114",
            textDecorationLine: "underline",
            textAlign: "right",
            fontWeight: "bold",
          }}
        >
          Add More
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#FFF",
      }}
    >
      {/* Header */}
      <CustomHeader
        title="My Cart"
        titleColor="black"
        showBackButton={true}
        navigation={navigation}
        onBackPress={handleBackPress}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#FF9114"]}
            tintColor="#FF9114"
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent:
            packages.length === 0 && products.length === 0
              ? "center"
              : "space-between",
        }}
      >
        {packages.length === 0 && products.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 20,
              paddingBottom: 40,
            }}
          >
            <LottieView
              source={require("@/assets/json/cart/no-cart-item.json")}
              style={{ width: 140, height: 140 }}
              autoPlay
              loop
            />
            <Text
              style={{
                fontSize: 15,
                color: "#8B96A5",
                fontWeight: "400",
                marginTop: 12,
                textAlign: "center",
              }}
            >
              Your cart is empty.
            </Text>
          </View>
        ) : (
          <>
            {/* Cart Items */}
            <View style={{ flex: 1, paddingHorizontal: 16 }}>
              {/* Package Section */}
              {packages.length > 0 && (
                <>
                  {renderSectionHeader(
                    `Packages (${totalPackageQuantity.toString().padStart(2, "0")})`,
                    "Packages",
                    6,
                  )}

                  {mainPackages.map((item) => {
                    const addOns = !isWholesale ? item.addOnPacks || [] : [];
                    const hasAddOns = addOns.length > 0;
                    const addedIdsForMain = addOns
                      .filter((ao) => cartPackageIdSet.has(Number(ao.id)))
                      .map((ao) => ao.id);

                    if (!hasAddOns) {
                      return (
                        <PackageCartCard
                          key={item.id}
                          item={item}
                          onIncrease={increasePackage}
                          onDecrease={decreasePackage}
                          onDelete={deletePackage}
                        />
                      );
                    }

                    return (
                      <View
                        key={item.id}
                        style={{
                          borderWidth: 1,
                          borderColor: "#FF9114",
                          borderRadius: 20,
                          padding: 6,
                          marginBottom: 12,
                        }}
                      >
                        <PackageCartCard
                          item={item}
                          onIncrease={increasePackage}
                          onDecrease={decreasePackage}
                          onDelete={deletePackage}
                        />
                        <AddOnPacksSection
                          addOns={addOns}
                          addedIds={addedIdsForMain}
                          onAdd={(addOnId) => {
                            const found = addOns.find((ao) => ao.id === addOnId);
                            if (found) addAddOn(found);
                          }}
                          onRemove={removeAddOn}
                        />
                      </View>
                    );
                  })}

                  {standaloneAddOnPackages.map((item) => (
                    <PackageCartCard
                      key={item.id}
                      item={item}
                      onIncrease={increasePackage}
                      onDecrease={decreasePackage}
                      onDelete={deletePackage}
                    />
                  ))}
                </>
              )}

              {/* Product Section */}
              {products.length > 0 && (
                <>
                  {renderSectionHeader(
                    `Ala Carte Items (${products.length.toString().padStart(2, "0")})`,
                    "Vegetables",
                    packages.length > 0 ? 20 : 6,
                  )}

                  {sortedProducts.map((item) => (
                    <ProductCartCard
                      key={item.id}
                      item={item}
                      onIncrease={increaseWeight}
                      onDecrease={decreaseWeight}
                      onDelete={deleteProduct}
                      onChangeUnit={changeProductUnitHandler}
                    />
                  ))}
                </>
              )}

              {/* Saving Price Box */}
              {savedAmount > 0 && (
                <View
                  style={{
                    backgroundColor: "#E6FFF9",
                    borderRadius: 20,
                    paddingVertical: 14,
                    paddingHorizontal: 18,
                    marginTop: 14,
                    marginBottom: 14,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "700",
                      color: "#16896C",
                      marginBottom: 4,
                    }}
                  >
                    Great News!
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      color: "#16896C",
                      lineHeight: 20,
                    }}
                  >
                    You’ll save Rs. {formatPrice(savedAmount)} compared to the
                    market price.
                  </Text>
                </View>
              )}

              {/* Add-On Package Savings Banner */}
              {totalAddOnSavings > 0 && (
                <View
                  style={{
                    backgroundColor: "#E6FFF9",
                    borderRadius: 16,
                    paddingVertical: 14,
                    paddingHorizontal: 18,
                    marginTop: savedAmount > 0 ? 0 : 14,
                    marginBottom: 14,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "700",
                      color: "#16896C",
                      marginBottom: 4,
                    }}
                  >
                    Congratulations!
                  </Text>
                  <Text
                    style={{
                      fontSize: 13.5,
                      color: "#16896C",
                      lineHeight: 19,
                    }}
                  >
                    You&apos;ve saved Rs. {formatPrice(totalAddOnSavings)} compared to the average market price by purchasing our Add-on Packages. Enjoy more value for less!
                  </Text>
                </View>
              )}

              <InfoNoticeCard
                message="Please note that the total amount on the delivery date may differ from the amount shown on the order date. If there is any price difference, the final amount applicable on the delivery date will be charged later."
                containerStyle={{
                  marginTop: 6,
                  marginBottom: 14,
                }}
              />
            </View>

            {/* Order Summary */}
            <OrderSummary
              packageTotal={packageTotal}
              productTotal={productTotal}
              discount={totalDiscount}
              onCheckout={handleCheckout}
            />
          </>
        )}
      </ScrollView>

      <AuthPromptModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
        navigation={navigation}
        title="Sign In to Checkout"
        subtitle="Please sign in or create an account to proceed to delivery selection and complete your order."
      />

      <ConfirmationModal
        visible={isNegativeCreditModalVisible}
        title="Negative Polygon Wallet"
        message="You have an outstanding negative Polygon Wallet. Please settle your balance in your account before placing an order."
        confirmLabel="Go to Account"
        cancelLabel="Cancel"
        confirmButtonColor="#FF9114"
        iconName="wallet-outline"
        iconColor="#FF9114"
        iconBgColor="bg-orange-50"
        buttonLayout="column"
        onConfirm={() => {
          setIsNegativeCreditModalVisible(false);
          navigation.navigate("Profile" as any);
        }}
        onCancel={() => setIsNegativeCreditModalVisible(false)}
      />
    </View>
  );
};

export default MyCart;
