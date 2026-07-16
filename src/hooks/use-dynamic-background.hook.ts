import { useEffect } from "react";

function getBgImage(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return "url('/manha.png')";
  if (hour >= 10 && hour < 17) return "url('/dia.png')";
  if (hour >= 17 && hour < 20) return "url('/tarde.png')";
  return "url('/noite.png')";
}

export function useDynamicBackground() {
  useEffect(() => {
    document.documentElement.style.setProperty("--bg-image", getBgImage());
  }, []);
}
