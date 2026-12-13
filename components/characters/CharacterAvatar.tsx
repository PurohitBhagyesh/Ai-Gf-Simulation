"use client";

import { AVATAR_STYLES } from "@/config/constants";
import type { AvatarStyleId, CharacterAvatarConfig } from "@/types/domain";

interface CharacterAvatarProps {
  avatar: CharacterAvatarConfig;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses: Record<NonNullable<CharacterAvatarProps["size"]>, string> = {
  sm: "h-8 w-8 rounded-lg text-[12px]",
  md: "h-10 w-10 rounded-lg text-[13px]",
  lg: "h-14 w-14 rounded-xl text-[18px]",
  xl: "h-20 w-20 rounded-xl text-[24px]",
};

export function CharacterAvatar({
  avatar,
  name,
  size = "md",
  className = "",
}: CharacterAvatarProps) {
  const palette =
    AVATAR_STYLES[avatar.styleId as AvatarStyleId] ?? AVATAR_STYLES["salmon-teal"];

  return (
    <div
      aria-label={`${name} avatar`}
      className={`inline-flex shrink-0 items-center justify-center border font-serif font-medium select-none ${sizeClasses[size]} ${className}`}
      style={{
        backgroundColor: palette.bg,
        color: palette.fg,
        borderColor: palette.ring,
      }}
    >
      {avatar.initials}
    </div>
  );
}
