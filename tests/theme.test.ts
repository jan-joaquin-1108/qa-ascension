import { describe, expect, it } from "vitest";
import { parsePreference, resolveTheme } from "../src/app/theme.ts";

describe("colour theme", () => {
  it("follows the device unless the player picked one", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("treats a missing or unknown stored value as 'follow the device'", () => {
    expect(parsePreference(null)).toBe("system");
    expect(parsePreference("sepia")).toBe("system");
    expect(parsePreference("dark")).toBe("dark");
  });
});
