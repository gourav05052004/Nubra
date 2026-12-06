import { Link } from "react-router-dom";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-ground text-text">
      <AppHeader />
      <main className="flex-1 container-page py-16">
        <div className="bg-surface border border-hairline p-8 max-w-xl space-y-4">
          <div className="font-mono text-small uppercase tracking-wider text-text-3">
            404 · Page not found
          </div>
          <h1 className="text-h1">This page does not exist</h1>
          <p className="text-base text-text-2">
            The link you followed may be outdated or mistyped. Jump back to your
            holdings or the SLBM overview.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/slbm" className="btn-primary">
              Go to SLBM
            </Link>
            <Link to="/holdings" className="btn-secondary">
              View holdings
            </Link>
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}

export default NotFoundPage;
