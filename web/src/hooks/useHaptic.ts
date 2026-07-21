"use client";
export function useHaptic() {
  const medium = () => {
    if (navigator.vibrate) navigator.vibrate(20);
  };
  return { medium };
}
