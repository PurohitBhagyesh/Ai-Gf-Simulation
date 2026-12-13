"use client";

import * as React from "react";

interface SwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
}: SwitchProps) {
  const autoId = React.useId();
  const controlId = id ?? autoId;

  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <label
          htmlFor={controlId}
          className="block text-[14px] font-medium text-ink cursor-pointer"
        >
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 text-[13px] leading-snug text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-45 ${
          checked
            ? "bg-teal border-teal"
            : "bg-raised border-hairline-strong"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
