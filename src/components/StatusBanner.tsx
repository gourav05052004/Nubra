import { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

export type BannerTone = "error" | "warn" | "ok" | "info";

interface StatusBannerProps {
  tone: BannerTone;
  statusLabel: string;
  title: string;
  description: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
}

const TONE_MAP: Record<
  BannerTone,
  { bg: string; color: string; Icon: typeof XCircle }
> = {
  error: {
    bg: "bg-status-error-tint",
    color: "text-status-error",
    Icon: XCircle,
  },
  warn: {
    bg: "bg-status-warn-tint",
    color: "text-status-warn",
    Icon: AlertTriangle,
  },
  ok: {
    bg: "bg-status-ok-tint",
    color: "text-status-ok",
    Icon: CheckCircle2,
  },
  info: {
    bg: "bg-surface",
    color: "text-text",
    Icon: Info,
  },
};

export function StatusBanner({
  tone,
  statusLabel,
  title,
  description,
  primaryAction,
  secondaryAction,
}: StatusBannerProps) {
  const { bg, color, Icon } = TONE_MAP[tone];

  return (
    <div role="status" aria-live="polite" className={`${bg} brutal-card p-6 w-full`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-6 h-6 shrink-0 mt-0.5 ${color}`} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <div className={`text-small font-medium uppercase tracking-wider mb-1 ${color}`}>
            {statusLabel}
          </div>
          <h2 className="text-h2 text-text mb-1">{title}</h2>
          <p className="text-base text-text-2 mb-4">{description}</p>
          {(primaryAction || secondaryAction) && (
            <div className="flex flex-wrap items-center gap-3">
              {primaryAction}
              {secondaryAction}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
