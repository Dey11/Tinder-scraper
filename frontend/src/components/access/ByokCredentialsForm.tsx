"use client";

import { useState } from "react";
import { ArrowLeft, KeyRound, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { enterByokMode, type AccessMode } from "@/lib/api";
import {
  emptyProviderCredentials,
  saveProviderCredentials,
  type ProviderCredentials,
} from "@/lib/provider-credentials";

type ByokCredentialsFormProps = {
  initialCredentials?: ProviderCredentials | null;
  onBack: () => void;
  onAuthenticated: (mode: AccessMode, credentials: ProviderCredentials) => void;
};

type CredentialFieldProps = {
  id: keyof ProviderCredentials;
  label: string;
  secret?: boolean;
  placeholder?: string;
  value: string;
  onChange: (key: keyof ProviderCredentials, value: string) => void;
};

function CredentialField({
  id,
  label,
  secret,
  placeholder,
  value,
  onChange,
}: CredentialFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={secret ? "password" : "text"}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(id, event.target.value)}
        autoComplete="off"
        spellCheck={false}
        required
      />
    </div>
  );
}

export function ByokCredentialsForm({
  initialCredentials,
  onBack,
  onAuthenticated,
}: ByokCredentialsFormProps) {
  const [credentials, setCredentials] = useState<ProviderCredentials>(
    initialCredentials ?? emptyProviderCredentials,
  );
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: keyof ProviderCredentials, value: string) {
    setCredentials((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!accepted) {
      setError("Confirm the credential and data-retention notice to continue.");
      return;
    }

    setPending(true);
    try {
      saveProviderCredentials(credentials);
      const session = await enterByokMode();
      if (session.authenticated) {
        onAuthenticated(session.mode, credentials);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "BYOK mode could not be started",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className="access-panel mx-auto max-w-3xl"
      aria-labelledby="byok-title"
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
          <KeyRound className="size-5" aria-hidden="true" />
        </div>
        <h2 id="byok-title" className="mt-6 text-2xl font-semibold text-white">
          Use your own providers
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
          Your keys are saved only in this browser&apos;s localStorage. They are
          sent over HTTPS with a search, held in server memory while that job
          runs, and never written to the application database or logs.
        </p>

        <form className="mt-8 space-y-8" onSubmit={submit}>
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-4 text-sm font-semibold text-zinc-200">
              Tinder and geocoding
            </legend>
            <CredentialField
              id="tinderAuthToken"
              label="Tinder X-Auth-Token"
              secret
              value={credentials.tinderAuthToken}
              onChange={update}
            />
            <CredentialField
              id="tinderClientVersion"
              label="Tinder client version"
              value={credentials.tinderClientVersion}
              onChange={update}
            />
            <CredentialField
              id="tinderPersistentDeviceId"
              label="Tinder persistent device ID"
              secret
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={credentials.tinderPersistentDeviceId}
              onChange={update}
            />
            <CredentialField
              id="mapboxAccessToken"
              label="Mapbox access token"
              secret
              value={credentials.mapboxAccessToken}
              onChange={update}
            />
            <CredentialField
              id="replicateApiToken"
              label="Replicate API token"
              secret
              value={credentials.replicateApiToken}
              onChange={update}
            />
          </fieldset>

          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-4 text-sm font-semibold text-zinc-200">
              Vector search
            </legend>
            <CredentialField
              id="pineconeApiKey"
              label="Pinecone API key"
              secret
              value={credentials.pineconeApiKey}
              onChange={update}
            />
            <CredentialField
              id="pineconeIndexName"
              label="Pinecone index name"
              value={credentials.pineconeIndexName}
              onChange={update}
            />
          </fieldset>

          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-4 text-sm font-semibold text-zinc-200">
              Cloudflare R2
            </legend>
            <CredentialField
              id="cloudflareAccountId"
              label="Account ID"
              value={credentials.cloudflareAccountId}
              onChange={update}
            />
            <CredentialField
              id="cloudflareBucket"
              label="Bucket"
              value={credentials.cloudflareBucket}
              onChange={update}
            />
            <CredentialField
              id="cloudflareAccessKeyId"
              label="Access key ID"
              secret
              value={credentials.cloudflareAccessKeyId}
              onChange={update}
            />
            <CredentialField
              id="cloudflareSecretAccessKey"
              label="Secret access key"
              secret
              value={credentials.cloudflareSecretAccessKey}
              onChange={update}
            />
          </fieldset>

          <div className="rounded-xl border border-amber-200/15 bg-amber-100/[0.06] p-4 text-sm leading-6 text-amber-50/85">
            <p className="font-medium text-amber-100">Before you continue</p>
            <p className="mt-1">
              Search metadata stored by this application expires after 24 hours.
              Images and vectors created in your own R2 and Pinecone accounts
              remain under your provider retention settings; the application
              cannot remove them later without retaining your keys.
            </p>
            <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-zinc-200">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-rose-300"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
              />
              <span>
                I understand where my keys and generated data are stored.
              </span>
            </label>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-300">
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
            Save locally and continue
          </Button>
        </form>
      </div>
    </section>
  );
}
