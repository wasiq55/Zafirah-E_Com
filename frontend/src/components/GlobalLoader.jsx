import { useSelector } from "react-redux";

const GlobalLoader = () => {
  const { pendingRequests, isRouteLoading } = useSelector((state) => state.ui);
  const isVisible = pendingRequests > 0 || isRouteLoading;

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/70 backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-200 bg-white/95 px-7 py-6 shadow-2xl">
        <div className="relative flex h-14 w-14 items-center justify-center">
          {/* Outer Espresso Spinner Ring */}
          <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-stone-200 border-t-[#3B1D0E] border-r-[#F2B23E]" />
          {/* Counter-Rotating Inner Ring */}
          <span className="absolute inset-2 animate-spin rounded-full border-2 border-stone-100 border-b-[#F2B23E] [animation-direction:reverse] [animation-duration:900ms]" />
          {/* Center Brand Monogram */}
          <span className="text-xs font-extrabold tracking-widest text-[#3B1D0E] animate-pulse">
            Z
          </span>
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#3B1D0E] animate-pulse">
          Loading...
        </p>
      </div>
    </div>
  );
};

export default GlobalLoader;
