"use client";
import { useId } from "react";

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="ui-segmented flex flex-wrap gap-1"
    >
      {options.map((option) => (
        <label key={option.value} className="relative cursor-pointer">
          <input
            className="sr-only"
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className="block text-center">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
