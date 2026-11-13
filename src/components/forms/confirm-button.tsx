"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/**
 * Submit button for a plain server-action <form> that asks for confirmation
 * first and shows a pending state while the action runs.
 */
export function ConfirmSubmitButton({
  confirmText,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { confirmText: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      {...props}
    >
      {children}
    </Button>
  );
}
