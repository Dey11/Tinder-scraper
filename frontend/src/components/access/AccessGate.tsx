"use client";

import { useEffect, useState } from "react";
import {
  GalleryHorizontalEnd,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";
import { getSession, logout, type AccessMode } from "@/lib/api";
import {
  forgetProviderCredentials,
  loadProviderCredentials,
  type ProviderCredentials,
} from "@/lib/provider-credentials";
import { ModeCard } from "./ModeCard";
import { ManagedPasskeyForm } from "./ManagedPasskeyForm";
import { ByokCredentialsForm } from "./ByokCredentialsForm";
import { SearchWorkspace } from "@/components/search/SearchWorkspace";

type View = "choose" | "managed" | "byok";

export function AccessGate() {
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("choose");
  const [mode, setMode] = useState<AccessMode | null>(null);
  const [managedAccessAvailable, setManagedAccessAvailable] = useState(false);
  const [credentials, setCredentials] = useState<ProviderCredentials | null>(
    null,
  );

  useEffect(() => {
    void getSession()
      .then((session) => {
        const storedCredentials = loadProviderCredentials();
        setManagedAccessAvailable(session.managedAccessAvailable);
        setCredentials(storedCredentials);
        if (session.authenticated) {
          if (session.mode === "byok" && !storedCredentials) {
            setView("byok");
          } else {
            setMode(session.mode);
          }
        }
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  async function switchMode() {
    await logout().catch(() => undefined);
    setMode(null);
    setView("choose");
  }

  async function forgetKeys() {
    forgetProviderCredentials();
    setCredentials(null);
    await switchMode();
  }

  if (loading) {
    return (
      <main
        className="flex min-h-dvh items-center justify-center"
        aria-live="polite"
      >
        <LoaderCircle
          className="size-7 animate-spin text-rose-300 motion-reduce:animate-none"
          aria-hidden="true"
        />
        <span className="sr-only">Checking access</span>
      </main>
    );
  }

  if (mode) {
    return (
      <SearchWorkspace
        mode={mode}
        credentials={credentials}
        onSwitchMode={switchMode}
        onForgetKeys={forgetKeys}
      />
    );
  }

  if (view === "managed") {
    return (
      <EntranceShell>
        <ManagedPasskeyForm
          onBack={() => setView("choose")}
          onAuthenticated={setMode}
        />
      </EntranceShell>
    );
  }

  if (view === "byok") {
    return (
      <EntranceShell>
        <ByokCredentialsForm
          initialCredentials={credentials}
          onBack={() => setView("choose")}
          onAuthenticated={(nextMode, nextCredentials) => {
            setCredentials(nextCredentials);
            setMode(nextMode);
          }}
        />
      </EntranceShell>
    );
  }

  return (
    <EntranceShell>
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-rose-300 uppercase">
          Controlled-access research demo
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-white sm:text-6xl">
          Choose how you enter.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-400">
          Use the interviewer&apos;s managed environment, connect your own
          provider accounts, or return later for the read-only sample.
        </p>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        <ModeCard
          title="Interview access"
          description={
            managedAccessAvailable
              ? "Use the temporary passkey supplied during an interview."
              : "The interviewer-managed environment is not active yet."
          }
          detail={
            managedAccessAvailable
              ? "Provider keys stay on the server. Rotating the passkey ends existing interview sessions."
              : "It will become available after an authorized Tinder token is configured."
          }
          action={managedAccessAvailable ? "Enter passkey" : "Unavailable"}
          icon={LockKeyhole}
          disabled={!managedAccessAvailable}
          onSelect={() => setView("managed")}
        />
        <ModeCard
          title="Use your own keys"
          description="Run a search against provider accounts you control."
          detail="Keys stay in this browser and are sent only when a job starts. Search data expires after 24 hours."
          action="Configure providers"
          icon={KeyRound}
          onSelect={() => setView("byok")}
        />
        <ModeCard
          title="Read-only demo"
          description="Explore a fixed, privacy-reviewed example without provider access."
          detail="A demo dataset will be added after it has been prepared and reviewed."
          action="Coming later"
          icon={GalleryHorizontalEnd}
          disabled
        />
      </div>
    </EntranceShell>
  );
}

function EntranceShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-6xl">{children}</div>
    </main>
  );
}
