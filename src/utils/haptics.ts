const v = (p: number | number[]) => {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try { navigator.vibrate(p); } catch { /* ignore */ }
  }
};
export const haptics = {
  light: () => v(10),
  medium: () => v(20),
  heavy: () => v(40),
  success: () => v([10, 50, 10]),
  error: () => v([50, 30, 50]),
  warning: () => v(30),
};