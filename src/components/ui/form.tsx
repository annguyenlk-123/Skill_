import * as React from "react";
import { cn } from "@/lib/utils";

/** Fields keep a clearly visible (grey, not black) boundary and a coloured focus ring. */
const controlBase =
  "w-full rounded-base border-2 border-input bg-surface px-3.5 text-sm font-medium text-foreground transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-lavender focus-visible:shadow-[0_0_0_3px_var(--color-lavender-soft)] focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-danger aria-invalid:bg-danger-soft";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(controlBase, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(controlBase, "min-h-28 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select className={cn(controlBase, "select-chevron h-11 cursor-pointer appearance-none pr-10", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-bold", className)} {...props} />;
}

/**
 * Label + control + hint + validation errors, wired together for accessibility.
 * Pass the control as a render function so it receives the right id / aria props.
 */
export function Field({
  label,
  name,
  hint,
  errors,
  required,
  className,
  children,
}: {
  label: string;
  name: string;
  hint?: string;
  errors?: string[];
  required?: boolean;
  className?: string;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
    required: boolean | undefined;
  }) => React.ReactNode;
}) {
  const id = `field-${name}`;
  const hasError = Boolean(errors?.length);
  const describedBy = [hint ? `${id}-hint` : null, hasError ? `${id}-error` : null].filter(Boolean).join(" ");

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? <span className="ml-0.5 text-danger" aria-hidden="true">*</span> : null}
      </Label>
      {children({
        id,
        name,
        "aria-invalid": hasError || undefined,
        "aria-describedby": describedBy || undefined,
        required,
      })}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p id={`${id}-error`} className="text-xs font-bold text-[#b42318]" role="alert">
          {errors![0]}
        </p>
      ) : null}
    </div>
  );
}
