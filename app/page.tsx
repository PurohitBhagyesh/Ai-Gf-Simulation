import type { Metadata } from "next";
import { EntranceView } from "@/components/onboarding/EntranceView";

export const metadata: Metadata = {
  title: "AI GF Simulation — Make Your AI GF and Have Fun",
  description:
    "Enter AI GF Simulation to craft fictional AI characters with tailored personalities, local memory, and natural voice dialogue.",
};

export default function HomePage() {
  return <EntranceView />;
}
