interface DoAnimeLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function DoAnimeLogo({ size = 28, showWordmark = true }: DoAnimeLogoProps) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="14"
          fill="#1c1c1c"
          stroke="#323232"
          strokeWidth="3"
        />
        <path
          d="M18 16H33C42.9411 16 50 23.0589 50 32C50 40.9411 42.9411 48 33 48H18V16Z"
          fill="#3db4f2"
        />
        <path d="M26 24L40 32L26 40V24Z" fill="#121212" />
      </svg>
      {showWordmark && (
        <span className="text-lg font-extrabold tracking-tight text-white">
          Do<span className="text-[#3db4f2]">Anime</span>
        </span>
      )}
    </span>
  );
}
