interface WordmarkProps {
  inverse?: boolean;
  size?: "sm" | "md";
}

export function Wordmark({ inverse = false, size = "md" }: WordmarkProps) {
  const boxSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const innerSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5 font-display font-bold tracking-tight select-none">
      <span
        className={`inline-flex items-center justify-center border-2 border-text ${boxSize} ${
          inverse ? "bg-ground-alt" : "bg-accent shadow-[2px_2px_0_0_#04080F]"
        }`}
        aria-hidden="true"
      >
        <span
          className={`inline-block ${innerSize} ${
            inverse ? "bg-ground-inverse" : "bg-ground-inverse"
          }`}
        />
      </span>
      <span className={`${textSize} ${inverse ? "text-text-inverse" : "text-text"}`}>
        NUBRA
      </span>
    </span>
  );
}
