"use client";
export function useHaptic() {
  const light = () => {
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const medium = () => {
    if (navigator.vibrate) navigator.vibrate(20);
  };
  const snap = () => {
    if (navigator.vibrate) navigator.vibrate(15);
  };
  return { light, medium, snap };
}
