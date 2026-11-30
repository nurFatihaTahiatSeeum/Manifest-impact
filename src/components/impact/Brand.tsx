import { cn } from "@/lib/utils";
import logoAsset from "@/assets/impact-logo.png.asset.json";
import logoDarkAsset from "@/assets/impact-logo-dark.png.asset.json";
import markAsset from "@/assets/impact-mark.png.asset.json";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-2">
        <img src={markAsset.url} alt="" className={cn("h-10 w-10 object-contain", className)} />
        <span className="text-lg font-extrabold">Imp<span className="text-ember">Act</span></span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center">
      <img src={logoAsset.url} alt="ImpAct" className={cn("h-24 w-auto object-contain dark:hidden", className)} />
      <img src={logoDarkAsset.url} alt="" aria-hidden="true" className={cn("hidden h-24 w-auto object-contain dark:block", className)} />
    </span>
  );
}
