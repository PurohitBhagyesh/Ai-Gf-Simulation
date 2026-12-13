"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";
import { getCharacterCount } from "@/lib/database/repository";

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
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <SketchBackdrop variant="entrance" />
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
            className="group inline-flex h-13 min-w-[210px] items-center justify-center gap-3 rounded-xl border border-hairline bg-teal px-8 text-[15px] font-medium text-teal-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-teal-hover dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover active:scale-[0.97] disabled:opacity-65 cursor-pointer sm:min-w-0"
          >
            <span>{entering ? "Entering" : "Enter"}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </motion.div>
      </motion.div>
    </main>
  );
}
