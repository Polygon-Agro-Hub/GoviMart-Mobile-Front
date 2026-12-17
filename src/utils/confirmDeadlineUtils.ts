import { TEMP_ALLOW_FULL_DAY_CONFIRM_WINDOW } from "@/constants/subscription";

const CONFIRM_OPEN_HOUR = 8;
const CONFIRM_DEADLINE_HOUR = 18;
const CONFIRM_DEADLINE_MINUTE = 0;
const SRI_LANKA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const DEADLINE_MESSAGE =
  "Sorry, you cannot confirm this order. Order confirmation is closed after 6:00 PM.";

export const isPastConfirmDeadline = (): boolean => {
  if (TEMP_ALLOW_FULL_DAY_CONFIRM_WINDOW) return false;
  const sl = new Date(Date.now() + SRI_LANKA_OFFSET_MS);
  const slHour = sl.getUTCHours();
  const slMin = sl.getUTCMinutes();
  return (
    slHour < CONFIRM_OPEN_HOUR ||
    slHour > CONFIRM_DEADLINE_HOUR ||
    (slHour === CONFIRM_DEADLINE_HOUR && slMin >= CONFIRM_DEADLINE_MINUTE)
  );
};