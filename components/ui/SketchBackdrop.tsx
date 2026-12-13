function SketchHeart({
  className = "",
  withSpark = false,
}: {
  className?: string;
  withSpark?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 60"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M32 51C21 43.2 8.5 33.4 8.5 21.2C8.5 14.2 13.8 9.2 20.2 9.2C25 9.2 29.2 11.9 32 16.4C34.8 11.9 39 9.2 43.8 9.2C50.2 9.2 55.5 14.2 55.5 21.2C55.5 33.4 43 43.2 32 51Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M31.5 48.5C22.2 41.5 11.5 32.8 11.5 21.6C11.5 16.3 15.5 12.2 20.4 12.2C24.4 12.2 28.2 14.8 30.8 18.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.6"
      />
      {withSpark ? (
        <path
          d="M49 7L53 3M55 12L60 11M43 5L44 1"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}

function SketchCloud({
  className = "",
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 144 88"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {filled ? (
        <path
          d="M38 68H106C118.5 68 127 59.5 127 48.5C127 38.8 119.6 31.2 110 30C107.5 18.2 97.2 10 84.5 10C74 10 65 15.6 60.6 24.2C57.2 22.4 53.2 21.5 49 21.5C36.8 21.5 27 30.8 26.4 42.6C18.8 44.5 13.5 50.8 13.5 58.2C13.5 64.2 18.5 68 26 68H38Z"
          fill="currentColor"
          fillOpacity="0.14"
        />
      ) : null}
      <path
        d="M36 66H107C119 66 128 57.5 128 47C128 37.6 120.5 30 110.8 29C108.2 17.5 98 9.5 85.2 9.5C74.6 9.5 65.4 15.2 61 24C57.6 22.2 53.6 21.2 49.4 21.2C37.2 21.2 27.4 30.5 26.8 42.3C19.2 44.2 14 50.5 14 57.8C14 63.5 19 66 26 66H36Z"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M116 22C121 24 125 28 127 33M20 37C16 40 13 44 12 49"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}

interface SketchBackdropProps {
  variant?: "entrance" | "workspace" | "page";
}

export function SketchBackdrop({ variant = "page" }: SketchBackdropProps) {
  if (variant === "entrance") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none text-teal/65 dark:text-ink/85"
      >
        {/* Clean perimeter clouds — never overlapping central heading or Enter button */}
        <SketchCloud
          filled
          className="absolute left-3 top-6 w-24 sm:left-8 sm:top-10 sm:w-36 md:w-44"
        />
        <SketchCloud className="hidden sm:block sm:absolute sm:left-16 sm:top-[30%] sm:w-28 md:left-24 md:w-32" />
        <SketchCloud
          filled
          className="hidden md:block md:absolute md:left-6 md:top-[52%] md:w-36"
        />
        <SketchCloud
          filled
          className="absolute left-3 bottom-6 w-24 sm:left-10 sm:bottom-10 sm:w-36 md:w-44"
        />
        <SketchCloud className="hidden sm:block sm:absolute sm:left-[22%] sm:bottom-5 sm:w-28 md:left-[26%] md:w-32" />

        <SketchCloud
          filled
          className="absolute right-3 top-8 w-24 sm:right-10 sm:top-10 sm:w-36 md:w-40"
        />
        <SketchCloud className="hidden md:block md:absolute md:right-14 md:top-[34%] md:w-28" />
        <SketchCloud
          filled
          className="absolute right-3 bottom-6 w-24 sm:right-10 sm:bottom-10 sm:w-36 md:w-40"
        />
        <SketchCloud className="hidden sm:block sm:absolute sm:right-[22%] sm:bottom-5 sm:w-28" />

        {/* Perimeter hearts with safe clearance from centered typography */}
        <SketchHeart
          withSpark
          className="absolute left-[28%] top-5 w-7 -rotate-12 sm:left-[26%] sm:top-14 sm:w-10"
        />
        <SketchHeart className="hidden sm:block sm:absolute sm:left-[48%] sm:top-7 sm:w-8 sm:rotate-6" />
        <SketchHeart
          withSpark
          className="absolute right-[28%] top-6 w-7 rotate-12 sm:right-[26%] sm:top-14 sm:w-9"
        />
        <SketchHeart className="hidden md:block md:absolute md:left-14 md:top-[44%] md:w-8 md:-rotate-6" />
        <SketchHeart className="hidden md:block md:absolute md:right-14 md:top-[56%] md:w-8 md:rotate-12" />
        <SketchHeart
          withSpark
          className="absolute left-[30%] bottom-5 w-7 rotate-6 sm:left-[18%] sm:bottom-[26%] sm:w-9"
        />
        <SketchHeart
          withSpark
          className="absolute right-[28%] bottom-6 w-7 -rotate-6 sm:right-[18%] sm:bottom-[26%] sm:w-10"
        />
        <SketchHeart className="hidden sm:block sm:absolute sm:left-[49%] sm:bottom-7 sm:w-8 sm:-rotate-12" />
      </div>
    );
  }

  if (variant === "workspace") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none text-teal/20 dark:text-ink/18"
      >
        {/* Bounded strictly inside the conversation pane — never clipped by header/composer/sidebar */}
        <SketchCloud
          filled
          className="hidden md:block md:absolute md:left-5 md:top-5 md:w-28"
        />
        <SketchCloud
          filled
          className="hidden md:block md:absolute md:right-5 md:top-6 md:w-28"
        />
        <SketchCloud className="hidden lg:block lg:absolute lg:left-6 lg:bottom-6 lg:w-28" />
        <SketchCloud className="hidden lg:block lg:absolute lg:right-6 lg:bottom-6 lg:w-28" />
        <SketchHeart
          withSpark
          className="absolute left-4 top-4 w-7 -rotate-12 sm:left-8 sm:top-8 sm:w-8"
        />
        <SketchHeart className="absolute right-4 top-4 w-7 rotate-12 sm:right-8 sm:top-8 sm:w-8" />
        <SketchHeart className="hidden sm:block sm:absolute sm:left-8 sm:bottom-10 sm:w-7 sm:rotate-6" />
        <SketchHeart
          withSpark
          className="hidden sm:block sm:absolute sm:right-8 sm:bottom-10 sm:w-8 sm:-rotate-6"
        />
      </div>
    );
  }

  // "page" variant for centered max-w-3xl routes (/create, /settings, /guide, /privacy)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none text-teal/22 dark:text-ink/20"
    >
      {/* Placed in outer desktop gutters outside max-w-3xl so cards never slice them in half */}
      <SketchCloud
        filled
        className="hidden xl:block xl:absolute xl:left-6 xl:top-20 xl:w-36"
      />
      <SketchCloud className="hidden xl:block xl:absolute xl:left-10 xl:bottom-16 xl:w-32" />
      <SketchCloud
        filled
        className="hidden xl:block xl:absolute xl:right-6 xl:top-24 xl:w-36"
      />
      <SketchCloud className="hidden xl:block xl:absolute xl:right-10 xl:bottom-16 xl:w-32" />
      <SketchHeart
        withSpark
        className="absolute right-4 top-4 w-7 rotate-12 xl:left-16 xl:right-auto xl:top-[48%] xl:w-9 xl:-rotate-12"
      />
      <SketchHeart
        withSpark
        className="hidden xl:block xl:absolute xl:right-16 xl:top-[52%] xl:w-9 xl:rotate-12"
      />
    </div>
  );
}
