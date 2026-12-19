"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LOGIN_PATH } from "@/lib/admin-paths";
import { setPasswordAction, type SetPasswordState } from "./actions";

type LinkState =
  | { status: "reading" }
  | { status: "ready"; accessToken: string; refreshToken: string }
  | { status: "invalid" };

/** Reads the one-time session from the URL fragment, then removes it from the address bar. */
function readFragment(): LinkState {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if (window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname);
  }
  return accessToken && refreshToken
    ? { status: "ready", accessToken, refreshToken }
    : { status: "invalid" };
}

export function SetPasswordForm() {
  const [link, setLink] = useState<LinkState>({ status: "reading" });
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(
    setPasswordAction,
    {},
  );

  useEffect(() => {
    // The fragment only exists in the browser, so it is read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of window.location
    setLink(readFragment());
  }, []);

  if (link.status === "reading") {
    return <p className="text-sm text-muted-foreground">Memeriksa tautan…</p>;
  }
  if (link.status === "invalid" || state.expired) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-destructive">
          {state.error ??
            "Tautan tidak valid atau sudah kedaluwarsa. Minta admin mengirim ulang email atur password."}
        </p>
        <Button asChild variant="outline">
          <Link href={LOGIN_PATH}>Ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="accessToken" value={link.accessToken} />
      <input type="hidden" name="refreshToken" value={link.refreshToken} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="password">Password baru</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          className="h-10"
        />
        <p className="text-xs text-muted-foreground">Minimal 8 karakter.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Ulangi password</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className="h-10"
        />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Menyimpan…" : "Simpan password dan masuk"}
      </Button>
    </form>
  );
}
