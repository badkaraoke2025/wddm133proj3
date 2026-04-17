/*
  OfflineIndicator
  ----------------
  Small unobtrusive pill. Shows only when offline. Tells the user
  the app still works.
*/
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export function OfflineIndicator() {
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="offline-banner px-3 py-1.5 rounded-full"
          style={{
            background: "var(--fg)",
            color: "var(--bg)",
          }}
          role="status"
          aria-live="polite"
        >
          Offline · still works
        </motion.div>
      )}
    </AnimatePresence>
  );
}
