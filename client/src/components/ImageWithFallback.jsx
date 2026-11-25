import { useState } from "react";

// Inline SVG shown when an image URL is broken (so the layout never collapses)
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#d6e4d9"/><text x="400" y="265" font-family="Arial" font-size="64" font-weight="bold" fill="#1f7a33" text-anchor="middle">One8</text></svg>`
  );

export default function ImageWithFallback({ src, alt = "", ...rest }) {
  const [failed, setFailed] = useState(false);
  return <img src={failed || !src ? PLACEHOLDER : src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}
