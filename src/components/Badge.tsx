export function Badge({ children, tone = "dark" }: { children: string; tone?: "dark" | "light" }) {
  return (
    <span
      className={`inline-block px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
        tone === "dark"
          ? "bg-[#2a1a12] !text-[#ffffff]"
          : "bg-[#ffffff] !text-[#2a1a12] border border-[#2a1a12]/20"
      }`}
    >
      {children}
    </span>
  );
}
