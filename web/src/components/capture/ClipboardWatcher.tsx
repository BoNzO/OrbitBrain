"use client";
import { useEffect } from "react";

export function ClipboardWatcher() {
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text");
      if (text && text.length > 20) {
      }
    };
    document.addEventListener("copy", handler);
    return () => document.removeEventListener("copy", handler);
  }, []);

  return null;
}
