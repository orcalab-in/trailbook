import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "~/components/ui/Button";
import { applyTheme, readStoredTheme, type Theme } from "~/lib/theme";

export function ThemeToggle() {
  // Starts as null (unknown) so the icon only renders once mounted, matching
  // whatever the anti-flash head script already applied to <html>.
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    // Deliberately reads the DOM instead of deriving this from render:
    // the server has no theme preference, so the SSR/first-paint value
    // must be null (render nothing) to match hydration, then flip to the
    // real value right after mount. The anti-flash head script already
    // set data-theme before this runs, so there's no visible flash.
    const stored = readStoredTheme();
    const current = document.documentElement.getAttribute("data-theme");
    const resolved: Theme = stored ?? (current === "dark" ? "dark" : "light");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(resolved);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      {theme === "dark" ? (
        <Sun aria-hidden="true" className="size-5" />
      ) : (
        <Moon aria-hidden="true" className="size-5" />
      )}
    </Button>
  );
}
