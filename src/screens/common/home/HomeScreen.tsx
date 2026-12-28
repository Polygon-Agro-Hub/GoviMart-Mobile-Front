import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Animated,
  BackHandler,
  ToastAndroid,
  Platform,
  RefreshControl,
  ActivityIndicator,
  Keyboard,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { useFocusEffect, RouteProp } from "@react-navigation/native";
import {
  RootStackParamList,
  ProductType,
  PackageType,
  ShopItem,
} from "@/types/types";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import {
  addProduct,
  removeProduct,
  increaseProductWeight,
  decreaseProductWeight,
  changeProductUnit,
  setCartFromBackend,
  clearCart,
  ProductCartItem,
  CartState,
} from "@/store/cartSlice";
import { updateUserProfile } from "@/store/authSlice";
import cartService from "@/services/cart/cart.service";
import customerService from "@/services/customer/customer.service";
import AsyncStorage from "@react-native-async-storage/async-storage";
import HomeHeader from "@/component/home/HomeHeader";
import AuthPromptModal from "@/component/common/AuthPromptModal";
import HomeBannerSlider, {
  BANNER_WIDTH,
  BANNER_HEIGHT,
} from "@/component/home/HomeBannerSlider";
import ReadyToConfirmBanner, {
  ReadyToConfirmOrderData,
  getTimeElapsedFrom8AM,
  isWithinConfirmWindow,
} from "@/component/home/ReadyToConfirmBanner";
import BottomNavigation from "@/component/common/BottomNavigationBar";
import CartToast from "@/component/common/CartToast";
import ViewCartPopup from "@/component/common/ViewCartPopup";
import NoDataFound from "@/component/common/NoDataFound";
import productService from "@/services/product/product.service";
import socketService from "@/services/socket/socket.service";
import orderService from "@/services/order/order.service";
import { CATEGORIES, CATEGORY_IMAGES, DisplayType } from "@/constants/home";

export type { ProductType, PackageType } from "@/types/types";

type HomeNavigationProp = StackNavigationProp<RootStackParamList, "Home">;
type HomeRouteProp = RouteProp<RootStackParamList, "Home">;

interface HomeProps {
  navigation: HomeNavigationProp;
  route: HomeRouteProp;
}

interface AddTimeSnapshot {
  weight?: number;
  unit?: "g" | "kg";
  quantity?: number;
  price: number;
}

const CARD_HEIGHT_LONG_NAME = 240;
const CARD_HEIGHT_DEFAULT = 220;

const normalizeUnit = (raw?: string | null): "g" | "kg" => {
  const norm = (raw || "g").toString().trim().toLowerCase();
  if (
    norm === "kg" ||
    norm === "kgs" ||
    norm === "kilogram" ||
    norm === "kilograms"
  ) {
    return "kg";
  }
  return "g";
};

const isOutOfStockItem = (item: ShopItem) =>
  item.type === "product" && Number(item.isEnable ?? 1) === 0;

const sortShopItems = (items: ShopItem[]) => {
  const packages = items.filter((item) => item.type !== "product");
  const products = items
    .filter((item) => item.type === "product")
    .sort(
      (a, b) =>
        // enabled first, disabled last
        Number(isOutOfStockItem(a)) - Number(isOutOfStockItem(b)) ||
        // then A–Z, ignoring case
        String(a.displayName ?? "").trim().localeCompare(
          String(b.displayName ?? "").trim(),
          undefined,
          { sensitivity: "base" },
        ),
    );

  return [...packages, ...products];
};

const BannerSkeleton = () => {
  const pulseAnim = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulseAnim]);

  return (
    <View className="mx-6 mt-4">
      <Animated.View
        style={{
          width: BANNER_WIDTH,
          height: BANNER_HEIGHT,
          borderRadius: 20,
          backgroundColor: "#E5E5EA",
          opacity: pulseAnim,
        }}
      />
      <View className="flex-row justify-center items-center gap-1.5 mt-3">
        {[1, 2, 3].map((_, index) => (
          <View key={index} className="w-1.5 h-1.5 rounded-full bg-[#E5E5EA]" />
        ))}
      </View>
    </View>
  );
};

const ProductCardSkeleton = ({ pulseAnim }: { pulseAnim: Animated.Value }) => {
  return (
    <View
      className="flex-1 bg-[#F4F3F3] pt-12 pb-6 px-4 items-center mx-2 relative mb-6"
      style={{
        borderTopLeftRadius: 100,
        borderTopRightRadius: 100,
        borderBottomLeftRadius: 18,
        borderBottomRightRadius: 18,
      }}
    >
      <Animated.View
        style={{ opacity: pulseAnim }}
        className="w-[72px] h-[72px] rounded-full bg-white items-center justify-center shadow-sm border border-gray-100"
      >
        <View className="w-12 h-12 rounded-full bg-[#E5E5EA]" />
      </Animated.View>
      <Animated.View
        style={{ opacity: pulseAnim }}
        className="w-20 h-3.5 bg-[#E5E5EA] rounded mt-3"
      />
      <Animated.View
        style={{ opacity: pulseAnim }}
        className="w-14 h-3 bg-[#E5E5EA] rounded mt-2"
      />
      <Animated.View
        style={{ opacity: pulseAnim }}
        className="w-10 h-10 rounded-full bg-[#E5E5EA] absolute -bottom-5"
      />
    </View>
  );
};

const ProductGridSkeleton = () => {
  const pulseAnim = React.useRef(new Animated.Value(0.3)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulseAnim]);

  return (
    <View className="mt-8 px-4">
      <View className="flex-row justify-between mb-4">
        <ProductCardSkeleton pulseAnim={pulseAnim} />
        <ProductCardSkeleton pulseAnim={pulseAnim} />
      </View>
      <View className="flex-row justify-between mb-4">
        <ProductCardSkeleton pulseAnim={pulseAnim} />
        <ProductCardSkeleton pulseAnim={pulseAnim} />
      </View>
    </View>
  );
};

const OutOfStockToggle = ({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
}) => {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [value, anim]);

  const thumbX = anim.interpolate({ inputRange: [0, 1], outputRange: [2, 14] });
  const trackColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#E5E5EA", "#FF9114"],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onChange(!value)}
      hitSlop={{ top: 10, bottom: 5, left: 8, right: 8 }}
      style={{ flexDirection: "row", alignItems: "center" }}
    >
      <Text style={{ fontSize: 10, color: "#494A65", marginRight: 6 }}>
        Hide out of stock
      </Text>
      <Animated.View
        style={{
          width: 28,
          height: 16,
          borderRadius: 8,
          backgroundColor: trackColor,
          justifyContent: "center",
        }}
      >
        <Animated.View
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: "#FFFFFF",
            borderWidth: 0.5,
            borderColor: "#D8D8DE",
            transform: [{ translateX: thumbX }],
            elevation: 2,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.15,
            shadowRadius: 2,
          }}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const Home: React.FC<HomeProps> = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const userToken = useSelector(
    (state: RootState) => (state as RootState & { auth: any }).auth.token,
  );
  const userProfile = useSelector(
    (state: RootState) => (state as RootState & { auth: any }).auth.userProfile,
  );
  const buyerType = userProfile?.buyerType || "Retail";
  const isRetail = buyerType.toLowerCase() === "retail";

  const cartProducts = useSelector(
    (state: RootState) =>
      (state as RootState & { cart: CartState }).cart.products,
  );
  const cartPackages = useSelector(
    (state: RootState) =>
      (state as RootState & { cart: CartState }).cart.packages,
  );
  const isGlobalCartSyncing = useSelector(
    (state: RootState) => (state.cart as any).isCartSyncing,
  );
  const isGlobalCartSyncingRef = useRef(false);
  isGlobalCartSyncingRef.current = Boolean(isGlobalCartSyncing);

  const totalCartItems =
    cartProducts.length +
    cartPackages.reduce((sum, p) => sum + (p.quantity || 1), 0);

  const visibleCategories = isRetail
    ? CATEGORIES
    : CATEGORIES.filter((category) => category.id !== "Packages");

  const [bannerSlides, setBannerSlides] = useState<
    { id: number; image: string; details: string }[]
  >([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    isRetail ? "Packages" : "Vegetables",
  );
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hideOutOfStock, setHideOutOfStock] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [longNameMap, setLongNameMap] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<ScrollView>(null);
  const searchBarY = useRef(0);
  const [searchStuck, setSearchStuck] = useState(false);
  const handleScroll = useCallback((e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const stuck = searchBarY.current > 0 && y >= searchBarY.current - 1;
    setSearchStuck((prev) => (prev === stuck ? prev : stuck));
  }, []);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<number | null>(null);
  const [addingItemId, setAddingItemId] = useState<number | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const isCartSyncingRef = useRef(false);

  const userProfileRef = useRef(userProfile);
  userProfileRef.current = userProfile;
  const userTokenRef = useRef(userToken);
  userTokenRef.current = userToken;

  const [addTimeSnapshots, setAddTimeSnapshots] = useState<
    Record<number, AddTimeSnapshot>
  >({});

  const showToast = useCallback((message: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(message);
    setToastVisible(true);
    toastTimeoutRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 2500);
  }, []);

  const formatPrice = (value: number) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const [readyOrder, setReadyOrder] = useState<ReadyToConfirmOrderData | null>(
    null,
  );

  const hasStruckPrice = (item: any) => {
    if (item.type !== "product" || isOutOfStockItem(item)) return false;
    const normal = parseFloat(String(item.normalPrice)) || 0;
    const disc =
      item.discountedPrice != null
        ? parseFloat(String(item.discountedPrice))
        : null;
    const hasDiscount = disc != null && disc > 0 && disc < normal;
    const dt = String(item.displayType ?? "")
      .trim()
      .toUpperCase();
    return hasDiscount && (dt === "AP&SP&D" || dt === "AP&SP" || dt === "");
  };

  const StruckPrice = ({ text }: { text: string }) => (
    <Text
      style={{
        color: "#5A5859",
        fontSize: 11,
        textDecorationLine: "line-through",
        textAlign: "center",
      }}
    >
      {text}
    </Text>
  );

  const fetchReadyToConfirmOrder = useCallback(async () => {
    if (!userTokenRef.current || !isWithinConfirmWindow()) {
      setReadyOrder(null);
      return;
    }

    try {
      const currentBuyerType = userProfileRef.current?.buyerType || buyerType;
      const isWholesale =
        String(currentBuyerType || "")
          .trim()
          .toLowerCase() === "wholesale";
      const gapDays = isWholesale ? 2 : 3;

      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + gapDays);
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      const sheduleDateStr = `${targetDate.getFullYear()}-${pad(
        targetDate.getMonth() + 1,
      )}-${pad(targetDate.getDate())}`;

      const scheduleRes = await orderService.getScheduleOrders(sheduleDateStr);
      const ord = scheduleRes.data?.order;

      if (scheduleRes.data?.status && ord) {
        const targetId = ord.processOrderId || ord.orderId;

        if (targetId) {
          const isRecurringOrder = Boolean(
            ord.isRecurring ||
            (ord.sheduleType &&
              String(ord.sheduleType).trim().toLowerCase() !== "one time") ||
            ["subscription", "subcription"].includes(
              String(ord.ordType || "")
                .trim()
                .toLowerCase(),
            ),
          );
          setReadyOrder({
            orderId: ord.orderId || targetId,
            processOrderId: ord.processOrderId ?? null,
            sheduleDate: ord.sheduleDate || sheduleDateStr,
            isRecurring: isRecurringOrder,
            ordType: ord.ordType,
            invoiceNo:
              ord.invNo ||
              ord.invoiceNo ||
              (isRecurringOrder ? null : String(targetId)),
            timeAgo: getTimeElapsedFrom8AM(),
            createdAt: ord.createdAt,
          });
          return;
        }
      }

      setReadyOrder(null);
    } catch (err) {
      console.warn("[HomeScreen] getScheduleOrders error:", err);
      setReadyOrder(null);
    }
  }, [buyerType]);

  const showReadyBanner = !!readyOrder && isWithinConfirmWindow();
  const searchStickyIndex = showReadyBanner ? 3 : 2;

  const backPressedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      const syncUserProfile = async () => {
        try {
          const response = await customerService.getAccountDetails();
          if (response.data && response.data.data) {
            const data = response.data.data;
            const current = userProfileRef.current;
            const nextCreditBalance = Number(data.creditBalance || 0);
            const isDifferent =
              !current ||
              current.firstName !== data.firstName ||
              current.lastName !== data.lastName ||
              current.title !== data.title ||
              current.image !== data.image ||
              current.buyerType !== data.buyerType ||
              current.email !== data.email ||
              current.phoneNumber !== data.phoneNumber ||
              current.creditBalance !== nextCreditBalance;

            if (isDifferent) {
              const updatedProfile = {
                firstName: data.firstName || current?.firstName || "",
                lastName: data.lastName || current?.lastName || "",
                title: data.title || current?.title,
                image: data.image !== undefined ? data.image : current?.image,
                buyerType: data.buyerType || current?.buyerType || "Retail",
                email: data.email || current?.email || "",
                phoneNumber: data.phoneNumber || current?.phoneNumber || "",
                firstTimeUser: current?.firstTimeUser ?? 0,
                id: data.id || current?.id,
                creditBalance: nextCreditBalance,
              };
              dispatch(updateUserProfile(updatedProfile));
              await AsyncStorage.setItem(
                "userProfile",
                JSON.stringify(updatedProfile),
              );
            }
          }
        } catch (error) {
          // silently handle if offline or unauthenticated
        }
      };

      if (userTokenRef.current) {
        syncUserProfile();
        fetchReadyToConfirmOrder();

        if (!isCartSyncingRef.current && !isGlobalCartSyncingRef.current) {
          cartService
            .getUserCart()
            .then((dbCartRes) => {
              if (isCartSyncingRef.current || isGlobalCartSyncingRef.current)
                return;
              if (dbCartRes.data?.status && dbCartRes.data?.data) {
                dispatch(
                  setCartFromBackend({
                    products: dbCartRes.data.data.products || [],
                    packages: dbCartRes.data.data.packages || [],
                    cartUserId: userProfileRef.current?.id ?? null,
                  }),
                );
              }
            })
            .catch(() => { });
        }
      } else {
        dispatch(clearCart());
      }

      const onBackPress = () => {
        if (backPressedOnce.current) {
          BackHandler.exitApp();
          return true;
        }

        backPressedOnce.current = true;
        if (Platform.OS === "android") {
          ToastAndroid.show("Press back again to exit", ToastAndroid.SHORT);
        }

        setTimeout(() => {
          backPressedOnce.current = false;
        }, 2000);

        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => subscription.remove();
    }, [dispatch]),
  );

  const fetchBanners = async () => {
    try {
      setLoadingBanners(true);
      const response = await productService.getBanners();
      if (response.data && response.data.status) {
        const fetchedSlides = response.data.slides || [];
        const matchingSlides = fetchedSlides.filter(
          (slide: any) => slide.type?.toLowerCase() === buyerType.toLowerCase(),
        );
        const slidesToUse = (
          matchingSlides.length > 0 ? matchingSlides : fetchedSlides
        ).slice();
        slidesToUse.sort((a: any, b: any) => {
          const indexA = a.indexId != null ? Number(a.indexId) : 999999;
          const indexB = b.indexId != null ? Number(b.indexId) : 999999;
          return indexA - indexB;
        });
        setBannerSlides(slidesToUse);
      }
    } catch (err) {
      console.error("Failed to load banner slides from backend:", err);
    } finally {
      setLoadingBanners(false);
    }
  };

  const fetchPackages = async () => {
    if (!isRetail) {
      setShopItems([]);
      return;
    }
    try {
      setLoadingProducts(true);
      const response = await productService.getAllPackages(buyerType);
      if (response.data && response.data.status) {
        const packages = (response.data?.product || []).map((item: any) => ({
          ...item,
          type: "package",
        }));
        setShopItems(packages);
      } else {
        setShopItems([]);
      }
    } catch (error) {
      console.error("Failed to load packages from backend:", error);
      setShopItems([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Search products (including disabled ones) and, for Retail, packages
  const fetchSearchResults = async (query: string): Promise<ShopItem[]> => {
    const response = await productService.getProductsByCategory(
      "",
      buyerType,
      query,
      true,
    );

    let results: ShopItem[] = [];
    if (response.data?.status && response.data.products) {
      results = response.data.products.map((item: any) => ({
        ...item,
        type: "product",
      }));
    }

    if (isRetail) {
      try {
        const pkgResponse = await productService.getAllPackages(buyerType);
        if (pkgResponse.data?.status && pkgResponse.data.product) {
          const packages = pkgResponse.data.product
            .filter((pkg: any) =>
              (pkg.displayName || pkg.packageName || "")
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((item: any) => ({ ...item, type: "package" }));
          results = [...packages, ...results];
        }
      } catch (err) {
        console.log("Package search error:", err);
      }
    }

    return results;
  };

  const getSelectedCategoryProducts = async (
    categoryId: string,
    currentBuyerType = buyerType,
  ) => {
    try {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      setSearchQuery("");
      setSelectedCategoryId(categoryId);
      setLoadingProducts(true);

      if (categoryId === "Packages") {
        if (!isRetail) {
          setShopItems([]);
          return;
        }
        const response = await productService.getAllPackages(currentBuyerType);
        const packages = response.data?.status
          ? (response.data.product || []).map((item: any) => ({
            ...item,
            type: "package",
          }))
          : [];
        setShopItems(packages);
        return;
      }

      const response = await productService.getProductsByCategory(
        categoryId,
        currentBuyerType,
        undefined,
        true,
      );
      const products = response.data?.status
        ? (response.data.products || []).map((item: any) => ({
          ...item,
          type: "product",
        }))
        : [];
      setShopItems(products);
    } catch (error) {
      console.error("Failed to load category products:", error);
      setShopItems([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    Keyboard.dismiss();
    getSelectedCategoryProducts(selectedCategoryId);
  }, [selectedCategoryId, buyerType]);

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    const query = text.trim();
    if (!query) {
      getSelectedCategoryProducts(selectedCategoryId);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setLoadingProducts(true);
        setShopItems(await fetchSearchResults(query));
      } catch (error) {
        console.error("Search failed:", error);
        setShopItems([]);
      } finally {
        setLoadingProducts(false);
      }
    }, 350);
  };

  useEffect(() => {
    fetchBanners();
    if (route.params?.categoryId) return;
    if (isRetail) {
      setSelectedCategoryId("Packages");
      fetchPackages();
    } else {
      setSelectedCategoryId("Vegetables");
      getSelectedCategoryProducts("Vegetables", buyerType);
    }
  }, [buyerType, isRetail]);

  useEffect(() => {
    const requestedCategory = route.params?.categoryId;
    if (!requestedCategory) return;
    const targetCategory =
      requestedCategory === "Packages" && !isRetail
        ? "Vegetables"
        : requestedCategory;
    navigation.setParams({ categoryId: undefined });
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    getSelectedCategoryProducts(targetCategory, buyerType);
  }, [route.params?.categoryId, buyerType, isRetail, navigation]);

  useEffect(() => {
    const handleRefreshItems = () => {
      const query = searchQuery.trim();
      if (query) {
        fetchSearchResults(query)
          .then(setShopItems)
          .catch(() => { });
      } else if (selectedCategoryId === "Packages" && isRetail) {
        fetchPackages();
      } else {
        getSelectedCategoryProducts(selectedCategoryId, buyerType);
      }
    };

    const unsubscribeCatalog = socketService.onCatalogUpdate((data) => {
      console.log("📦 [HomeScreen] Catalog update received:", data);
      handleRefreshItems();
    });

    const unsubscribeNotif = socketService.onNewNotification(() => {
      fetchReadyToConfirmOrder();
    });

    return () => {
      unsubscribeCatalog();
      unsubscribeNotif?.();
    };
  }, [
    selectedCategoryId,
    buyerType,
    isRetail,
    searchQuery,
    fetchReadyToConfirmOrder,
  ]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const promises: Promise<any>[] = [
        fetchBanners(),
        fetchReadyToConfirmOrder(),
      ];

      if (userToken) {
        promises.push(
          customerService
            .getAccountDetails()
            .then(async (response) => {
              const data = response.data?.data;
              if (!data) return;
              const updatedProfile = {
                firstName: data.firstName || userProfile?.firstName || "",
                lastName: data.lastName || userProfile?.lastName || "",
                title: data.title || userProfile?.title,
                image:
                  data.image !== undefined ? data.image : userProfile?.image,
                buyerType: data.buyerType || userProfile?.buyerType || "Retail",
                email: data.email || userProfile?.email || "",
                phoneNumber:
                  data.phoneNumber || userProfile?.phoneNumber || "",
                firstTimeUser: userProfile?.firstTimeUser ?? 0,
                id: data.id || userProfile?.id,
                creditBalance: Number(data.creditBalance || 0),
              };
              dispatch(updateUserProfile(updatedProfile));
              await AsyncStorage.setItem(
                "userProfile",
                JSON.stringify(updatedProfile),
              );
            })
            .catch(() => { }),
        );

        // Also refresh the cart from backend
        promises.push(
          cartService
            .getUserCart()
            .then((dbCartRes) => {
              if (isCartSyncingRef.current || isGlobalCartSyncingRef.current)
                return;
              if (dbCartRes.data?.status && dbCartRes.data?.data) {
                dispatch(
                  setCartFromBackend({
                    products: dbCartRes.data.data.products || [],
                    packages: dbCartRes.data.data.packages || [],
                    cartUserId: userProfile?.id ?? null,
                  }),
                );
              }
            })
            .catch(() => { }),
        );
      }

      const query = searchQuery.trim();
      if (query) {
        promises.push(
          fetchSearchResults(query)
            .then(setShopItems)
            .catch(() => { }),
        );
      } else if (selectedCategoryId === "Packages" && isRetail) {
        promises.push(fetchPackages());
      } else {
        promises.push(
          getSelectedCategoryProducts(selectedCategoryId, buyerType),
        );
      }

      await Promise.all(promises);
    } catch (error) {
      console.error("Failed to refresh home screen:", error);
    } finally {
      setRefreshing(false);
    }
  }, [
    buyerType,
    isRetail,
    selectedCategoryId,
    searchQuery,
    userToken,
    userProfile,
    dispatch,
  ]);

  // Hide out-of-stock products when the toggle is on, then sort
  const sortedItems = useMemo(() => {
    const visibleItems = hideOutOfStock
      ? shopItems.filter((item) => !isOutOfStockItem(item))
      : shopItems;
    return sortShopItems(visibleItems);
  }, [shopItems, hideOutOfStock]);

  const itemRows: ShopItem[][] = [];
  for (let i = 0; i < sortedItems.length; i += 2) {
    itemRows.push(sortedItems.slice(i, i + 2));
  }

  const handleProfileNavigation = useCallback(() => {
    if (!userToken) {
      setShowAuthModal(true);
      return;
    }
    navigation.navigate("Profile");
  }, [navigation, userToken]);

  const handleMyCartNavigation = useCallback(() => {
    if (!userToken) {
      setShowAuthModal(true);
      return;
    }
    navigation.navigate("MyCart");
  }, [navigation, userToken]);

  const handleOpenOrderConfirmation = useCallback(
    (readyOrd: NonNullable<typeof readyOrder>) => {
      if (!readyOrd?.orderId && !readyOrd?.processOrderId) return;
      const targetOrderId = String(readyOrd.processOrderId || readyOrd.orderId);
      navigation.navigate("OrderConfirmation", {
        orderId: targetOrderId,
        parentOrderId: String(readyOrd.orderId),
        processOrderId: readyOrd.processOrderId ?? null,
        sheduleDate: readyOrd.sheduleDate,
        isRecurring: Boolean(readyOrd.isRecurring),
      });
    },
    [navigation],
  );

  // Releases the local cart-sync lock shortly after a request finishes
  const releaseCartLock = () => {
    setTimeout(() => {
      isCartSyncingRef.current = false;
    }, 1000);
  };

  const handleToggleUnit = useCallback(
    (productId: number, unit: "g" | "kg") => {
      if (!userToken) {
        setShowAuthModal(true);
        return;
      }
      const item = cartProducts.find(
        (p: ProductCartItem) => p.id === productId,
      );
      if (!item || item.unit === unit) return;
      isCartSyncingRef.current = true;
      dispatch(changeProductUnit({ id: productId, newUnit: unit }));
      showToast("Cart Updated");
      const newWeight =
        unit === "kg"
          ? parseFloat((item.weight / 1000).toFixed(3))
          : Math.round(item.weight * 1000);
      cartService
        .syncCartProduct(productId, newWeight, unit)
        .catch((err) => console.error("Cart DB sync error:", err))
        .finally(releaseCartLock);
    },
    [dispatch, showToast, userToken, cartProducts],
  );

  const handleIncrement = useCallback(
    (productId: number) => {
      if (!userToken) {
        setShowAuthModal(true);
        return;
      }
      const item = cartProducts.find(
        (p: ProductCartItem) => p.id === productId,
      );
      if (item && item.maxWeight != null && item.weight >= item.maxWeight) {
        showToast(`Maximum limit of ${item.maxWeight} ${item.unit} reached`);
        return;
      }
      isCartSyncingRef.current = true;
      dispatch(increaseProductWeight(productId));
      showToast("Cart Updated");
      if (!item) {
        isCartSyncingRef.current = false;
        return;
      }
      const nextW =
        item.unit === "kg"
          ? parseFloat((item.weight + item.step).toFixed(3))
          : Math.round(item.weight + item.step);
      const newWeight =
        item.maxWeight != null ? Math.min(item.maxWeight, nextW) : nextW;
      cartService
        .syncCartProduct(productId, newWeight, item.unit)
        .catch((err) => console.error("Cart DB sync error:", err))
        .finally(releaseCartLock);
    },
    [dispatch, showToast, userToken, cartProducts],
  );

  const handleDecrement = useCallback(
    (productId: number) => {
      if (!userToken) {
        setShowAuthModal(true);
        return;
      }
      isCartSyncingRef.current = true;
      const existing = cartProducts.find(
        (p: ProductCartItem) => p.id === productId,
      );

      if (existing && existing.weight <= existing.minimumWeight) {
        dispatch(removeProduct(productId));
        setAddTimeSnapshots((prev) => {
          const next = { ...prev };
          delete next[productId];
          return next;
        });
        showToast("Removed from cart");
        cartService
          .removeCartProduct(productId)
          .catch((err) => console.error("Cart DB sync error:", err))
          .finally(releaseCartLock);
        return;
      }

      dispatch(decreaseProductWeight(productId));
      showToast("Cart Updated");
      if (!existing) {
        isCartSyncingRef.current = false;
        return;
      }
      const decremented =
        existing.unit === "kg"
          ? parseFloat((existing.weight - existing.step).toFixed(3))
          : Math.round(existing.weight - existing.step);
      const newWeight = Math.max(existing.minimumWeight, decremented);
      cartService
        .syncCartProduct(productId, newWeight, existing.unit)
        .catch((err) => console.error("Cart DB sync error:", err))
        .finally(releaseCartLock);
    },
    [dispatch, cartProducts, showToast, userToken],
  );

  const handleAddProduct = useCallback(
    async (product: ProductType) => {
      if (!userToken) {
        setShowAuthModal(true);
        return;
      }
      if (isOutOfStockItem(product) || addingItemId === product.id) return;
      setAddingItemId(product.id);
      isCartSyncingRef.current = true;

      const rawStartValue = parseFloat(String(product.startValue ?? "1")) || 1;
      const initialUnit: "g" | "kg" = normalizeUnit(product.unitType);

      const initialWeight =
        initialUnit === "g"
          ? Math.round(rawStartValue * 1000)
          : parseFloat(rawStartValue.toFixed(3));

      const rawChangeBy =
        product.changeby != null &&
          String(product.changeby).trim() !== "" &&
          parseFloat(String(product.changeby)) > 0
          ? parseFloat(String(product.changeby))
          : rawStartValue;

      const step =
        initialUnit === "g"
          ? Math.round(rawChangeBy * 1000)
          : parseFloat(rawChangeBy.toFixed(3));

      const rawMaxQuantity =
        product.maxQuantity != null &&
          String(product.maxQuantity).trim() !== "" &&
          parseFloat(String(product.maxQuantity)) > 0
          ? parseFloat(String(product.maxQuantity))
          : null;

      const maxWeight =
        rawMaxQuantity != null
          ? initialUnit === "g"
            ? Math.round(rawMaxQuantity * 1000)
            : parseFloat(rawMaxQuantity.toFixed(3))
          : undefined;

      const normalPerUnit = parseFloat(String(product.normalPrice)) || 0;
      const discountedPerUnit =
        product.discountedPrice != null
          ? parseFloat(String(product.discountedPrice))
          : null;

      const hasDiscount =
        discountedPerUnit != null &&
        discountedPerUnit > 0 &&
        discountedPerUnit < normalPerUnit;

      const effectiveUnitPrice = hasDiscount
        ? discountedPerUnit
        : normalPerUnit;

      dispatch(
        addProduct({
          id: product.id,
          name: product.displayName,
          image: product.image,
          price: normalPerUnit,
          normalPrice: normalPerUnit,
          discountedPrice: discountedPerUnit || undefined,
          comPrice:
            product.comPrice != null
              ? parseFloat(String(product.comPrice))
              : undefined,
          weight: initialWeight,
          unit: initialUnit,
          minimumWeight: initialWeight,
          maxWeight: maxWeight,
          maxQuantity: rawMaxQuantity ?? undefined,
          step: step,
        }),
      );

      setAddTimeSnapshots((prev) => ({
        ...prev,
        [product.id]: {
          weight: initialWeight,
          unit: initialUnit,
          price: effectiveUnitPrice,
        },
      }));

      setExpandedItemId(product.id);
      showToast("Added to Cart");

      try {
        await cartService.syncCartProduct(
          product.id,
          initialWeight,
          initialUnit,
        );
      } catch (err) {
        console.error("Cart DB sync error:", err);
      }

      setTimeout(() => {
        setAddingItemId(null);
        isCartSyncingRef.current = false;
      }, 400);
    },
    [dispatch, showToast, userToken, addingItemId],
  );

  const navigateToViewPackage = useCallback(
    (pkg: PackageType) => {
      Keyboard.dismiss();
      navigation.navigate("ViewPackage", {
        packageId: pkg.id,
        packageName: pkg.displayName,
        image: pkg.image,
        price: parseFloat(pkg.subTotal) || 0,
        packageType: pkg.packageType,
        endDate: pkg.endDate,
        quarterlyPrice: Number(pkg.quarterlyPrice) || 0,
        halfYearPrice: Number(pkg.halfYearPrice) || 0,
        annualPrice: Number(pkg.annualPrice) || 0,
      });
    },
    [navigation],
  );

  const renderOutOfStockCard = (product: ProductType) => {
    const startValue = parseFloat(String(product.startValue ?? "1")) || 1;
    const weightText =
      normalizeUnit(product.unitType) === "g"
        ? `${Math.round(startValue * 1000)} g`
        : `${startValue} kg`;

    const normal = parseFloat(String(product.normalPrice)) || 0;
    const discounted = parseFloat(String(product.discountedPrice ?? 0)) || 0;
    const useDiscount =
      discounted > 0 && discounted < normal && product.displayType !== "D&AP";
    const price = (useDiscount ? discounted : normal) * startValue;

    return (
      <View key={`product-${product.id}`} className="flex-1">
        <View
          className="flex-1 bg-[#F4F3F3] pt-4 pb-8 px-3 items-center mx-2 relative mb-6"
          style={{
            minHeight: CARD_HEIGHT_DEFAULT,
            borderTopLeftRadius: 100,
            borderTopRightRadius: 100,
            borderBottomLeftRadius: 18,
            borderBottomRightRadius: 18,
          }}
        >
          <View className="w-28 h-28 rounded-full bg-white items-center justify-center shadow-sm border border-gray-100">
            <Image
              source={{ uri: product.image }}
              className="w-20 h-20"
              resizeMode="contain"
              style={{ opacity: 0.6 }}
            />
          </View>

          <Text
            numberOfLines={2}
            className="text-[#8A8A8E] font-bold text-[13px] text-center mt-1 w-full"
          >
            {product.displayName}
          </Text>
          <Text className="text-[#9A9A9E] text-[11px] mt-0.5 text-center">
            {weightText}
          </Text>
          <Text className="text-[#8A8A8E] font-extrabold text-sm mt-0.5 text-center">
            Rs. {formatPrice(price)}
          </Text>

          <View
            className="h-9 px-4 rounded-full bg-[#E9E9EE] items-center justify-center absolute -bottom-4"
            style={{ elevation: 2 }}
          >
            <Text className="text-[#475469] text-xs font-bold">
              Out of Stock
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar backgroundColor="#ffffff" barStyle="dark-content" />
      {/* Top Cart Toast Notification */}
      <CartToast visible={toastVisible} message={toastMessage} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
        className="flex-1"
        stickyHeaderIndices={[searchStickyIndex]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={Keyboard.dismiss}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#FF9114"]}
            tintColor="#FF9114"
          />
        }
      >
        {/* Top Header */}
        <HomeHeader onPressProfile={handleProfileNavigation} />

        {/* Ready To Confirm Order Banner */}
        {showReadyBanner && (
          <ReadyToConfirmBanner
            order={readyOrder!}
            onPress={() => handleOpenOrderConfirmation(readyOrder!)}
          />
        )}

        {/* Dynamic Image Slides (Banners) */}
        {loadingBanners ? (
          <BannerSkeleton />
        ) : (
          <HomeBannerSlider bannerSlides={bannerSlides} />
        )}

        {/* Search Bar (sticky) */}
        <View
          onLayout={(e) => {
            searchBarY.current = e.nativeEvent.layout.y;
          }}
          style={{
            backgroundColor: "#FFFFFF",
            paddingTop: searchStuck ? 8 : 20,
            paddingBottom: 8,
            zIndex: 20,
            elevation: searchStuck ? 4 : 0,
          }}
        >
          <View
            className="flex-row items-center bg-white border border-[#E5E5EA] rounded-full px-5 mx-6 shadow-sm"
            style={{ height: 50 }}
          >
            <Ionicons
              name="search-outline"
              size={20}
              color="#8E8E93"
              style={{ marginRight: 10 }}
            />
            <TextInput
              placeholder="Search Product..."
              className="text-black text-sm flex-1 font-semibold p-0"
              placeholderTextColor="#848484"
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              onFocus={() => {
                scrollRef.current?.scrollTo({
                  y: searchBarY.current,
                  animated: true,
                });
              }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} activeOpacity={0.7}>
                <Ionicons name="close-circle" size={20} color="#8E8E93" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Shop By Categories */}
        <View className="mt-4">
          <Text className="text-black text-lg font-black px-6 mb-4">
            Shop By Categories
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingVertical: 6,
              gap: 12,
            }}
            className="flex-row"
          >
            {visibleCategories.map((category) => {
              const isActive = category.id === selectedCategoryId;
              return (
                <TouchableOpacity
                  key={category.id}
                  activeOpacity={0.9}
                  onPress={() => {
                    Keyboard.dismiss();
                    getSelectedCategoryProducts(category.id);
                  }}
                  style={{
                    width: 76,
                    height: 98,
                    backgroundColor: isActive ? category.activeBg : "#FFFFFF",
                    borderWidth: 1.2,
                    borderColor: isActive
                      ? category.activeBg
                      : category.borderColor,
                    borderTopLeftRadius: 38,
                    borderTopRightRadius: 38,
                    borderBottomLeftRadius: 18,
                    borderBottomRightRadius: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingTop: 4,
                    paddingBottom: 4,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                >
                  {/* Circular image wrapper */}
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: isActive ? "#FFFFFF" : category.circleBg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Image
                      source={CATEGORY_IMAGES[category.id]}
                      style={{ width: 28, height: 28 }}
                      resizeMode="contain"
                    />
                  </View>
                  {/* Text inside the card */}
                  <Text
                    numberOfLines={1}
                    style={{
                      fontWeight: "500",
                      color: isActive ? "#FFFFFF" : "#1E1E1E",
                      textAlign: "center",
                      marginTop: 6,
                      fontSize: 12,
                    }}
                  >
                    {category.name && category.name.length > 7
                      ? `${category.name.slice(0, 7)}...`
                      : category.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Hide out of stock toggle (below categories, right aligned) */}
          <View className="flex-row justify-end px-6 mt-4">
            <OutOfStockToggle
              value={hideOutOfStock}
              onChange={setHideOutOfStock}
            />
          </View>
        </View>

        {searchQuery.trim().length > 0 && (
          <View className="flex-row items-center justify-between px-6 mt-6">
            <Text className="text-black text-base font-bold">
              Results for "{searchQuery.trim()}" ({sortedItems.length})
            </Text>
            <TouchableOpacity onPress={handleClearSearch} activeOpacity={0.7}>
              <Text className="text-[#FB4300] text-sm font-bold">Clear</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Product Grid */}
        {loadingProducts ? (
          <ProductGridSkeleton />
        ) : itemRows.length === 0 ? (
          searchQuery.trim().length > 0 ? (
            <View className="items-center justify-center py-10 px-6">
              <NoDataFound
                message={`No products found matching "${searchQuery.trim()}"`}
              />
            </View>
          ) : (
            <View className="items-center justify-center py-10 px-6">
              <Image
                source={require("@/assets/images/order/no-replce-products.webp")}
                style={{ width: 56, height: 56 }}
                resizeMode="contain"
              />
              <Text className="text-[#8A8A8A] text-[14px] mt-3">
                No products found in this category
              </Text>
            </View>
          )
        ) : (
          <View className="mt-8 px-4">
            {itemRows.map((row, rowIndex) => {
              const rowHasStruck = row.some(hasStruckPrice);
              return (
                <View
                  key={rowIndex}
                  className="flex-row justify-between mb-4 items-stretch"
                >
                  {row.map((product) => {
                    if (product.type === "product" && isOutOfStockItem(product)) {
                      return renderOutOfStockCard(product);
                    }

                    const isProduct = product.type === "product";
                    const isPackage = product.type === "package";
                    const cartItem = isProduct
                      ? cartProducts.find(
                        (p: ProductCartItem) => p.id === product.id,
                      )
                      : null;

                    const isExpanded = product.id === expandedItemId;
                    const itemKey = `${product.type}-${product.id}`;
                    const isLongName = !!longNameMap[itemKey];

                    const rawStartValue = isProduct
                      ? parseFloat(String(product.startValue ?? "1")) || 1
                      : 1;
                    const normUnit = isProduct
                      ? normalizeUnit(product.unitType)
                      : "g";

                    const displayWeightText = isProduct
                      ? normUnit === "g"
                        ? `${Math.round(rawStartValue * 1000)} g`
                        : `${rawStartValue} kg`
                      : "";

                    const normalPerUnit = isProduct
                      ? parseFloat(String(product.normalPrice)) || 0
                      : 0;
                    const discountedPerUnit =
                      isProduct && product.discountedPrice != null
                        ? parseFloat(String(product.discountedPrice))
                        : null;

                    const hasDiscount =
                      isProduct &&
                      discountedPerUnit != null &&
                      discountedPerUnit > 0 &&
                      discountedPerUnit < normalPerUnit;

                    const displayType = isProduct
                      ? ((product as any).displayType as
                        | DisplayType
                        | undefined)
                      : undefined;

                    const showDiscountBadge =
                      hasDiscount &&
                      (displayType === "AP&SP&D" ||
                        displayType === "D&AP" ||
                        !displayType);

                    const discountPercent =
                      isProduct &&
                        (product as any).discount != null &&
                        Number((product as any).discount) > 0
                        ? (product as any).discount
                        : hasDiscount && normalPerUnit > 0
                          ? Math.round(
                            ((normalPerUnit - discountedPerUnit!) /
                              normalPerUnit) *
                            100,
                          )
                          : null;

                    const showStruckNormalPrice =
                      hasDiscount &&
                      (displayType === "AP&SP&D" ||
                        displayType === "AP&SP" ||
                        !displayType);

                    const startNormalPrice = isProduct
                      ? normalPerUnit * rawStartValue
                      : 0;
                    const startDiscountedPrice =
                      isProduct && discountedPerUnit != null
                        ? discountedPerUnit * rawStartValue
                        : startNormalPrice;

                    const basePrice = isProduct
                      ? hasDiscount && displayType !== "D&AP"
                        ? startDiscountedPrice
                        : startNormalPrice
                      : parseFloat(String(product.subTotal)) || 0;

                    const weightMultiplier = cartItem
                      ? cartItem.unit === "kg"
                        ? cartItem.weight
                        : cartItem.weight / 1000
                      : 1;

                    let effectiveCartUnitPrice: number;
                    if (cartItem) {
                      const _cd = cartItem.discountedPrice;
                      const _cn = cartItem.normalPrice;
                      const _cp = cartItem.price;
                      const _notDAP = displayType !== "D&AP";
                      if (
                        _cd != null &&
                        _cd > 0 &&
                        _cn != null &&
                        _cd < _cn &&
                        _notDAP
                      ) {
                        effectiveCartUnitPrice = _cd;
                      } else if (
                        _cd != null &&
                        _cd > 0 &&
                        _cp != null &&
                        _cd < _cp &&
                        _notDAP
                      ) {
                        effectiveCartUnitPrice = _cd;
                      } else {
                        effectiveCartUnitPrice = _cn != null ? _cn : (_cp ?? 0);
                      }
                    } else {
                      effectiveCartUnitPrice =
                        hasDiscount && displayType !== "D&AP"
                          ? discountedPerUnit!
                          : normalPerUnit;
                    }
                    const calculatedProductPrice = cartItem
                      ? effectiveCartUnitPrice * weightMultiplier
                      : basePrice;
                    const isMinimum = cartItem
                      ? cartItem.weight <= cartItem.minimumWeight
                      : false;
                    const isItemAtMax =
                      cartItem && cartItem.maxWeight != null
                        ? cartItem.weight >= cartItem.maxWeight
                        : false;

                    return (
                      <TouchableOpacity
                        key={itemKey}
                        activeOpacity={0.9}
                        className="flex-1"
                        onPress={() => {
                          if (product.type === "package") {
                            navigateToViewPackage(product as PackageType);
                          } else {
                            Keyboard.dismiss();
                            navigation.navigate("ViewProduct", {
                              product: product,
                            });
                          }
                        }}
                      >
                        <View
                          className="flex-1 bg-[#F4F3F3] pt-4 pb-8 px-3 items-center mx-2 relative mb-6"
                          style={{
                            minHeight: isLongName
                              ? CARD_HEIGHT_LONG_NAME
                              : CARD_HEIGHT_DEFAULT,
                            borderTopLeftRadius: 100,
                            borderTopRightRadius: 100,
                            borderBottomLeftRadius: 18,
                            borderBottomRightRadius: 18,
                          }}
                        >
                          {isProduct &&
                            showDiscountBadge &&
                            discountPercent != null &&
                            (() => {
                              const label = `${discountPercent}%`;
                              const SIZE = 38;

                              let fontSize = 11;
                              if (label.length === 4) fontSize = 10;
                              if (label.length >= 5) fontSize = 9;

                              return (
                                <View
                                  style={{
                                    position: "absolute",
                                    top: 15,
                                    left: 4,
                                    width: SIZE,
                                    height: SIZE,
                                    borderRadius: SIZE / 2,
                                    backgroundColor: "#F34261",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    zIndex: 10,
                                  }}
                                >
                                  <Text
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.6}
                                    allowFontScaling={false}
                                    style={{
                                      fontSize,
                                      fontWeight: "700",
                                      color: "#FFF",
                                      textAlign: "center",
                                      includeFontPadding: false,
                                    }}
                                  >
                                    {label}
                                  </Text>
                                </View>
                              );
                            })()}

                          <View className="w-28 h-28 rounded-full bg-white items-center justify-center shadow-sm border border-gray-100">
                            <Image
                              source={{ uri: product?.image! }}
                              className="w-20 h-20"
                              resizeMode="contain"
                            />
                          </View>

                          {/* Product Details */}
                          <View style={{ width: "100%", marginTop: 4 }}>
                            <Text
                              numberOfLines={2}
                              ellipsizeMode="tail"
                              onTextLayout={(e) => {
                                const isMulti = e.nativeEvent.lines.length > 1;
                                setLongNameMap((prev) =>
                                  prev[itemKey] === isMulti
                                    ? prev
                                    : { ...prev, [itemKey]: isMulti },
                                );
                              }}
                              style={{
                                color: "#000000",
                                fontWeight: "bold",
                                fontSize: 13,
                                textAlign: "center",
                              }}
                            >
                              {product?.displayName}
                            </Text>
                          </View>

                          {/* PRODUCT CARD: Not in cart */}
                          {isProduct && !cartItem && (
                            <>
                              <Text className="text-[#5A5859] text-[11px] mt-0.5 text-center">
                                {displayWeightText}
                              </Text>

                              {rowHasStruck && (
                                <View
                                  style={{
                                    height: 16,
                                    justifyContent: "center",
                                    marginTop: 2,
                                  }}
                                >
                                  {showStruckNormalPrice && (
                                    <StruckPrice
                                      text={`Rs. ${formatPrice(startNormalPrice)}`}
                                    />
                                  )}
                                </View>
                              )}

                              <Text className="text-[#000000] font-extrabold text-sm mt-0.5 text-center">
                                Rs. {formatPrice(basePrice)}
                              </Text>

                              {/* Black Circular Add Button */}
                              <TouchableOpacity
                                activeOpacity={0.8}
                                disabled={addingItemId === product.id}
                                onPress={() => {
                                  handleAddProduct(product as ProductType);
                                }}
                                className="w-10 h-10 rounded-full bg-black items-center justify-center absolute -bottom-5"
                                style={{
                                  shadowColor: "#000",
                                  shadowOffset: { width: 0, height: 4 },
                                  shadowOpacity: 0.3,
                                  shadowRadius: 4,
                                  elevation: 5,
                                }}
                              >
                                {addingItemId === product.id ? (
                                  <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                  />
                                ) : (
                                  <Ionicons
                                    name="add"
                                    size={22}
                                    color="#FFFFFF"
                                  />
                                )}
                              </TouchableOpacity>
                            </>
                          )}

                          {/* PRODUCT CARD: In cart, EXPANDED */}
                          {isProduct && cartItem && isExpanded && (
                            <>
                              {/* Unit Switcher: kg vs g */}
                              <View className="flex-row items-center justify-center mt-2 mb-1">
                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  onPress={(e) => {
                                    e.stopPropagation();
                                    handleToggleUnit(product.id, "kg");
                                  }}
                                  style={{
                                    backgroundColor:
                                      cartItem.unit === "kg"
                                        ? "#FF9114"
                                        : "#FFC179",
                                    width: 38,
                                    height: 22,
                                    borderRadius: 11,
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <Text
                                    style={{
                                      color: "#FFFFFF",
                                      fontSize: 12,
                                      fontWeight: "bold",
                                      textAlign: "center",
                                      textAlignVertical: "center",
                                      includeFontPadding: false,
                                    }}
                                  >
                                    kg
                                  </Text>
                                </TouchableOpacity>

                                <View
                                  style={{
                                    height: 22,
                                    justifyContent: "center",
                                    alignItems: "center",
                                    marginHorizontal: 6,
                                  }}
                                >
                                  <FontAwesome6
                                    name="arrows-left-right"
                                    size={13}
                                    color="#000000"
                                  />
                                </View>

                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  onPress={(e) => {
                                    e.stopPropagation();
                                    handleToggleUnit(product.id, "g");
                                  }}
                                  style={{
                                    backgroundColor:
                                      cartItem.unit === "g"
                                        ? "#FF9114"
                                        : "#FFC179",
                                    width: 38,
                                    height: 22,
                                    borderRadius: 11,
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <Text
                                    style={{
                                      color: "#FFFFFF",
                                      fontSize: 12,
                                      fontWeight: "bold",
                                      textAlign: "center",
                                      textAlignVertical: "center",
                                      includeFontPadding: false,
                                    }}
                                  >
                                    g
                                  </Text>
                                </TouchableOpacity>
                              </View>

                              {/* Quantity Selector Capsule */}
                              <View className="flex-row items-center justify-between bg-[#F4F3F3] border border-[#A3A3A3] rounded-full px-1.5 py-1 w-full max-w-[130px] mt-3 shadow-sm">
                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  onPress={(e) => {
                                    e.stopPropagation();
                                    handleDecrement(product.id);
                                  }}
                                  className="w-6 h-6 rounded-full bg-black items-center justify-center"
                                >
                                  {isMinimum ? (
                                    <FontAwesome6
                                      name="trash"
                                      size={13}
                                      color="#FFFFFF"
                                    />
                                  ) : (
                                    <Ionicons
                                      name="remove"
                                      size={14}
                                      color="#FFFFFF"
                                    />
                                  )}
                                </TouchableOpacity>

                                <Text className="text-black font-bold text-[12px]">
                                  {cartItem.weight} {cartItem.unit}
                                </Text>

                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  disabled={isItemAtMax}
                                  onPress={(e) => {
                                    e.stopPropagation();
                                    handleIncrement(product.id);
                                  }}
                                  className={`w-6 h-6 rounded-full items-center justify-center ${isItemAtMax ? "bg-gray-300" : "bg-black"
                                    }`}
                                >
                                  <Ionicons
                                    name="add"
                                    size={14}
                                    color="#FFFFFF"
                                  />
                                </TouchableOpacity>
                              </View>

                              <Text className="text-black font-extrabold text-sm mt-2 text-center">
                                Rs. {formatPrice(calculatedProductPrice)}
                              </Text>
                            </>
                          )}

                          {/* PRODUCT CARD: In cart, COLLAPSED */}
                          {isProduct && cartItem && !isExpanded && (
                            <>
                              <Text className="text-[#5A5859] text-[11px] mt-0.5 text-center">
                                {displayWeightText}
                              </Text>

                              {rowHasStruck && (
                                <View
                                  style={{
                                    height: 16,
                                    justifyContent: "center",
                                    marginTop: 2,
                                  }}
                                >
                                  {showStruckNormalPrice && (
                                    <StruckPrice
                                      text={`Rs. ${formatPrice(startNormalPrice)}`}
                                    />
                                  )}
                                </View>
                              )}

                              <Text className="text-[#000000] font-extrabold text-sm mt-0.5 text-center">
                                Rs. {formatPrice(basePrice)}
                              </Text>

                              {/* Plus Button — re-expand this card */}
                              <TouchableOpacity
                                activeOpacity={0.8}
                                disabled={addingItemId === product.id}
                                onPress={() => {
                                  setExpandedItemId(product.id);
                                }}
                                className="w-10 h-10 rounded-full bg-black items-center justify-center absolute -bottom-5"
                                style={{
                                  shadowColor: "#000",
                                  shadowOffset: { width: 0, height: 4 },
                                  shadowOpacity: 0.3,
                                  shadowRadius: 4,
                                  elevation: 5,
                                }}
                              >
                                <Ionicons
                                  name="add"
                                  size={22}
                                  color="#FFFFFF"
                                />
                              </TouchableOpacity>
                            </>
                          )}

                          {/* PACKAGE CARD */}
                          {isPackage && (
                            <>
                              <Text className="text-black font-extrabold text-sm mt-2 text-center">
                                Rs. {formatPrice(basePrice)}
                              </Text>

                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => {
                                  navigateToViewPackage(product as PackageType);
                                }}
                                className="w-10 h-10 rounded-full bg-black items-center justify-center absolute -bottom-5"
                                style={{
                                  shadowColor: "#000",
                                  shadowOffset: { width: 0, height: 4 },
                                  shadowOpacity: 0.3,
                                  shadowRadius: 4,
                                  elevation: 5,
                                }}
                              >
                                <Ionicons
                                  name="add"
                                  size={22}
                                  color="#FFFFFF"
                                />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  {row.length === 1 && <View className="flex-1" />}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating View Cart Button */}
      <ViewCartPopup
        visible={totalCartItems > 0}
        itemCount={totalCartItems}
        onPress={handleMyCartNavigation}
      />

      {/* Floating Bottom Navigation Bar */}
      <BottomNavigation
        activeScreen="Home"
        navigation={navigation}
        onRequireAuth={() => setShowAuthModal(true)}
      />
      {/* Guest Authentication Modal */}
      <AuthPromptModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        navigation={navigation}
      />
    </View>
  );
};

export default Home;