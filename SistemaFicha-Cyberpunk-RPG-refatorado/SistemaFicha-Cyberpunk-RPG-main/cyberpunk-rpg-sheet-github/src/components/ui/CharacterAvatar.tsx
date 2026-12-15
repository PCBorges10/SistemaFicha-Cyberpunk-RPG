"use client";

import React, { useEffect, useState } from "react";
import { ImageOff, User } from "lucide-react";
import { sanitizeImageUrl } from "@/lib/validation/imageUrl";

interface SafeCyberImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
  onStatusChange?: (status: "empty" | "loaded" | "error") => void;
}

/**
 * Renderiza exclusivamente URLs http(s):// válidas com fallback automático caso o link quebre.
 * Nunca renderiza strings Base64 (data:image).
 */
export function SafeCyberImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  fallback,
  onStatusChange,
}: SafeCyberImageProps) {
  const safeUrl = sanitizeImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!safeUrl) {
      onStatusChange?.("empty");
    }
  }, [safeUrl, onStatusChange]);

  if (!safeUrl || failed) {
    return <>{fallback}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeUrl}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={() => onStatusChange?.("loaded")}
      onError={() => {
        setFailed(true);
        onStatusChange?.("error");
      }}
      className={className}
    />
  );
}

interface CharacterAvatarProps {
  src?: string | null;
  name?: string;
  streetName?: string;
  sizeClass?: string;
  borderClass?: string;
  accentClass?: string;
  showEmptyLabel?: boolean;
  onStatusChange?: (status: "empty" | "loaded" | "error") => void;
}

export function CharacterAvatar({
  src,
  name = "",
  streetName = "",
  sizeClass = "w-12 h-12",
  borderClass = "border border-[#2d3343]",
  accentClass = "text-[#fcee0a]",
  showEmptyLabel = false,
  onStatusChange,
}: CharacterAvatarProps) {
  const safeUrl = sanitizeImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!safeUrl) {
      onStatusChange?.("empty");
    }
  }, [safeUrl, onStatusChange]);

  const initials = (streetName || name || "?").trim().slice(0, 2).toUpperCase();

  return (
    <div
      className={`${sizeClass} rounded-sm bg-[#090b10] ${borderClass} overflow-hidden shrink-0 flex items-center justify-center font-mono-tech font-bold ${accentClass}`}
    >
      {safeUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeUrl}
          alt={name || streetName || "Retrato"}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => onStatusChange?.("loaded")}
          onError={() => {
            setFailed(true);
            onStatusChange?.("error");
          }}
          className="w-full h-full object-cover"
        />
      ) : showEmptyLabel ? (
        <div className="text-center p-4 space-y-1.5">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#131722] border border-[#2a303f] flex items-center justify-center text-slate-500">
            {failed ? (
              <ImageOff className="w-6 h-6 text-[#ff003c]" />
            ) : (
              <User className="w-6 h-6" />
            )}
          </div>
          <p className="text-[11px] font-mono-tech text-slate-400 uppercase">
            {failed ? "LINK QUEBRADO" : "SEM RETRATO"}
          </p>
        </div>
      ) : failed ? (
        <ImageOff className="w-4 h-4 text-slate-500" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}
