export default function LogoMark({
  className = "h-9 w-9",
  label = "TaxMate",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="tm-gold" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE0A6" />
          <stop offset="0.5" stopColor="#F4B740" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11.5" fill="url(#tm-gold)" />
      <path
        d="M12.4 9.6h15.2v18.2l-2.5-1.7-2.5 1.7-2.6-1.7-2.6 1.7-2.5-1.7-2.5 1.7z"
        fill="#0A0F16"
        opacity="0.92"
      />
      <path
        d="M16.6 15.4h6.8M16.6 19.2h6.8"
        stroke="#FFD37A"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="27.6" cy="28.2" r="5.6" fill="#34D399" />
      <path
        d="M25.2 28.3l1.7 1.7 3.2-3.4"
        stroke="#04231a"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
