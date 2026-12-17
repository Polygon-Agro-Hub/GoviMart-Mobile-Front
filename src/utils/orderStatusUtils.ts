const STATUS_STEPS = {
    ordered: { title: "Ordered", icon: "cart-shopping" },
    processing: { title: "Processing", icon: "box-open" },
    outForDelivery: { title: "Out For Delivery", icon: "dolly" },
    collected: { title: "Collected", icon: "truck" },
    onTheWay: { title: "On the way", icon: "truck-fast" },
    delivered: { title: "Delivered", icon: "check" },
    readyToPickup: { title: "Ready to Pickup", icon: "bag-shopping" },
    pickedUp: { title: "Picked up", icon: "check" },
    hold: { title: "Hold", icon: "pause" },
    returned: { title: "Returned", icon: "xmark" },
    cancelled: { title: "Cancelled", icon: "xmark" },
} as const;

const NORMAL_STAGES: readonly string[] = [
    "Ordered",
    "Processing",
    "Out For Delivery",
    "Collected",
    "On the way",
    "Delivered",
];

const PICKUP_STAGES: readonly string[] = [
    "Ordered",
    "Processing",
    "Ready to Pickup",
    "Picked up",
];

// Maps a backend processStatus to the stage name shown in the timeline
const NORMAL_STATUS_ALIASES: Record<string, string> = {
    Pending: "Ordered",
    Confirmed: "Processing",
};

const PICKUP_STATUS_ALIASES: Record<string, string> = {
    ...NORMAL_STATUS_ALIASES,
    "Out For Delivery": "Ready to Pickup",
    Delivered: "Picked up",
};

export interface StatusItem {
    title: string;
    date: string;
    icon: string;
    active: boolean;
    description?: string;
}

type Step = (typeof STATUS_STEPS)[keyof typeof STATUS_STEPS];

const createItem = (
    step: Step,
    date: string,
    description?: string,
    active = true,
): StatusItem => ({
    ...step,
    date,
    active,
    ...(description ? { description } : {}),
});

export const formatStatusDate = (dateString?: string | Date | null) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export const getProcessingDateAndTimeString = (
    deliveryDateString?: string | Date | null,
) => {
    if (!deliveryDateString) return "07:00 PM";
    const date = new Date(deliveryDateString);
    if (isNaN(date.getTime())) return "07:00 PM";
    date.setDate(date.getDate() - 3);
    const formattedDate = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
    return `${formattedDate}, 07:00 PM`;
};

// Marks every step up to the current status as active. "Ordered" is always active.
const buildProgress = (
    stages: readonly string[],
    currentStage: string,
    steps: Array<[Step, string]>,
): StatusItem[] => {
    const currentIdx = stages.indexOf(currentStage);
    return steps.map(([step, date], index) => {
        const active = index === 0 || currentIdx >= stages.indexOf(step.title);
        return createItem(step, active ? date : "", undefined, active);
    });
};

export const getOrderStatusItems = (
    order: any,
    scheduleDateLabel: string,
    scheduleTimeLabel: string,
): StatusItem[] => {
    const isPickup =
        (
            order?.delivaryMethod ||
            order?.deliveryMethod ||
            order?.deliveryType ||
            ""
        ).toUpperCase() === "PICKUP";
    const status: string = order?.processStatus || "Pending";
    const isReturned = status === "Return" || status === "Return Received";
    const isCancelled = status.toLowerCase() === "cancelled";

    const updateTime = formatStatusDate(order?.updatedAt || order?.createdAt);
    const orderTime = formatStatusDate(order?.createdAt) || "Just now";
    const processingTime = getProcessingDateAndTimeString(
        order?.sheduleDate || order?.scheduleDate || order?.deliveryDate,
    );
    const packTime = formatStatusDate(order?.packTime);
    const returnTime = formatStatusDate(order?.returnTime || order?.updatedAt);
    const collectedTime =
        formatStatusDate(order?.driverCollectedTime) || updateTime;
    const onTheWayTime = formatStatusDate(order?.driverStartTime) || updateTime;
    const deliveredTime = formatStatusDate(order?.deliveredTime) || updateTime;
    const returnReason =
        order?.returnNote || order?.returnReason || "Customer didn't answer.";

    const ordered = createItem(STATUS_STEPS.ordered, orderTime);
    const processing = createItem(STATUS_STEPS.processing, processingTime);

    const cancelledItems = (): StatusItem[] => [
        ordered,
        ...(Number(order?.isConfirmed) === 1 ? [processing] : []),
        createItem(STATUS_STEPS.cancelled, ""),
    ];

    if (isPickup) {
        const readyTime = packTime || updateTime;

        if (isReturned) {
            const reason =
                order?.returnNote ||
                order?.returnReason ||
                "Customer did not picked up the order during the day.";
            const pickupReturnTime =
                scheduleDateLabel !== "N/A"
                    ? `${scheduleDateLabel}, ${scheduleTimeLabel}`
                    : returnTime || updateTime;

            return [
                ordered,
                processing,
                createItem(STATUS_STEPS.readyToPickup, readyTime),
                createItem(
                    STATUS_STEPS.returned,
                    pickupReturnTime,
                    `Reason : ${reason}`,
                ),
            ];
        }

        if (isCancelled) return cancelledItems();

        return buildProgress(
            PICKUP_STAGES,
            PICKUP_STATUS_ALIASES[status] ?? status,
            [
                [STATUS_STEPS.ordered, orderTime],
                [STATUS_STEPS.processing, processingTime],
                [STATUS_STEPS.readyToPickup, readyTime],
                [STATUS_STEPS.pickedUp, deliveredTime],
            ],
        );
    }

    const holdHistory: Array<{
        holdTime?: string | Date | null;
        restartedTime?: string | Date | null;
        holdReason?: string;
    }> = order?.holdHistory || [];

    if (status === "Hold" || holdHistory.length > 0) {
        const outTime = formatStatusDate(
            order?.packTime || order?.outDlvrDate || order?.driverCollectedTime,
        );
        const items: StatusItem[] = [
            ordered,
            processing,
            createItem(STATUS_STEPS.outForDelivery, outTime || updateTime),
            createItem(STATUS_STEPS.collected, collectedTime),
            createItem(STATUS_STEPS.onTheWay, onTheWayTime),
        ];

        holdHistory.forEach((hold) => {
            items.push(
                createItem(
                    STATUS_STEPS.hold,
                    formatStatusDate(hold.holdTime) || updateTime,
                    `Reason : ${hold.holdReason || "On Hold"}`,
                ),
            );
            if (hold.restartedTime) {
                items.push(
                    createItem(
                        STATUS_STEPS.onTheWay,
                        formatStatusDate(hold.restartedTime),
                    ),
                );
            }
        });

        if (status === "Hold" && holdHistory.length === 0) {
            items.push(
                createItem(STATUS_STEPS.hold, updateTime, "Reason : On Hold"),
            );
        }

        if (status === "Delivered" || status === "Completed") {
            items.push(createItem(STATUS_STEPS.delivered, deliveredTime));
        } else if (
            status !== "Hold" &&
            (status === "On the way" || order?.drvStatus === "On the way")
        ) {
            if (items[items.length - 1].title !== STATUS_STEPS.onTheWay.title) {
                items.push(createItem(STATUS_STEPS.onTheWay, updateTime));
            }
            items.push(createItem(STATUS_STEPS.delivered, "", undefined, false));
        } else if (isReturned) {
            items.push(
                createItem(
                    STATUS_STEPS.returned,
                    returnTime || updateTime,
                    `Reason : ${returnReason}`,
                ),
            );
        }

        return items;
    }

    if (isReturned) {
        return [
            ordered,
            processing,
            createItem(STATUS_STEPS.outForDelivery, packTime || updateTime),
            createItem(STATUS_STEPS.collected, collectedTime),
            createItem(STATUS_STEPS.onTheWay, onTheWayTime),
            createItem(
                STATUS_STEPS.returned,
                returnTime || updateTime,
                `Reason : ${returnReason}`,
            ),
        ];
    }

    if (isCancelled) return cancelledItems();

    return buildProgress(NORMAL_STAGES, NORMAL_STATUS_ALIASES[status] ?? status, [
        [STATUS_STEPS.ordered, orderTime],
        [STATUS_STEPS.processing, processingTime],
        [STATUS_STEPS.outForDelivery, packTime || updateTime],
        [STATUS_STEPS.collected, collectedTime],
        [STATUS_STEPS.onTheWay, onTheWayTime],
        [STATUS_STEPS.delivered, deliveredTime],
    ]);
};