"use client";
import { useState, useRef, useCallback } from "react";

interface TwoFingerRotationState {
  rotation: number;
  isActive: boolean;
  isPeeking: boolean;
  handlers: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchMove: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
  };
  reset: () => void;
}

const PEEK_THRESHOLD = 45;

function getAngleBetweenTouches(t1: React.Touch, t2: React.Touch): number {
  return (
    Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) *
    (180 / Math.PI)
  );
}

export function useTwoFingerRotation(
  onPeekChange?: (isPeeking: boolean) => void,
): TwoFingerRotationState {
  const [rotation, setRotation] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const startAngleRef = useRef<number | null>(null);
  const lastRotationRef = useRef(0);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 2) return;
    e.preventDefault();
    const angle = getAngleBetweenTouches(e.touches[0], e.touches[1]);
    startAngleRef.current = angle;
    setIsActive(true);
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length !== 2 || startAngleRef.current === null) return;
      e.preventDefault();

      const currentAngle = getAngleBetweenTouches(e.touches[0], e.touches[1]);
      const delta = currentAngle - startAngleRef.current;
      const clampedRotation = Math.min(90, Math.max(0, Math.abs(delta)));

      setRotation(clampedRotation);
      lastRotationRef.current = clampedRotation;

      const nowPeeking = clampedRotation >= PEEK_THRESHOLD;
      setIsPeeking((prev) => {
        if (prev !== nowPeeking) onPeekChange?.(nowPeeking);
        return nowPeeking;
      });
    },
    [onPeekChange],
  );

  const handleTouchEnd = useCallback(() => {
    if (!isActive) return;
    startAngleRef.current = null;
    setIsActive(false);
    setRotation(0);
    setIsPeeking(false);
    onPeekChange?.(false);
    lastRotationRef.current = 0;
  }, [isActive, onPeekChange]);

  const reset = useCallback(() => {
    startAngleRef.current = null;
    setRotation(0);
    setIsActive(false);
    setIsPeeking(false);
    lastRotationRef.current = 0;
  }, []);

  return {
    rotation,
    isActive,
    isPeeking,
    handlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
    reset,
  };
}
