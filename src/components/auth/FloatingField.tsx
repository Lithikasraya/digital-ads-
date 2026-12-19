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
  const resolvedType = allowPasswordToggle ? (showPassword ? "text" : "password") : type;

  return (
    <div className="relative">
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
        style={{
          backgroundColor: focused ? "rgba(10, 25, 50, 0.72)" : "rgba(10, 25, 50, 0.55)",
          color: "#E6EEF9",
          borderColor: focused ? "#5DA5E5" : "rgba(93, 165, 229, 0.35)",
          colorScheme: "dark",
        }}
        className={cn(
          "floating-input peer h-14 w-full rounded-xl border pt-6 pb-1.5 text-sm outline-none transition-all duration-200 backdrop-blur-md",
          icon ? "pl-11" : "pl-4",
          allowPasswordToggle ? "pr-12" : "pr-4",
          "disabled:cursor-not-allowed disabled:opacity-55"
        )}
      />

      {icon && (
        <span
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200",
            focused ? "text-[#8AC4FF]" : "text-[#8FA3BF]"
          )}
        >
          {icon}
        </span>
      )}

      <label
        htmlFor={id}
        className={cn(
          "floating-label pointer-events-none absolute origin-left transition-all duration-200",
          icon ? "left-11" : "left-4"
        )}
      >
        {label}
      </label>

      {allowPasswordToggle && (
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          disabled={disabled}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#8FA3BF] transition-colors hover:bg-[#5DA5E5]/15 hover:text-[#E6EEF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5DA5E5] cursor-pointer"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
