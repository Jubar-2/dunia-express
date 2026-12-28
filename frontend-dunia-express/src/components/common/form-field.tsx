import * as React from "react";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  id?: string;
  required?: boolean;
  helpText?: React.ReactNode;
  error?: React.ReactNode;
  rightLabelAction?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  id,
  required,
  helpText,
  error,
  rightLabelAction,
  className,
  children,
}: FormFieldProps) {
  const targetId = htmlFor || id;

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={targetId}
            className="block text-[13px] font-medium leading-snug tracking-[-0.005em] text-neutral-700"
          >
            {label}
            {required && <span className="ml-0.5 text-rose-500">*</span>}
          </label>
          {rightLabelAction}
        </div>
      )}
      {children}
      {helpText && !error && (
        <p className="mt-1.5 text-[12px] leading-relaxed text-neutral-500">{helpText}</p>
      )}
      {error && (
        <p className="mt-1.5 text-[12px] font-medium leading-snug text-rose-600">{error}</p>
      )}
    </div>
  );
}
