import { useState, useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import { useFocusEffect } from "@react-navigation/native";
import socketService from "@/services/socket/socket.service";
import productService from "@/services/product/product.service";
import orderService from "@/services/order/order.service";
import { setPackingSlots, PackageMeta, AlacartSelectedProduct } from "@/store/packageReviewSlice";
import { FlowStep, ProductType, ScreenMode } from "@/types/types";

interface UseReviewAvailabilityProps {
  effectiveOrderId: string | number;
  processOrderId?: string | number | null;
  rawScheduleDate?: string | null;
  mode: ScreenMode;
  currentStep: FlowStep;
  selectedAlaCartCategory: string;
  alaCartProducts: ProductType[];
  packagesMeta: PackageMeta[];
  alacartSelection: Record<string | number, AlacartSelectedProduct>;
  setAlaCartProducts: (products: ProductType[]) => void;
  setReminderCount: (count: number) => void;
  setDisabledAlacartProductIds: React.Dispatch<
    React.SetStateAction<Set<string>>
  >;
}

export const useReviewAvailability = ({
  effectiveOrderId,
  processOrderId,
  rawScheduleDate,
  mode,
  currentStep,
  selectedAlaCartCategory,
  alaCartProducts,
  packagesMeta,
  alacartSelection,
  setAlaCartProducts,
  setReminderCount,
  setDisabledAlacartProductIds,
}: UseReviewAvailabilityProps) => {
  const dispatch = useDispatch();

  const [unavailablePackageIds, setUnavailablePackageIds] = useState<
    Record<string, boolean>
  >({});

  const checkAllAvailability = useCallback(async () => {
    try {
      const packageIds = packagesMeta
        .map((p) => parseInt(p.id))
        .filter((id) => !isNaN(id));

      const productIds = Object.values(alacartSelection)
        .map((item) => {
          if (typeof item.productId === "number" && !isNaN(item.productId))
            return item.productId;
          const parsed = parseInt(
            String(item.productId || item.id).replace(/[^0-9]/g, ""),
            10,
          );
          return isNaN(parsed) ? 0 : parsed;
        })
        .filter((id) => id > 0);

      if (packageIds.length === 0 && productIds.length === 0) return;

      const res = await productService.checkAvailability(
        productIds,
        packageIds,
      );

      if (res.data?.packages) {
        const unavailable: Record<string, boolean> = {};
        packagesMeta.forEach((p) => {
          const id = parseInt(p.id);
          if (res.data.packages[id] === false) {
            unavailable[p.id] = true;
          }
        });
        setUnavailablePackageIds(unavailable);
      }

      if (res.data?.products) {
        setDisabledAlacartProductIds((prev) => {
          const next = new Set(prev);
          Object.entries(res.data.products).forEach(([idStr, isAvailable]) => {
            if (isAvailable === false) {
              next.add(String(idStr));
            } else if (isAvailable === true) {
              next.delete(String(idStr));
            }
          });
          return next;
        });
      }
    } catch (err) {
      console.log("[ReviewPackageScreen] checkAllAvailability error:", err);
    }
  }, [packagesMeta, alacartSelection]);

  useEffect(() => {
    checkAllAvailability();
  }, [checkAllAvailability]);

  useEffect(() => {
    const unsubscribe = socketService.onCatalogUpdate((data) => {      
      if (mode === "flow" && currentStep.type === "alacart") {
        productService
          .getProductsByCategory(selectedAlaCartCategory)
          .then((response) => {
            if (
              response.data?.status &&
              Array.isArray(response.data.products)
            ) {
              const products = response.data.products.map((item: any) => ({
                ...item,
                type: "product",
              }));
              setAlaCartProducts(products);
            }
          })
          .catch(() => { });
      }
      checkAllAvailability();
    });
    return () => {
      unsubscribe();
    };
  }, [mode, currentStep, selectedAlaCartCategory, checkAllAvailability, setAlaCartProducts]);


  useEffect(() => {
    if (mode === "flow" && currentStep.type === "confirm") {
      checkAllAvailability();
    }
  }, [mode, currentStep, checkAllAvailability]);


  useEffect(() => {
    if (alaCartProducts.length === 0) return;
    const newDisabledIds = new Set(
      alaCartProducts
        .filter((p) => p.isEnable === 0 || p.isEnable === false)
        .map((p) => String(p.id)),
    );
    setDisabledAlacartProductIds((prev) => {
      const merged = new Set([...prev, ...newDisabledIds]);
      alaCartProducts.forEach((p) => {
        if (
          p.isEnable === 1 ||
          p.isEnable === true ||
          p.isEnable === undefined
        ) {
          merged.delete(String(p.id));
        }
      });
      return merged;
    });
  }, [alaCartProducts]);

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(async () => {
        try {
          const orderIdParam = processOrderId || effectiveOrderId;
          const res = await orderService.getPackingLimit(
            rawScheduleDate || undefined,
            orderIdParam,
          );
          if (res.data?.status && res.data?.data) {
            const slotData = res.data.data;
            const slots =
              slotData.remaining !== undefined
                ? slotData.remaining
                : slotData.availableSlots;
            dispatch(
              setPackingSlots({
                availableSlots: slots,
                targetLimit: slotData.targetLimit,
                isLimitReached: slotData.isLimitReached || slots <= 0,
                unreadReminderDays: slotData.unreadReminderDays,
              }),
            );
            const rc = Number(slotData.reminderCount);
            if (Number.isFinite(rc) && rc > 0) setReminderCount(rc);
          }
        } catch (err) {
          console.warn(
            "[ReviewPackageScreen] Polling packing limit error:",
            err,
          );
        }
      }, 60000);

      return () => {
        clearInterval(interval);
      };
    }, [dispatch, rawScheduleDate, processOrderId, effectiveOrderId, setReminderCount]),
  );

  return {
    unavailablePackageIds,
    setUnavailablePackageIds,
    checkAllAvailability,
  };
};

export default useReviewAvailability;
