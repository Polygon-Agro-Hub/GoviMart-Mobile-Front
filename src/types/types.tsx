import type { PackageMeta } from "@/store/packageReviewSlice";
// ─── Navigation Route Params ─────────────────────────────────────────────────

export interface CheckoutDetails {
  deliveryMethod: "home" | "pickup";
  title?: string;
  fullName?: string;
  phoneCode1?: string;
  phone1?: string;
  phoneCode2?: string;
  phone2?: string;
  // Home delivery fields
  buildingType?: "house" | "apartment";
  cityName?: string;
  companycenterId?: number;
  houseNo?: string;
  street?: string;
  buildingNo?: string;
  buildingName?: string;
  flatNumber?: string;
  floorNumber?: string;
  saveAs?: string;
  // Pickup fields
  centerId?: number;
  centreName?: string;
  // Schedule fields
  scheduleType?: string;
  deliveryDate?: string;
  buyerType?: string;
  earliestDeliveryDate?: string | null;
  hasPackageUnavailableOnEarliest?: boolean;
  timeSlot?: string;
  recurringDays?: string[];
  validityWeeks?: string;
  calculatedOrders?: { index: number; label: string; date: string }[];
  // Geo
  geoLatitude?: number;
  geoLongitude?: number;
  // Coupon
  isCoupon?: boolean;
  couponId?: number | null;
  couponValue?: number;
  couponType?: string;
  couponCode?: string | null;
}

export interface OrderContext {
  cartId?: number;
  grandTotal?: number;
  packageTotal?: number;
  productTotal?: number;
  discount?: number;
  packages?: any[];
  additionalItems?: any[];
  deliveryCharge?: number;
  buyerType?: string;
  isFinalizeImdt?: number;
  deliveryMethod?: "home" | "pickup" | string;
  checkoutDetails?: CheckoutDetails;
  paymentMethod?: "cash" | "card" | string;
  creditBalance?: number;
  creditPaid?: number;
  moneyPaid?: number;
  isCoupon?: boolean;
  couponId?: number | null;
  couponValue?: number;
  couponDiscount?: number;
  couponType?: string;
  couponCode?: string;
  isFreeDeliveryCoupon?: boolean;
  appliedCoupon?: any;
  savedCard?: any;
  isSubscription?: boolean;
  addOnPackageIds?: number[];
  subscriptionPlan?: {
    id: "12m" | "6m" | "3m";
    title: string;
    pricePerWeek: number;
    weeks: number;
    freeDelivery: boolean;
  };
}

export type RootStackParamList = {
  Splash: undefined;
  ChooseAuth: undefined;
  DeliveryLocation: undefined;
  CameraAccess?: {
    returnScreen?: keyof RootStackParamList;
  };
  LocationAccess?: {
    returnScreen?: keyof RootStackParamList;
    blockBackNavigation?: boolean;
  };
  NotificationAccess?: {
    returnScreen?: keyof RootStackParamList;
    returnParams?: any;
    blockBackNavigation?: boolean;
  };
  Login: undefined;
  ForgotPassword: undefined;
  ForgotPasswordInput: { method: "email" | "sms" };
  ForgotPasswordOTP: {
    method: "email" | "sms";
    identifier: string;
    phoneCode?: string;
    phoneNumber?: string;
    email?: string;
    referenceId: string;
    resetToken: string;
  };
  ResetPassword: { verifiedResetToken: string };
  UpdatePassword: { customerId?: number; name?: string; number?: string; redirectTo?: keyof RootStackParamList; } | undefined;
  VerificationUnsuccessful: {
    userId: number;
    approveStatus?: string;
    brImg?: string;
    submittedDate?: string;
    approvedAt?: string;
  };
  SignUp: { nearestCity?: string; cityId?: number } | undefined;
  PrivacyPolicy: undefined;
  TermsConditions:undefined;
  Home: { categoryId?: string } | undefined;
  SignUpOTP: {
    phoneCode: string;
    phoneNumber: string;
    email?: string;
    method?: "sms" | "email";
    referenceId?: string;
    signupToken?: string;
    flow?: "signup" | "changePhone";
    accountDetails?: UpdateUserDetailsPayload | null;
  } | undefined;
  ExcludeListAdd: { customerId: number; name?: string; title?: string; number?: string; id?: number; fromAccount?: boolean } | undefined;
  // NOTE: "Summery" spelling is intentional — kept for consistency across the codebase.
  ExcludeListSummery: { customerId: number; name?: string; title?: string; phoneNumber?: string; cusId?: string; id?: number; fromAccount?: boolean } | undefined;
  Profile: undefined;
  ViewProduct: {
    product: ProductType | undefined;
  };
  ViewPackage: {
    packageId: number;
    packageName: string;
    image: string;
    price: number;
    packageType?: string;
    endDate?: string;
    quarterlyPrice?: number;
    halfYearPrice?: number;
    annualPrice?: number;
  };
  MyCart: undefined;
  SubuscriptionCart: { orderContext: OrderContext };
  PackageConfirmation: { orderContext?: OrderContext } | undefined;
  SavedAddresses: undefined;
  EditAddress: { address: SavedAddress };
  AddNewAddress: { fromCheckout?: boolean } | undefined;
  ReportComplaint: undefined;
  ComplaintHistory: undefined;
  ViewComplaint: { id: number; orderId?: number };
  MyAccount: undefined;
  DeleteAccount: undefined;
  SavedCards: undefined;
  SaveCardInfo: undefined;
  Developer: undefined;
  Notification: undefined;
  PauseOrders:{orderId: string} | undefined;
  CancelSubscription:
    | {
        orderId: string;
        planName?: string;
        cancelFee?: number;
      }
    | undefined;
  CheckoutScreen: { orderContext: OrderContext };
  ScheduleOrder: { orderContext: OrderContext };
  PaymentMethod: {
    total?: number;
    orderContext?: OrderContext;
  } | undefined;
  PlaceMyOrderCard: {
    orderContext?: OrderContext;
    payload?: any;
    paymentAmount: number;
    totalAmount: number;
    couponVal?: number;
    savedCard: any;
    initialDeliveryCharge?: number;
    flowType?: "checkout" | "review_package" | "order_confirmation";
    reviewPayload?: any;
    invoiceNumber?: string;
  };
  PaymentScreen: {
    amount?: number;
    title?: string;
    orderContext?: OrderContext;
    orderId?: string | number;
    processOrderId?: string | number;
    invoiceNo?: string;
  } | undefined;
  OrderDeliveryMethod: { orderContext?: OrderContext } | undefined;
  RechargeMyWalletScreen: { walletBalance?: number } | undefined;
  AllocatedSubscriptionOrderScreen: undefined;
  OrderConfirmed: {
    orderId?: string | number;
    processOrderId?: string | number;
    invoiceNumber?: string;
    total?: number;
    couponValue?: number;
    orderContext?: OrderContext;
    deliveryDate?: string;
    scheduleDate?: string;
    timeSlot?: string;
  } | undefined;
  SetLocation: undefined;
  ChoosePickupCentre: { orderContext?: OrderContext } | undefined;
  OrderHistory: undefined;
  OrderDetails: { orderId: string; recurringId?: string } | undefined;
  ConfirmOrderDetailsScreen: {
    orderId: string;
    parentOrderId?: string;
    processOrderId?: string | number | null;
    sheduleDate?: string;
    isRecurring?: boolean;
  } | undefined;
  ViewLocation: { latitude: number; longitude: number; title: string };
  OrderConfirmation: {
    orderId: string;
    parentOrderId?: string;
    processOrderId?: string | number | null;
    sheduleDate?: string;
    isRecurring?: boolean;
  } | undefined;
  ReviewPackage: {
    orderId?: number | string;
    invoiceNo?: string;
    targetStepIndex?: number;
    replacedProduct?: any;
    newScheduleDate?: string;
    refreshKey?: number; // set ONLY by the Notification tab
  };
  SetQauntity: { orderId?: string | number; fromProduct?: any; toProduct?: any; packageId?: string; orderPackageId?: number; replceId?: number; stepIndex?: number; paymentMethod?: string; deliveryMethod?: "home" | "pickup"; isPaid?: boolean | number; } | undefined;

  OrderConfirmedOrderCancelScreen: {
    orderId?: string | number;
    processOrderId?: string | number;
    sheduleDate?: string;
    isRecurring?: boolean;
    isPaid?: boolean;
    hasAlaCarte?: boolean;
    hasAlacart?: boolean;
    packages?: Array<{
      id: string;
      name: string;
      icon?: string;
      image?: string;
      qty: number;
      unitPrice: number;
      serviceFee?: number;
      packingFee?: number;
      packageFee?: number;
    }>;
    alaCarteItems?: Array<{
      id: string;
      name: string;
      icon?: string;
      image?: string;
      weight: string;
      price: number;
      originalPrice?: number;
    }>;
    totalPaid?: number;
    totalPaidCard?: number;
    totalPaidCredit?: number;
    totalCashDue?: number;
    processOrderTotal?: number;
    paymentMethod?: string;
    couponDiscount?: number;
    deliveryFee?: number;
    isFreeDeliveryCoupon?: boolean;
    isPickup?: boolean;
    refundCreditAmount?: number;
    totalCardDue?: number;
      isSubscription?: boolean;                  
    subscriptionRefundDate?: string | null;    
    serviceFee?: number;
  } | undefined;
  OrderCancelConfirmation: {
    orderId?: string | number;
    processOrderId?: string | number;
    packages?: Array<{
      id: string;
      name: string;
      icon?: string;
      image?: string;
      qty: number;
      unitPrice: number;
      serviceFee?: number;
      packingFee?: number;
      packageFee?: number;
    }>;
    alaCarteItems?: Array<{
      id: string;
      name: string;
      icon?: string;
      image?: string;
      weight: string;
      price: number;
      originalPrice?: number;
    }>;
    totalPaid?: number;
    totalPaidCard?: number;
    totalPaidCredit?: number;
    totalCashDue?: number;
    processOrderTotal?: number;
    paymentMethod?: string;
    couponDiscount?: number;
    deliveryFee?: number;
    isFreeDeliveryCoupon?: boolean;
    isPickup?: boolean;
    refundCreditAmount?: number;
    serviceFee?: number;
    totalCardDue?: number;
  } | undefined;
  ReplaceProduct: { orderId?: string | number; fromProduct?: any; packageId?: string; orderPackageId?: number; replceId?: number; stepIndex?: number; paymentMethod?: string; deliveryMethod?: "home" | "pickup"; isPaid?: boolean | number; } | undefined;
  RecurringOrderDetails: { recurringId: string } | undefined;
};

// ─── Product / Package Types (shared across screens) ─────────────────────────

export interface PackageType {
  type: "package";
  id: number;
  displayName: string;
  subTotal: string;
  image: string;
  totalItems?: number;
  packageType?: string;
  endDate?: string;
  quarterlyPrice?: number | string | null;
  halfYearPrice?: number | string | null;
  annualPrice?: number | string | null;
}

export interface ProductType {
  type: "product";
  id: number;
  category: string;
  changeby?: string;
  cropNameEnglish: string;
  cropNameSinhala?: string;
  cropNameTamil?: string;
  discountedPrice?: number;
  pkgBasePrice?: number | string;
  discount?: number;
  comPrice?: number | string;
  tags?: string;
  unitType?: string;
  displayName: string;
  image: string;
  normalPrice: string;
  startValue?: string;
  varietyNameEnglish?: string;
  maxQuantity?: number | string;
  bgColor?: string;
  /** marketplaceitems.isEnable — 1/true = active, 0/false = disabled */
  isEnable?: number | boolean;
  displayType?: string;
}

export type ShopItem = ProductType | PackageType;

// ─── Address Types ────────────────────────────────────────────────────────────

export interface SavedAddress {
  id: number;
  buildingType: string;
  saveAs?: string;
  title?: string;
  fullName?: string;
  phonecode1?: string;
  phone1?: string;
  phonecode2?: string;
  phone2?: string;
  longitude?: number;
  latitude?: number;
  buildingNo?: string;
  buildingName?: string;
  unitNo?: string;
  floorNo?: string;
  houseNo?: string;
  streetName?: string;
  city?: string;
}

// ─── Auth Payloads ────────────────────────────────────────────────────────────

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface SignUpPayload {
  title: string;
  firstName: string;
  lastName: string;
  phoneCode: string;
  phoneNumber: string;
  buyerType: string;
  email: string;
  docType?: string;
  nic: string;
  brImg?: string | null;
  password: string;
  confirmPassword: string;
  agreeToMarketing?: boolean;
  agreeToTerms: boolean;
  city?: string | null;
  cityId?: number | null;
  companyName?: string | null;
  companyPhoneCode?: string | null;
  companyPhoneNumber?: string | null;
  allowRestore?: boolean;
}

// ─── Customer Payloads ────────────────────────────────────────────────────────

export interface UpdateUserDetailsPayload {
  title?: string;
  firstName?: string;
  lastName?: string;
  phoneCode?: string;
  phoneNumber?: string;
  email?: string;
  nic?: string;
  docType?: string;
  companyName?: string;
  companyPhoneCode?: string;
  companyPhone?: string;
  companyPhoneNumber?: string;
  image?: string | null;
}

export interface AddressPayload {
  buildingType: string;
  originalBuildingType?: string;
  saveAs?: string;
  billingTitle?: string;
  billingName?: string;
  billingPhoneCode1?: string;
  billingPhone1?: string;
  billingPhoneCode2?: string;
  billingPhone2?: string;
  longitude?: number;
  latitude?: number;
  buildingNo?: string;
  buildingName?: string;
  unitNo?: string;
  floorNo?: string;
  houseNo?: string;
  streetName?: string;
  city?: string;
}

export interface PhoneChangeOtpPayload {
  phoneCode: string;
  phoneNumber: string;
  email?: string;
}

export interface VerifyPhoneChangePayload {
  code: string;
  referenceId: string;
  signupToken: string;
  accountDetails?: UpdateUserDetailsPayload | null;
}

//___________Review Package screen types________________
export type ScreenMode = "overview" | "flow";

export type FlowStep =
  | { type: "package"; packageId: string }
  | { type: "alacart" }
  | { type: "confirm" };

export interface Category {
  id: string;
  name: string;
  circleBg: string;
  borderColor: string;
  activeBg: string;
  active: boolean;
}

export type OriginalAlacartEntry = { amount: number; unit: string };

export interface PackageSummary {
  pkg: PackageMeta;
  stepIndex: number;
  originalPrice: number; // total (x qty) - still used for totals
  unitOriginalPrice: number; // price of ONE package
  unitCurrentPrice: number; // price of ONE package incl. changes
  diff: number; // change for ONE package
  additionalChanges: number;
  currentPrice: number; // total (x qty)
}

export type ReviewProduct = {
  id: string;
  itemId?: number;
  productId?: number;
  category: string; // e.g. "Up Country Fruit (1)"
  name: string;
  icon: string;
  image?: string;
  price: number;
  quantity: number;
  unit: "kg" | "g";
  step: number;
  productType?: number | string;
  productTypeId?: number | string;
  productTypeName?: string;
  excludedWarning?: string;
  isReplaced?: boolean;
  originalProduct?: ReviewProduct;
  minQuantity?: number;
};

export type PackageReview = {
  id: string;
  no: number;
  name: string;
  products: ReviewProduct[];
  originalPackagePrice: number;
  serviceFee: number;
  packingFee: number;
};
