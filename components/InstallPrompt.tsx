"use client";

import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "kbn-install-dismissed";

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  // Default to hidden until client-side checks run, so there's no flash of
  // a banner the server can't know whether to show.
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const standaloneDisplay = window.matchMedia("(display-mode: standalone)").matches;
    const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standaloneDisplay || iosStandalone);

    const ua = window.navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));

    try {
      setDismissed(window.localStorage.getItem(DISMISSED_KEY) === "1");
    } catch {
      setDismissed(false);
    }

    function handleBeforeInstallPrompt(event: Event) {
      // Chrome/Edge fire this automatically; we stop it from showing its own
      // mini-infobar and hold onto it until the user clicks our button.
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // localStorage can throw in private-browsing modes — dismissal just
      // won't persist across visits, which is a harmless fallback.
    }
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    // prompt() must be called from a direct user-gesture handler (this
    // onClick) — browsers reject it otherwise, so we never call it eagerly.
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  if (isStandalone || dismissed) return null;

  // Floating card, not an in-flow bar: it appears only after the browser
  // fires beforeinstallprompt (after load), and as an in-flow bar above the
  // header it pushed the whole page down (layout shift). Sits above the
  // mobile bottom tab bar.
  const shell =
    "fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-lg flex-wrap items-center justify-center gap-3 rounded-lg border border-sand bg-paper px-4 py-3 text-center text-sm text-ink shadow-lg md:inset-x-auto md:bottom-6 md:right-6 md:max-w-sm";
  const dismissClass = "inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center px-2 text-sm underline";

  if (isIOS) {
    return (
      <div role="region" aria-label="Install app" className={shell}>
        <span>
          To install: tap <strong>Share</strong>, then &quot;Add to Home Screen&quot;.
        </span>
        <button type="button" onClick={handleDismiss} className={dismissClass}>
          Dismiss
        </button>
      </div>
    );
  }

  if (!deferredPrompt) return null;

  return (
    <div role="region" aria-label="Install app" className={shell}>
      <span>Install KBN Business Directory for quick access, even offline.</span>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={handleInstall} className={buttonClasses("primary", "min-h-[44px]")}>
          Install app
        </button>
        <button type="button" onClick={handleDismiss} className={dismissClass}>
          Not now
        </button>
      </div>
    </div>
  );
}
