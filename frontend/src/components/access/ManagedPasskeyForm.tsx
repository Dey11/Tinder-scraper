"use client";

import { useState } from "react";
import { ArrowLeft, LoaderCircle, LockKeyhole } from "lucide-react";
import { enterManagedMode, type AccessMode } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";

type ManagedPasskeyFormProps = {
  onBack: () => void;
  onAuthenticated: (mode: AccessMode) => void;
};

export function ManagedPasskeyForm({
  onBack,
  onAuthenticated,
}: ManagedPasskeyFormProps) {
  const [passkey, setPasskey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const session = await enterManagedMode(passkey);
      if (session.authenticated) onAuthenticated(session.mode);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Access could not be verified",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className="access-panel mx-auto max-w-lg"
      aria-labelledby="managed-title"
    >
      <Button
        variant="ghost"
        onClick={onBack}
        className="mb-6 -ml-3 text-zinc-300"
      >
        <ArrowLeft aria-hidden="true" /> Back to access options
      </Button>
      <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-6 sm:p-8">
        <div className="flex size-11 items-center justify-center rounded-xl bg-rose-300/10 text-rose-200">
          <LockKeyhole className="size-5" aria-hidden="true" />
        </div>
        <h2
          id="managed-title"
          className="mt-6 text-2xl font-semibold text-white"
        >
          Interview access
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Enter the temporary passkey supplied by the interviewer. Provider
          credentials stay on the server.
        </p>
        <form className="mt-7 space-y-5" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="passkey">Interview passkey</Label>
            <Input
              id="passkey"
              type="password"
              value={passkey}
              onChange={(event) => setPasskey(event.target.value)}
              autoComplete="current-password"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "passkey-error" : undefined}
              required
              autoFocus
            />
          </div>
          {error && (
            <p
              id="passkey-error"
              role="alert"
              className="text-sm text-rose-300"
            >
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && (
              <LoaderCircle
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
            Continue to search
          </Button>
        </form>
      </div>
    </section>
  );
}
