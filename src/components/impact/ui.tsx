import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...p }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className={cn("glass p-5", className)}
      {...p}
    >
      {children}
    </motion.div>
  );
}

type V = "ember" | "ghost" | "soft" | "lime";
const vs: Record<V, string> = {
  ember: "bg-ember text-primary-foreground shadow-glow",
  ghost: "border border-border text-foreground hover:bg-secondary",
  soft: "bg-secondary text-secondary-foreground",
  lime: "bg-accent text-accent-foreground",
};
export function Tap({ v = "ember", className, children, ...p }: HTMLMotionProps<"button"> & { v?: V }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 500, damping: 20 }}
      className={cn("inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-40", vs[v], className)}
      {...p}
    >
      {children}
    </motion.button>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{children}</p>;
}

export const inputCls =
  "w-full rounded-xl border border-input bg-secondary/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";
