import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md shimmer-bg animate-pulse", className)}
      {...props}
    />
  );
}

export { Skeleton };
