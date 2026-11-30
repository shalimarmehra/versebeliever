export default function VerseFlowLogo({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="10"
        fill="var(--vf-surface)"
        stroke="var(--vf-border-strong)"
        strokeWidth="1.2"
      />
      <path
        d="M9.5 12.2C12.2 11.2 15.2 11.6 18 13.5C20.8 11.6 23.8 11.2 26.5 12.2V23.8C23.8 22.9 20.8 23.2 18 25C15.2 23.2 12.2 22.9 9.5 23.8V12.2Z"
        stroke="var(--vf-forest)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 13.5V25"
        stroke="var(--vf-gold)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M12.5 16.5C13.9 16.2 15.1 16.4 16 17"
        stroke="var(--vf-sage)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M20 17C20.9 16.4 22.1 16.2 23.5 16.5"
        stroke="var(--vf-sage)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
