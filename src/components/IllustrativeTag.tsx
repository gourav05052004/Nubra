import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

interface IllustrativeTagProps {
  variant?: "badge" | "icon";
  inverse?: boolean;
  label?: string;
}

const DEFAULT_TOOLTIP = "Illustrative. To be confirmed with compliance.";

export function IllustrativeTag({
  variant = "icon",
  inverse = false,
  label = "Illustrative",
}: IllustrativeTagProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <span
      ref={containerRef}
      className="relative inline-flex items-center align-middle"
    >
      {variant === "badge" ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={`${label}: ${DEFAULT_TOOLTIP}`}
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[13px] font-mono border min-h-[28px] cursor-pointer ${
            inverse
              ? "border-text-inverse/50 text-text-inverse bg-ground-inverse hover:bg-text-2"
              : "border-hairline text-text-2 bg-surface hover:border-text"
          }`}
        >
          <span>{label}</span>
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={DEFAULT_TOOLTIP}
          title={DEFAULT_TOOLTIP}
          className={`inline-flex items-center justify-center w-6 h-6 border cursor-pointer ${
            inverse
              ? "border-text-inverse/40 text-text-inverse hover:border-text-inverse"
              : "border-hairline text-text-3 hover:text-text hover:border-text bg-surface"
          }`}
        >
          <Info className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 mb-2 z-50 w-56 p-2.5 bg-ground-inverse text-text-inverse border border-text text-[13px] font-mono leading-snug text-left"
        >
          {DEFAULT_TOOLTIP}
        </span>
      )}
    </span>
  );
}
