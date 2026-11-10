"use client";

import * as React from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import { initialActionState, type ActionState } from "@/types/domain";

export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Runs a Server Action from a form WITHOUT React's automatic form reset, so the
 * user's input is preserved when validation fails. Includes the clicked submit
 * button's name/value in the FormData.
 */
export function useActionForm(action: FormAction, options?: { confirm?: string; resetOnSuccess?: boolean }) {
  const [state, dispatch, pending] = React.useActionState(action, initialActionState);
  const formRef = React.useRef<HTMLFormElement>(null);
  const confirmMessage = options?.confirm;
  const resetOnSuccess = options?.resetOnSuccess;

  React.useEffect(() => {
    if (resetOnSuccess && state.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    React.startTransition(() => dispatch(formData));
  };

  return { state, pending, formProps: { ref: formRef, onSubmit, noValidate: false } };
}

/** Submit button driven by the `pending` flag of useActionForm. */
export function PendingButton({
  pending,
  children,
  pendingLabel = "Đang xử lý…",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type"> & { pending: boolean; pendingLabel?: string }) {
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/**
 * Small one-click action (accept, cancel, pause…): hidden fields + one button +
 * inline result message.
 */
export function ActionButtonForm({
  action,
  fields,
  label,
  pendingLabel,
  confirm,
  variant = "secondary",
  size = "sm",
  icon,
  className,
}: {
  action: FormAction;
  fields: Record<string, string>;
  label: string;
  pendingLabel?: string;
  confirm?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  icon?: React.ReactNode;
  className?: string;
}) {
  const { state, pending, formProps } = useActionForm(action, { confirm });
  return (
    <form {...formProps} className={cn("flex flex-col gap-2", className)}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <PendingButton pending={pending} pendingLabel={pendingLabel} variant={variant} size={size} className="self-start">
        {icon}
        {label}
      </PendingButton>
      <FormMessage state={state} />
    </form>
  );
}
