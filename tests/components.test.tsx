import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { CharacterWizard } from "@/components/onboarding/CharacterWizard";
import { EntranceView } from "@/components/onboarding/EntranceView";
import { ToastProvider } from "@/components/ui/Toast";
import { resetDbInstanceForTests } from "@/lib/database/db";
import { listCharacters } from "@/lib/database/repository";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: pushMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Entrance & Onboarding UI", () => {
  beforeEach(() => {
    pushMock.mockReset();
    resetDbInstanceForTests(`ui-db-${Math.random().toString(36).slice(2)}`);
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
});
