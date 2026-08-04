import { useEffect } from "react";

function getBgImage(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return "url('/manha.webp')";
  if (hour >= 10 && hour < 17) return "url('/dia.webp')";
  if (hour >= 17 && hour < 20) return "url('/tarde.webp')";
  return "url('/noite.webp')";
}

export function useDynamicBackground() {
  useEffect(() => {
    document.documentElement.style.setProperty("--bg-image", getBgImage());
  }, []);
}
