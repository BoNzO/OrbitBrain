"use client";
import { ButtonHTMLAttributes } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
}

const variants = {
  primary:
    "bg-gradient-to-b from-[#7A6CF0] to-[#5C4DE0] text-white shadow-[0_6px_18px_-6px_rgba(108,93,232,0.65)]",
  secondary: "bg-elevated border border-line-soft text-ink-hi hover:bg-card-2",
  ghost: "text-violet-mid bg-transparent font-semibold",
};

const sizes = {
  sm: "px-5 py-2.5 text-xs",
  md: "px-6 py-3.5 text-sm",
  lg: "px-8 py-4 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: Props) {
  return (
    <button
      className={`font-sans font-semibold rounded-14 transition-all duration-300
        ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
