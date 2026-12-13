import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { CharacterWizard } from "@/components/onboarding/CharacterWizard";
import { EntranceView } from "@/components/onboarding/EntranceView";
import { ToastProvider } from "@/components/ui/Toast";
import { resetDbInstanceForTests } from "@/lib/database/db";
import { createCharacter, listCharacters } from "@/lib/database/repository";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: pushMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Entrance, Onboarding & Workspace End-to-End UI", () => {
  beforeEach(() => {
    pushMock.mockReset();
    resetDbInstanceForTests(`ui-db-${Math.random().toString(36).slice(2)}`);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          limit: 20,
          used: 0,
          remaining: 20,
          resetAt: Date.now() + 3_600_000,
          voiceLimitSeconds: 900,
          voiceUsedSeconds: 0,
          voiceRemainingSeconds: 900,
          storageMode: "memory",
        }),
      })
    );
  });

  it("renders the minimal entrance heading and navigates to /create when no characters exist", async () => {
    render(<EntranceView />);

    expect(screen.getByText("Make Your AI GF")).toBeInTheDocument();
    expect(screen.getByText("and Have Fun.")).toBeInTheDocument();

    const enterButton = screen.getByRole("button", { name: /enter/i });
    fireEvent.click(enterButton);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/create");
    });
  });

  it("completes the 3-step character creation wizard with single-selection validation and persistence", async () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <CharacterWizard />
        </ToastProvider>
      </ThemeProvider>
    );

    // Step 1 validation prevents empty name
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    expect(
      screen.getByText(/please enter a name for your character/i)
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/partner name/i);
    fireEvent.change(nameInput, { target: { value: "  Lyra  " } });
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    // Step 2: Partner type selection
    await waitFor(() => {
      expect(screen.getByText("What is your partner type?")).toBeInTheDocument();
    });

    // Cannot proceed without selection
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    expect(
      screen.getByText(/select one partner type to continue/i)
    ).toBeInTheDocument();

    const elfRadio = screen.getByRole("radio", { name: /elf/i });
    fireEvent.click(elfRadio);
    expect(elfRadio).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    // Step 3: Personality selection & creation
    await waitFor(() => {
      expect(
        screen.getByText("What is your partner’s behaviour?")
      ).toBeInTheDocument();
    });

    const caringRadio = screen.getByRole("radio", { name: /^caring/i });
    fireEvent.click(caringRadio);
    expect(caringRadio).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("button", { name: /create character/i }));

    await waitFor(async () => {
      const saved = await listCharacters();
      expect(saved).toHaveLength(1);
      expect(saved[0]?.name).toBe("Lyra");
      expect(saved[0]?.partnerType).toBe("elf");
      expect(saved[0]?.personality).toBe("caring");
      expect(saved[0]?.avatar.initials).toBe("LY");
    });
  });

  it("renders workspace with seeded character, opens memory manager and edit dialog", async () => {
    await createCharacter({
      name: "Ayushi",
      partnerType: "girlfriend",
      personality: "caring",
      voicePreference: "natural",
      language: "English",
      conversationStyle: "warm",
      responseLength: "balanced",
    });

    render(
      <ThemeProvider>
        <ToastProvider>
          <ChatWorkspace />
        </ToastProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Start talking with Ayushi")).toBeInTheDocument();
    });

    // Open character options menu -> Memory manager
    fireEvent.click(screen.getByRole("button", { name: /character options/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /memory manager/i }));

    await waitFor(() => {
      expect(screen.getByText("Ayushi’s Memory")).toBeInTheDocument();
    });

    const memInput = screen.getByLabelText(/add a memory for ayushi/i);
    fireEvent.change(memInput, { target: { value: "Loves iced matcha" } });
    fireEvent.click(screen.getByRole("button", { name: /^add$/i }));

    await waitFor(() => {
      expect(screen.getByText("Loves iced matcha")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /close dialog/i }));

    // Open Edit character dialog
    fireEvent.click(screen.getByRole("button", { name: /character options/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /edit character/i }));

    await waitFor(() => {
      expect(screen.getByText("Edit Ayushi")).toBeInTheDocument();
    });
  });
});
