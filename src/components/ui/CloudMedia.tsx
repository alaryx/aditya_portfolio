import Image from "next/image";

import { optimisedImageUrl } from "@/lib/media-url";

type Asset = {
  secureUrl: string;
  resourceType: "IMAGE" | "VIDEO" | "RAW";
  width?: number | null;
  height?: number | null;
  altText?: string | null;
};

type CloudMediaProps = {
  asset: Asset;
  alt?: string | null;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** Fill the parent (which must be positioned) instead of intrinsic sizing. */
  fill?: boolean;
};

/** Renders a Cloudinary image (optimised via next/image) or video. */
export default function CloudMedia({ asset, alt, sizes = "(min-width: 1024px) 50vw, 100vw", className = "", priority, fill }: CloudMediaProps) {
  const label = alt ?? asset.altText ?? "";

  if (asset.resourceType === "VIDEO") {
    return (
      <video
        src={asset.secureUrl}
        controls
        preload="metadata"
        playsInline
        className={`${fill ? "absolute inset-0 size-full object-cover" : "h-auto w-full"} ${className}`}
        aria-label={label || undefined}
      />
    );
  }

  if (fill || !asset.width || !asset.height) {
    return (
      <Image
        src={optimisedImageUrl(asset.secureUrl)}
        alt={label}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <Image
      src={optimisedImageUrl(asset.secureUrl)}
      alt={label}
      width={asset.width}
      height={asset.height}
      sizes={sizes}
      priority={priority}
      className={`h-auto w-full ${className}`}
    />
  );
}
