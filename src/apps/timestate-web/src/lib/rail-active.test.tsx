import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Landmark, PiggyBank } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";

import { ShellKit, ShellNavDisclosure } from "@timestate/feature-shell-kit";

afterEach(cleanup);

describe("rail active child indication", () => {
  it("marks only the actual pinned parent in icon mode, not the preview-open group", () => {
    render(
      <ShellKit.Provider compactAt={0} defaultOpen={false}>
        <ShellNavDisclosure label="Banking" icon={Landmark} pinned open onToggle={() => {}}>
          <a href="/banking/bank-accounts" aria-current="page">
            Bank Accounts
          </a>
        </ShellNavDisclosure>
        <ShellNavDisclosure label="Retirement" icon={PiggyBank} open onToggle={() => {}}>
          <a href="/retirement/pension">Pension</a>
        </ShellNavDisclosure>
      </ShellKit.Provider>,
    );
    expect(screen.getByRole("button", { name: "Banking" }).getAttribute("data-active-child")).toBe(
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Retirement" }).hasAttribute("data-active-child"),
    ).toBe(false);
    expect(screen.getByRole("button", { name: "Banking" }).hasAttribute("aria-current")).toBe(
      false,
    );
  });
  it("keeps expanded parent disclosure-only with the child as current page", () => {
    render(
      <ShellKit.Provider compactAt={0} defaultOpen>
        <ShellNavDisclosure label="Banking" icon={Landmark} pinned open onToggle={() => {}}>
          <a href="/banking/bank-accounts" aria-current="page">
            Bank Accounts
          </a>
        </ShellNavDisclosure>
      </ShellKit.Provider>,
    );
    expect(screen.getByRole("button", { name: "Banking" }).hasAttribute("data-active-child")).toBe(
      false,
    );
    expect(screen.getByRole("link", { name: "Bank Accounts" }).getAttribute("aria-current")).toBe(
      "page",
    );
  });
  it("opens on click (not hover), persists when the pointer leaves, and closes on link selection", async () => {
    render(
      <ShellKit.Provider compactAt={0} defaultOpen={false}>
        <ShellNavDisclosure label="Banking" icon={Landmark} pinned open onToggle={() => {}}>
          <a href="/banking/accounts" onClick={(event) => event.preventDefault()}>
            Accounts
          </a>
        </ShellNavDisclosure>
      </ShellKit.Provider>,
    );
    const trigger = screen.getByRole("button", { name: "Banking" });
    fireEvent.mouseEnter(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.mouseLeave(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("link", { name: "Accounts" }));
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
  });
});
