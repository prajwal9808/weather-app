interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 38 }: BrandMarkProps) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" rx="12" fill="#0C1B2A" />
      <circle cx="27.4" cy="12.8" r="5.2" fill="#C8F169" />
      <path
        d="M6.5 29.5c3.4-8.3 12.2-13 21-10.5 4 1.2 6.7 4.2 7.5 8.2"
        stroke="#F6F2E8"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path d="M9.5 34h21" stroke="#F6F2E8" strokeWidth="2.4" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}
