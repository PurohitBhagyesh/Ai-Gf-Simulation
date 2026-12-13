import type { Metadata } from "next";
import { CharacterWizard } from "@/components/onboarding/CharacterWizard";

export const metadata: Metadata = {
  title: "Create Character",
  description:
    "Design a fictional AI partner in three steps with custom name, relationship archetype, personality, and voice preferences.",
};

export default function CreateCharacterPage() {
  return <CharacterWizard />;
}
