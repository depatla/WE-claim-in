"use client";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { ReactNode, useEffect, useState } from "react";

const cache = createCache({ key: "mui", prepend: true });

export default function ThemeRegistry({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent flash by ensuring client-side hydration matches server
  if (!mounted) {
    return <CacheProvider value={cache}>{children}</CacheProvider>;
  }

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
