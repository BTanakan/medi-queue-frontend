import type { ComponentProps } from "react";

const control =
  "h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm shadow-xs disabled:bg-zinc-100 disabled:text-zinc-600";

export function Input(props: ComponentProps<"input">) {
  return <input className={control + " w-full min-w-0"} {...props} />;
}
export function Select(props: ComponentProps<"select">) {
  return (
    <select
      className={control + " max-w-full cursor-pointer pr-6"}
      {...props}
    />
  );
}
export function Button({
  primary = false,
  ...props
}: ComponentProps<"button"> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md px-4 font-bold transition-colors " +
        (primary
          ? "bg-(--accent) hover:bg-[#83e600]"
          : "border border-zinc-200 bg-white hover:bg-zinc-100")
      }
      {...props}
    />
  );
}
