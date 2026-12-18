import type { ImgHTMLAttributes } from "react";

const DEFAULT_WIDTHS = [480, 640, 768, 960, 1200, 1400] as const;

type ResponsiveImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "srcSet" | "sizes"
> & {
  src: string;
  widths?: readonly number[];
  sizes?: string;
};

function withWidth(src: string, width: number) {
  try {
    const url = new URL(src, window.location.origin);
    url.searchParams.set("w", String(width));
    return url.toString();
  } catch {
    return src;
  }
}

export function ResponsiveImage({
  src,
  widths = DEFAULT_WIDTHS,
  sizes = "100vw",
  alt,
  loading = "lazy",
  decoding = "async",
  ...props
}: ResponsiveImageProps) {
  const srcSet = widths
    .map(width => `${withWidth(src, width)} ${width}w`)
    .join(", ");

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={loading}
      decoding={decoding}
      {...props}
    />
  );
}
