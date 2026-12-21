"use client";

import { useEffect, useState } from "react";
import { Utensils } from "lucide-react";
import { getMealImageBlob } from "@/lib/storage";

interface MealThumbnailProps {
  imageId?: string;
  alt: string;
  className?: string;
}

export function MealThumbnail({
  imageId,
  alt,
  className = "w-14 h-14 rounded-xl",
}: MealThumbnailProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageId) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let active = true;

    getMealImageBlob(imageId).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  if (url) {
    return (
      <img
        src={url}
        alt={alt}
        className={`${className} object-cover border border-[var(--border)] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${className} bg-[var(--bg-soft)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] shrink-0`}
    >
      <Utensils className="w-5 h-5" />
    </div>
  );
}
