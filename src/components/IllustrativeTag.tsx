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
          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[13px] font-mono border-2 min-h-[28px] cursor-pointer ${
            inverse
              ? "border-ground-alt text-text-inverse bg-ground-inverse hover:bg-accent hover:text-ground-inverse"
              : "border-text text-text bg-ground hover:bg-ground-alt"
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
          className={`inline-flex items-center justify-center w-6 h-6 border-2 cursor-pointer ${
            inverse
              ? "border-ground-alt text-text-inverse hover:bg-accent hover:text-ground-inverse"
              : "border-text text-text hover:bg-ground-alt bg-ground"
          }`}
        >
          <Info className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-0 mb-2 z-50 w-56 p-2.5 bg-ground-inverse text-text-inverse border-2 border-ground-alt shadow-[3px_3px_0_0_#507DBC] text-[13px] font-mono leading-snug text-left"
        >
          {DEFAULT_TOOLTIP}
        </span>
      )}
    </span>
  );
}
