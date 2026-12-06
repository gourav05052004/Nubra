import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DemoControls } from "@/components/DemoControls";
import { ToastContainer } from "@/components/ToastContainer";
import { useSlbmStore } from "@/state/store";

const HomePage = lazy(() =>
  import("@/pages/HomePage").then((m) => ({ default: m.HomePage }))
);
const HoldingsPage = lazy(() =>
  import("@/pages/HoldingsPage").then((m) => ({ default: m.HoldingsPage }))
);
const StockPage = lazy(() =>
  import("@/pages/StockPage").then((m) => ({ default: m.StockPage }))
);
const SlbmLandingPage = lazy(() =>
  import("@/pages/SlbmLandingPage").then((m) => ({ default: m.SlbmLandingPage }))
);
const OrderTicketPage = lazy(() =>
  import("@/pages/OrderTicketPage").then((m) => ({ default: m.OrderTicketPage }))
);
const ReviewPage = lazy(() =>
  import("@/pages/ReviewPage").then((m) => ({ default: m.ReviewPage }))
);
const OrderStatusPage = lazy(() =>
  import("@/pages/OrderStatusPage").then((m) => ({ default: m.OrderStatusPage }))
);
const MyLendingPage = lazy(() =>
  import("@/pages/MyLendingPage").then((m) => ({ default: m.MyLendingPage }))
);
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-screen bg-ground text-text flex items-center justify-center font-mono text-small text-text-3">
      Loading…
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.15, ease: "easeOut" }}
      >
        <Suspense fallback={<RouteFallback />}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/holdings" element={<HoldingsPage />} />
            <Route path="/stock/:symbol" element={<StockPage />} />
            <Route path="/slbm" element={<SlbmLandingPage />} />
            <Route path="/slbm/lend/:symbol" element={<OrderTicketPage />} />
            <Route path="/slbm/review" element={<ReviewPage />} />
            <Route path="/slbm/order/:id" element={<OrderStatusPage />} />
            <Route path="/slbm/my-lending" element={<MyLendingPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

function AppShell() {
  const demoOpen = useSlbmStore((s) => s.demoOpen);

  return (
    <div className={demoOpen ? "lg:pr-[320px]" : ""}>
      <AnimatedRoutes />
      <ToastContainer />
      <DemoControls />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
