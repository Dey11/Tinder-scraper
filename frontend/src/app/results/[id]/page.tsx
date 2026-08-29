"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { JobStatus } from "@/components/results/JobStatus";
import { ProfileCard } from "@/components/results/ProfileCard";
import { ImageMatchCard } from "@/components/results/ImageMatchCard";
import { Button } from "@/components/ui/Button";
import { ApiError, getSearchJob } from "@/lib/api";

type SearchResults = {
  nameMatches: Array<{
    item: {
      tinderId: string;
      s_Id: string;
      name: string;
      age: number;
      bio: string;
      photoUrls: string[];
    };
    refIndex: number;
    score: number;
  }>;
  imageMatches: Array<{
    id: string;
    score: number;
    metadata: {
      age: number;
      imageUrl: string;
      location: string;
      name: string;
    };
  }>;
};

type SearchResult = {
  id: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  searchedName: string;
  location: string;
  profilesScraped: number;
  results: SearchResults | null;
  createdAt: string;
  error?: string | null;
};

export default function ResultsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResult = useCallback(async (): Promise<boolean> => {
    try {
      const data = await getSearchJob<SearchResult>(params.id);
      setResult(data);
      setLoading(false);
      return data.status === "COMPLETED" || data.status === "FAILED";
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        router.replace("/");
        return true;
      }
      setError(
        caught instanceof Error
          ? caught.message
          : "Search results could not be loaded",
      );
      setLoading(false);
      return true;
    }
  }, [params.id, router]);

  useEffect(() => {
    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      const finished = await fetchResult();
      if (active && !finished) timeout = setTimeout(() => void poll(), 5_000);
    }

    void poll();
    return () => {
      active = false;
      if (timeout) clearTimeout(timeout);
    };
  }, [fetchResult]);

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
        <span className="sr-only">Loading search results</span>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="min-h-dvh px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-rose-300/20 bg-rose-300/10 p-8 text-center">
          <h1 className="text-2xl font-semibold text-white">
            Results unavailable
          </h1>
          <p className="mt-3 text-zinc-300">
            {error ?? "This search could not be loaded."}
          </p>
          <Button className="mt-7" onClick={() => router.push("/")}>
            Return to search
          </Button>
        </div>
      </main>
    );
  }

  const completedResults = result.results;
  const hasMatches = Boolean(
    completedResults &&
    (completedResults.nameMatches.length ||
      completedResults.imageMatches.length),
  );

  return (
    <main className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Button
          variant="ghost"
          onClick={() => router.push("/")}
          className="-ml-3 text-zinc-300"
        >
          <ArrowLeft aria-hidden="true" /> New search
        </Button>
        <header className="mt-7 border-b border-white/10 pb-8">
          <p className="text-xs font-semibold tracking-[0.18em] text-rose-300 uppercase">
            Search result
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {result.searchedName}
          </h1>
          <p className="mt-3 text-zinc-400">{result.location}</p>
        </header>

        <JobStatus
          status={result.status}
          profilesScraped={result.profilesScraped}
          error={result.error}
          startTime={result.createdAt}
        />

        {result.status === "COMPLETED" && completedResults && hasMatches && (
          <div className="space-y-14">
            {completedResults.nameMatches.length > 0 && (
              <section aria-labelledby="name-matches">
                <h2
                  id="name-matches"
                  className="mb-6 text-2xl font-semibold text-white"
                >
                  Name matches
                </h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {completedResults.nameMatches.map((match) => (
                    <ProfileCard key={match.item.tinderId} profile={match} />
                  ))}
                </div>
              </section>
            )}
            {completedResults.imageMatches.length > 0 && (
              <section aria-labelledby="image-matches">
                <h2
                  id="image-matches"
                  className="mb-6 text-2xl font-semibold text-white"
                >
                  Photo matches
                </h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {completedResults.imageMatches.map((match) => (
                    <ImageMatchCard key={match.id} match={match} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {result.status === "COMPLETED" && completedResults && !hasMatches && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-10 text-center">
            <h2 className="text-2xl font-semibold text-white">
              No matches found
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-zinc-400">
              Try a different name, location, or reference photo.
            </p>
            <Button className="mt-7" onClick={() => router.push("/")}>
              Start another search
            </Button>
          </section>
        )}

        {result.status === "COMPLETED" && !completedResults && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-10 text-center">
            <h2 className="text-2xl font-semibold text-white">
              Result links expired
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-zinc-400">
              Start the search again. Signed image links are kept only in the
              running application session and are not stored with BYOK keys.
            </p>
            <Button className="mt-7" onClick={() => router.push("/")}>
              Start another search
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
