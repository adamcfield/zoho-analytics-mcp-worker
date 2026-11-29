import { describe, it, expect } from "vitest";
import { errorHint } from "../src/tools.js";

describe("errorHint", () => {
  it("tells the model what to do for errorCode 7407", () => {
    expect(errorHint(7407)).toContain("zoho_describe_workspace");
    expect(errorHint(7407)).toContain("double-quote");
    expect(errorHint(1234)).toBe("");
    expect(errorHint(null)).toBe("");
  });
});
