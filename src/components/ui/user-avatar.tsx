import Image from "next/image";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  size?: number;
  className?: string;
}

export function UserAvatar({ name, size = 36, className }: UserAvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 overflow-hidden rounded-full",
        className
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src="/avatar.png"
        alt={name ? `Avatar ${name}` : "Avatar pengguna"}
        width={size}
        height={size}
        className="h-full w-full scale-[1.45] object-cover"
      />
    </span>
  );
}
