import { describe, it, expect } from "vitest";
import { errorHint } from "../src/tools.js";

describe("errorHint", () => {
  it("names zoho_describe_workspace for errorCode 7409 (table does not exist)", () => {
    expect(errorHint(7409)).toContain("zoho_describe_workspace");
  });
  it("is empty for other codes", () => {
    expect(errorHint(7103)).toBe("");
    expect(errorHint(null)).toBe("");
  });
});
