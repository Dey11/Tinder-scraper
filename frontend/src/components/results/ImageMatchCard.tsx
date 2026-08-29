/* eslint-disable @next/next/no-img-element */
import { Card, CardContent } from "@/components/ui/Card";

type ImageMatch = {
  id: string;
  score: number;
  metadata: { age: number; imageUrl: string; location: string; name: string };
};

export function ImageMatchCard({ match }: { match: ImageMatch }) {
  return (
    <Card className="h-full overflow-hidden border-white/10 bg-white/[0.045] py-0 shadow-none">
      <div className="relative h-80 bg-zinc-900">
        <img
          src={match.metadata.imageUrl}
          alt={`${match.metadata.name}'s profile`}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
          <div className="flex items-end justify-between gap-3">
            <h3 className="text-xl font-semibold text-white">
              {match.metadata.name}, {match.metadata.age}
            </h3>
            <span className="rounded-full bg-rose-300 px-2.5 py-1 text-xs font-semibold text-zinc-950">
              {Math.round(match.score * 100)}% similar
            </span>
          </div>
        </div>
      </div>
      <CardContent className="py-5">
        <p className="text-sm text-zinc-400">
          Visual similarity to the reference photo
        </p>
      </CardContent>
    </Card>
  );
}
