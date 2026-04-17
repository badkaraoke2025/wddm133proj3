/*
  InstallPrompt
  -------------
  Captures the `beforeinstallprompt` event (Chromium) and surfaces a
  manual install button. Hidden once installed or unavailable.
  Also detects standalone display mode (already installed).
*/
import { useEffect, useState } from "react";

type DeferredPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Props = { variant?: "banner" | "settings" };

export function InstallPrompt({ variant = "banner" }: Props) {
  const [deferred, setDeferred] = useState<DeferredPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS
      // @ts-expect-error iOS-only property
      window.navigator.standalone === true;
    setInstalled(isStandalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as DeferredPrompt);
    };

    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferred(null);
  }

  if (installed) {
    return variant === "settings" ? (
      <p style={{ color: "var(--fg-muted)", fontFamily: "var(--font-mono)", fontSize: "0.8125rem" }}>
        Installed on this device.
      </p>
    ) : null;
  }

  if (!deferred) {
    return variant === "settings" ? (
      <p style={{ color: "var(--fg-muted)", fontFamily: "var(--font-mono)", fontSize: "0.8125rem", lineHeight: 1.6 }}>
        Install from your browser menu. On iOS Safari: Share → Add to Home Screen. On Chrome desktop: address bar → install icon.
      </p>
    ) : null;
  }

  if (variant === "banner") {
    return (
      <div className="install-card p-4 flex items-center justify-between gap-4">
        <div>
          <div className="label" style={{ color: "var(--bg-deep)" }}>
            Install
          </div>
          <div className="display text-lg mt-1">Put Three on your home screen.</div>
        </div>
        <button
          type="button"
          onClick={handleInstall}
          className="btn-ghost shrink-0"
          style={{
            background: "var(--bg)",
            color: "var(--fg)",
            padding: "0.5rem 1rem",
          }}
        >
          Install
        </button>
      </div>
    );
  }

  return (
    <button type="button" onClick={handleInstall} className="btn-ink">
      Install Three
    </button>
  );
}
