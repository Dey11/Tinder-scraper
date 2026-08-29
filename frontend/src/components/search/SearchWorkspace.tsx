"use client";

import { DatabaseZap, KeyRound, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SearchForm } from "./SearchForm";
import type { AccessMode } from "@/lib/api";
import type { ProviderCredentials } from "@/lib/provider-credentials";

type SearchWorkspaceProps = {
  mode: AccessMode;
  credentials: ProviderCredentials | null;
  onSwitchMode: () => void;
  onForgetKeys: () => void;
};

export function SearchWorkspace({
  mode,
  credentials,
  onSwitchMode,
  onForgetKeys,
}: SearchWorkspaceProps) {
  const managed = mode === "managed";

  return (
    <main className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-rose-300 uppercase">
              Private research tool
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Profile search
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 text-sm text-zinc-200">
              {managed ? (
                <LockKeyhole
                  className="size-4 text-rose-300"
                  aria-hidden="true"
                />
              ) : (
                <KeyRound className="size-4 text-rose-300" aria-hidden="true" />
              )}
              {managed ? "Interview mode" : "Your providers"}
            </span>
            {!managed && (
              <Button variant="ghost" onClick={onForgetKeys}>
                Forget keys
              </Button>
            )}
            <Button variant="outline" onClick={onSwitchMode}>
              Switch mode
            </Button>
          </div>
        </header>

        {!managed && (
          <aside className="mt-8 flex gap-3 rounded-xl border border-amber-200/15 bg-amber-100/[0.06] p-4 text-sm leading-6 text-amber-50/85">
            <DatabaseZap
              className="mt-0.5 size-5 shrink-0 text-amber-200"
              aria-hidden="true"
            />
            <p>
              Application search data expires after 24 hours. Your keys remain
              only in this browser until you choose Forget keys.
            </p>
          </aside>
        )}

        <section className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-sm font-medium text-rose-300">New search</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.035em] text-white sm:text-5xl">
              Search by identity signals.
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-zinc-400">
              Index recommendations near a location, then compare a name and
              reference image. Searches can take several minutes when a location
              has not been indexed recently.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-6 sm:p-8">
            <SearchForm mode={mode} credentials={credentials} />
          </div>
        </section>
      </div>
    </main>
  );
}
