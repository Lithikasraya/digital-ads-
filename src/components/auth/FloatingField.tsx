"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface FloatingFieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  allowPasswordToggle?: boolean;
  minLength?: number;
}

export function FloatingField({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  required,
  disabled,
  icon,
  allowPasswordToggle = false,
  minLength,
}: FloatingFieldProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isFloating = focused || value.length > 0;
  const resolvedType = allowPasswordToggle ? (showPassword ? "text" : "password") : type;

  return (
    <div className="relative">
      {icon && (
        <span
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200",
            focused ? "text-[#8AC4FF]" : "text-[#8EA3C4]"
          )}
        >
          {icon}
        </span>
      )}

      <input
        id={id}
        type={resolvedType}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        minLength={minLength}
        placeholder=" "
        className={cn(
          "peer h-12 w-full rounded-xl border bg-[#061124]/75 pt-4 pb-1 text-sm text-[#EEF3FB] outline-none transition-all duration-200",
          icon ? "pl-10" : "pl-3.5",
          allowPasswordToggle ? "pr-11" : "pr-3.5",
          focused
            ? "border-[#5DA5E5] shadow-[0_0_0_3px_rgba(93,165,229,0.22),0_0_22px_-6px_rgba(93,165,229,0.55)]"
            : "border-[#5DA5E5]/25 hover:border-[#5DA5E5]/45",
          "disabled:cursor-not-allowed disabled:opacity-55"
        )}
      />

      <label
        htmlFor={id}
        className={cn(
          "pointer-events-none absolute origin-left transition-all duration-200",
          icon ? "left-10" : "left-3.5",
          isFloating
            ? "top-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#8AC4FF]"
            : "top-1/2 -translate-y-1/2 text-xs text-[#96ABC9]"
        )}
      >
        {label}
      </label>

      {allowPasswordToggle && (
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          disabled={disabled}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8EA3C4] transition-colors hover:text-[#EEF3FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5]"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
