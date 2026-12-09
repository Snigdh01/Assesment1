"use client";

import React from "react";
import clsx from "clsx";

interface BaseFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

interface TextFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> {}

export function TextField({
  id,
  label,
  error,
  hint,
  required,
  className,
  ...rest
}: TextFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
        {required ? (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <input
        id={id}
        required={required}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy || undefined}
        className={clsx(
          "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition",
          "focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600",
          error
            ? "border-red-500 focus:ring-red-500 focus:border-red-500"
            : "border-slate-300",
          className,
        )}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  options: SelectOption[];
}

export function SelectField({
  id,
  label,
  error,
  hint,
  required,
  options,
  className,
  ...rest
}: SelectFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
        {required ? (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <select
        id={id}
        required={required}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy || undefined}
        className={clsx(
          "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition",
          "focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600",
          error ? "border-red-500" : "border-slate-300",
          className,
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {}

export function TextareaField({
  id,
  label,
  error,
  hint,
  required,
  className,
  ...rest
}: TextareaFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
        {required ? (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <textarea
        id={id}
        required={required}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy || undefined}
        className={clsx(
          "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition",
          "focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600",
          error ? "border-red-500" : "border-slate-300",
          className,
        )}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormAlert({
  type,
  message,
}: {
  type: "error" | "success";
  message: string;
}) {
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-lg border px-3.5 py-2.5 text-sm font-medium",
        type === "error"
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800",
      )}
    >
      {message}
    </div>
  );
}
