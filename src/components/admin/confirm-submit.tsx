"use client";

import { Button } from "@/components/ui/button";

/** Submit button that asks for confirmation first (for destructive server-action forms). */
export function ConfirmSubmit({
  message,
  children,
  className,
}: {
  message: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      variant="outline"
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
