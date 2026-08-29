"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { createSearch, type AccessMode } from "@/lib/api";
import type { ProviderCredentials } from "@/lib/provider-credentials";

type SearchFormValues = {
  name: string;
  age: string;
  location: string;
  photo: string;
};

type SearchFormProps = {
  mode: AccessMode;
  credentials: ProviderCredentials | null;
};

export function SearchForm({ mode, credentials }: SearchFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [values, setValues] = useState<SearchFormValues>({
    name: "",
    age: "",
    location: "",
    photo: "",
  });

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (mode === "byok" && !credentials) {
        throw new Error(
          "Your provider keys are no longer available in this browser",
        );
      }

      const job = await createSearch(
        {
          name: values.name,
          age: Number(values.age),
          location: values.location,
          photos: [values.photo],
        },
        mode === "byok" ? (credentials ?? undefined) : undefined,
      );
      router.push(`/results/${job.jobId}`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The search could not be started",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            placeholder="Name to compare"
            value={values.name}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="age">Age</Label>
          <Input
            id="age"
            name="age"
            type="number"
            placeholder="18–100"
            value={values.age}
            onChange={handleChange}
            min={18}
            max={100}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            name="location"
            placeholder="City, country"
            value={values.location}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="photo">Reference photo URL</Label>
          <Input
            id="photo"
            name="photo"
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={values.photo}
            onChange={handleChange}
            aria-describedby="photo-help"
            required
          />
          <p id="photo-help" className="text-xs leading-5 text-zinc-500">
            Use a directly accessible HTTPS image URL.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading && (
          <LoaderCircle
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        Start search
      </Button>
    </form>
  );
}
