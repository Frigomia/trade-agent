import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { InputBase, TextField } from "@mui/material";
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");

describe("focus ring on text fields", () => {
  // The box around a field draws its own ring; the global ring on the input sat inside it.
  it("takes the global ring off the input inside a field, outside any layer", () => {
    // A rule that starts its line is unlayered here, so it can override the global ring above it.
    expect(css).toMatch(/^\.MuiInputBase-input:focus-visible \{\s*outline: none;/m);
    expect(css.indexOf(".MuiInputBase-input:focus-visible")).toBeGreaterThan(css.indexOf("\n:focus-visible"));
  });

  // Forced colors drop box shadows and repaint borders, so the outlined field needs a real outline.
  it("rings a focused outlined field when the system forces its own colors", () => {
    expect(css).toMatch(
      /^@media \(forced-colors: active\) \{\s*\.MuiOutlinedInput-root\.Mui-focused \{\s*outline: 2px solid Highlight;/m,
    );
  });

  it("covers every kind of field the app uses: text, multiline, select and bare input", () => {
    render(
      <>
        <TextField slotProps={{ htmlInput: { "aria-label": "text" } }} />
        <TextField multiline slotProps={{ htmlInput: { "aria-label": "notes" } }} />
        <TextField select slotProps={{ select: { native: true }, htmlInput: { "aria-label": "choice" } }}>
          <option value="a">a</option>
        </TextField>
        <InputBase inputProps={{ "aria-label": "bare" }} />
      </>,
    );

    for (const name of ["text", "notes", "choice", "bare"]) {
      expect(screen.getByLabelText(name)).toHaveClass("MuiInputBase-input");
    }
  });
});
