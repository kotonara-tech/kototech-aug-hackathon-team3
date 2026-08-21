import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DetailPanel } from "./DetailPanel";
import type { PropertyDetail } from "@/lib/types";

const emptyDetail: PropertyDetail = {
  tsubo: "",
  builtYears: "",
  structure: "",
  propertyType: "",
  floors: "",
  parking: "",
};

describe("DetailPanel", () => {
  it("初期状態では入力欄が閉じている", () => {
    render(<DetailPanel value={emptyDetail} onChange={() => {}} />);
    expect(screen.queryByLabelText("坪数")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /詳細入力/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("タブを開くと6項目の入力欄が現れる", async () => {
    render(<DetailPanel value={emptyDetail} onChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /詳細入力/ }));

    expect(screen.getByLabelText("坪数")).toBeInTheDocument();
    expect(screen.getByLabelText("築年数")).toBeInTheDocument();
    expect(screen.getByLabelText("造り")).toBeInTheDocument();
    expect(screen.getByLabelText("種別")).toBeInTheDocument();
    expect(screen.getByLabelText("階層")).toBeInTheDocument();
    expect(screen.getByLabelText("駐車場")).toBeInTheDocument();
  });

  it("造りセレクトに木造が含まれる", async () => {
    render(<DetailPanel value={emptyDetail} onChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /詳細入力/ }));
    expect(screen.getByRole("option", { name: "木造" })).toBeInTheDocument();
  });

  it("入力すると項目名と値を伴って onChange が呼ばれる", async () => {
    const onChange = vi.fn();
    render(<DetailPanel value={emptyDetail} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: /詳細入力/ }));
    await userEvent.type(screen.getByLabelText("坪数"), "30");
    expect(onChange).toHaveBeenCalledWith("tsubo", "3");
  });

  it("もう一度クリックすると閉じる", async () => {
    render(<DetailPanel value={emptyDetail} onChange={() => {}} />);
    const tab = screen.getByRole("button", { name: /詳細入力/ });
    await userEvent.click(tab);
    await userEvent.click(tab);
    expect(screen.queryByLabelText("坪数")).not.toBeInTheDocument();
  });
});
