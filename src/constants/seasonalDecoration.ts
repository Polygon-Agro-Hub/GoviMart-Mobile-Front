export type NewYearDecorationType = "colorful_confetti" | "none";

/**
 * Switch the whole-app New Year decoration animation here:
 * - "colorful_confetti": Minimal falling multicolored confetti chips
 * - "none": Disabled
 */
export const NEW_YEAR_DECORATION_TYPE =
  "colorful_confetti" as NewYearDecorationType;

/**
 * Set to `true` to preview the active New Year decoration regardless of date.
 * When `false`, it runs automatically from December 31 through January 10.
 */
export const FORCE_NEW_YEAR_DECORATION = false;

/**
 * Returns true when the New Year decoration should be visible across the app
 * (December 31 through January 10 inclusive, unless `none`).
 */
export const isNewYearDecorationActive = (now: Date = new Date()): boolean => {
  if (NEW_YEAR_DECORATION_TYPE === "none") {
    return false;
  }
  if (FORCE_NEW_YEAR_DECORATION) {
    return true;
  }
  const month = now.getMonth();
  const day = now.getDate();
  return (month === 11 && day === 31) || (month === 0 && day >= 1 && day <= 10);
};
