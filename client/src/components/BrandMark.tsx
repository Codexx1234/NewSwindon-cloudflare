import { cn } from "@/lib/utils";

export function BrandMark({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)} aria-label="NewSwindon School of English">
      <img
        src="/newswindon-symbol-original.png"
        alt=""
        className="h-10 w-[52px] shrink-0 object-contain md:h-11 md:w-[58px]"
      />
      <img
        src="/newswindon-wordmark-original.png"
        alt="NewSwindon School of English"
        className="h-auto w-[142px] object-contain md:w-[166px]"
      />
    </div>
  );
}
