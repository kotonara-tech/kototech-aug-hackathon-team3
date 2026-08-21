import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OutlineNav } from "./OutlineNav";
import { ADVICE_SECTIONS } from "@/lib/sections";

describe("OutlineNav", () => {
  it("全セクションへのリンクを並べる", () => {
    render(<OutlineNav activeId={ADVICE_SECTIONS[0].id} />);
    for (const section of ADVICE_SECTIONS) {
      const link = screen.getByRole("link", { name: section.title });
      expect(link).toHaveAttribute("href", `#${section.id}`);
    }
  });

  it("表示中のセクションを現在地として示す", () => {
    const target = ADVICE_SECTIONS[1];
    render(<OutlineNav activeId={target.id} />);
    expect(
      screen.getByRole("link", { name: target.title }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("リンククリックで該当セクションへスクロールする", async () => {
    const scrollIntoView = vi.fn();
    const target = ADVICE_SECTIONS[2];
    const section = document.createElement("section");
    section.id = target.id;
    section.scrollIntoView = scrollIntoView;
    document.body.appendChild(section);

    render(<OutlineNav activeId={ADVICE_SECTIONS[0].id} />);
    await userEvent.click(screen.getByRole("link", { name: target.title }));

    expect(scrollIntoView).toHaveBeenCalled();
    section.remove();
  });
});
