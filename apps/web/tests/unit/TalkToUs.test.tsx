import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import TalkToUs from "../../src/components/TalkToUs/TalkToUs";

describe("TalkToUs", () => {
  it("opens when the launcher is clicked", () => {
    render(<TalkToUs />);

    fireEvent.click(screen.getByRole("button", { name: "Talk to Us" }));

    expect(
      screen.getByRole("dialog", { name: "Talk To Us" }),
    ).toBeInTheDocument();
  });
});
