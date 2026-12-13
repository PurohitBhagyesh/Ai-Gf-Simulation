"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { getCharacterCount } from "@/lib/database/repository";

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
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M31.5 48.5C22.2 41.5 11.5 32.8 11.5 21.6C11.5 16.3 15.5 12.2 20.4 12.2C24.4 12.2 28.2 14.8 30.8 18.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.65"
      />
      {withSpark ? (
        <>
          <path
            d="M49 7L53 3M55 12L60 11M43 5L44 1"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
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
      viewBox="0 0 140 84"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {filled ? (
        <path
          d="M36 66H104C116.5 66 125 57.5 125 46.5C125 36.8 117.6 29.2 108 28C105.5 16.2 95.2 8 82.5 8C72 8 63 13.6 58.6 22.2C55.2 20.4 51.2 19.5 47 19.5C34.8 19.5 25 28.8 24.4 40.6C16.8 42.5 11.5 48.8 11.5 56.2C11.5 62.2 16.5 66 24 66H36Z"
          fill="currentColor"
          fillOpacity="0.18"
        />
      ) : null}
      <path
        d="M34 64H105C117 64 126 55.5 126 45C126 35.6 118.5 28 108.8 27C106.2 15.5 96 7.5 83.2 7.5C72.6 7.5 63.4 13.2 59 22C55.6 20.2 51.6 19.2 47.4 19.2C35.2 19.2 25.4 28.5 24.8 40.3C17.2 42.2 12 48.5 12 55.8C12 61.5 17 64 24 64H34Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M114 20C119 22 123 26 125 31M18 35C14 38 11 42 10 47"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function EntranceView() {
  const router = useRouter();
  const [entering, setEntering] = React.useState(false);

  const handleEnter = async () => {
    if (entering) return;
    setEntering(true);
    try {
      const count = await getCharacterCount();
      router.push(count > 0 ? "/chat" : "/create");
    } catch {
      router.push("/create");
    }
  };

  return (
    <main
      id="main-content"
      className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-page px-6 py-12"
    >
      {/* Hand-drawn sketchy doodles matching the canvas composition */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none text-teal/65 dark:text-ink/85"
      >
        {/* Left-side & bottom cloud band */}
        <SketchCloud
          filled
          className="absolute -left-2 top-[8%] w-28 sm:left-6 sm:top-[10%] sm:w-40 md:w-48"
        />
        <SketchCloud className="absolute left-12 top-[22%] w-20 sm:left-24 sm:top-[28%] sm:w-32 md:left-32 md:w-36" />
        <SketchCloud
          filled
          className="hidden sm:block sm:absolute sm:-left-3 sm:top-[44%] sm:w-36 md:w-44"
        />
        <SketchCloud
          filled
          className="absolute left-2 bottom-[14%] w-28 sm:left-8 sm:bottom-[18%] sm:w-40 md:w-48"
        />
        <SketchCloud className="absolute left-[22%] bottom-3 w-24 sm:left-28 sm:bottom-[8%] sm:w-32 md:left-40 md:w-36" />
        <SketchCloud className="hidden sm:block sm:absolute sm:left-4 sm:bottom-3 sm:w-28" />

        {/* Right-side & upper-edge clouds */}
        <SketchCloud
          filled
          className="absolute -right-3 top-[12%] w-28 sm:right-8 sm:top-[12%] sm:w-40 md:w-44"
        />
        <SketchCloud className="hidden md:block md:absolute md:right-28 md:top-[26%] md:w-32" />
        <SketchCloud
          filled
          className="absolute -right-2 bottom-[12%] w-28 sm:right-10 sm:bottom-[14%] sm:w-40 md:w-44"
        />
        <SketchCloud className="hidden sm:block sm:absolute sm:right-[24%] sm:bottom-4 sm:w-32" />
        <SketchCloud className="hidden lg:block lg:absolute lg:left-[44%] lg:top-4 lg:w-32" />

        {/* Scattered hand-drawn hearts across all quadrants */}
        <SketchHeart
          withSpark
          className="absolute left-[18%] top-5 w-8 -rotate-12 sm:left-[26%] sm:top-[16%] sm:w-11"
        />
        <SketchHeart className="absolute left-[46%] top-6 w-7 rotate-6 sm:left-[42%] sm:top-[10%] sm:w-9" />
        <SketchHeart
          withSpark
          className="absolute right-[24%] top-8 w-8 rotate-12 sm:right-[28%] sm:top-[15%] sm:w-10"
        />
        <SketchHeart className="absolute right-[8%] top-[28%] w-8 -rotate-6 sm:right-[10%] sm:top-[32%] sm:w-10" />
        <SketchHeart className="hidden sm:block sm:absolute sm:left-[18%] sm:top-[52%] sm:w-9 sm:-rotate-12" />
        <SketchHeart className="hidden sm:block sm:absolute sm:right-[16%] sm:top-[48%] sm:w-9 sm:rotate-12" />
        <SketchHeart
          withSpark
          className="absolute left-[10%] top-[34%] w-7 rotate-6 sm:left-[22%] sm:bottom-[30%] sm:top-auto sm:w-10"
        />
        <SketchHeart className="hidden md:block md:absolute md:left-[36%] md:bottom-[20%] md:w-8 md:-rotate-6" />
        <SketchHeart
          withSpark
          className="absolute right-[10%] bottom-[26%] w-9 rotate-6 sm:right-[18%] sm:bottom-[26%] sm:w-11"
        />
        <SketchHeart className="absolute left-[48%] bottom-6 w-7 -rotate-12 sm:left-[50%] sm:bottom-[10%] sm:w-9" />
        <SketchHeart className="absolute right-[28%] bottom-5 w-7 rotate-12 sm:right-[32%] sm:bottom-[16%] sm:w-9" />
        <SketchHeart className="hidden lg:block lg:absolute lg:left-[30%] lg:top-[28%] lg:w-7 lg:rotate-12" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex max-w-3xl flex-col items-center text-center"
      >
        <h1 className="font-serif text-[42px] font-normal leading-[1.04] tracking-[-0.025em] text-ink sm:text-[60px] md:text-[74px]">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="block"
          >
            Make Your AI GF
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 block text-teal dark:text-salmon"
          >
            <span className="inline-block border-b-2 border-salmon pb-1">
              and Have Fun.
            </span>
          </motion.span>
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 sm:mt-12"
        >
          <button
            type="button"
            onClick={handleEnter}
            disabled={entering}
            className="group inline-flex h-12 items-center gap-3 rounded-lg bg-teal px-7 text-[15px] font-medium text-teal-fg transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-teal-hover dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover active:scale-[0.98] disabled:opacity-65 cursor-pointer"
          >
            <span>{entering ? "Entering" : "Enter"}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </button>
        </motion.div>
      </motion.div>
    </main>
  );
}
