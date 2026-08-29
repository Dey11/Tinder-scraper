/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

type ProfileMatch = {
  item: {
    tinderId: string;
    s_Id: string;
    name: string;
    age: number;
    bio: string;
    photoUrls: string[];
  };
  score: number;
  refIndex: number;
};

export function ProfileCard({ profile }: { profile: ProfileMatch }) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const { item } = profile;
  const matchScore =
    profile.score === 0 ? 100 : Math.round((1 - Math.abs(profile.score)) * 100);

  function nextPhoto() {
    setActivePhotoIndex((current) => (current + 1) % item.photoUrls.length);
  }

  function previousPhoto() {
    setActivePhotoIndex((current) =>
      current === 0 ? item.photoUrls.length - 1 : current - 1,
    );
  }

  return (
    <Card className="h-full overflow-hidden border-white/10 bg-white/[0.045] py-0 shadow-none">
      <div className="group relative h-96 bg-zinc-900">
        {item.photoUrls[activePhotoIndex] ? (
          <img
            src={item.photoUrls[activePhotoIndex]}
            alt={`${item.name}, photo ${activePhotoIndex + 1}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-zinc-600">
            <ImageOff className="size-8" aria-hidden="true" />
            <span className="sr-only">No profile image</span>
          </div>
        )}
        {item.photoUrls.length > 1 && (
          <>
            <button
              type="button"
              onClick={previousPhoto}
              className="absolute top-1/2 left-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none"
              aria-label="Previous photo"
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              className="absolute top-1/2 right-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:outline-none"
              aria-label="Next photo"
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
          <div className="flex items-end justify-between gap-3">
            <h3 className="text-xl font-semibold text-white">
              {item.name}, {item.age}
            </h3>
            <span className="rounded-full bg-rose-300 px-2.5 py-1 text-xs font-semibold text-zinc-950">
              {matchScore}% name match
            </span>
          </div>
        </div>
      </div>
      <CardContent className="py-5">
        <p className="text-sm leading-6 text-zinc-300">
          {item.bio || "No bio available"}
        </p>
      </CardContent>
    </Card>
  );
}
