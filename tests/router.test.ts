import { describe, expect, it } from "vitest";
import { parseHash } from "../src/app/router.ts";

describe("routes", () => {
  it("opens the profile hub and each profile screen", () => {
    expect(parseHash("#/profile")).toEqual({ name: "profile" });
    expect(parseHash("#/profile/appearance")).toEqual({ name: "profile", section: "appearance" });
    expect(parseHash("#/profile/achievements")).toEqual({ name: "profile", section: "achievements" });
    expect(parseHash("#/profile/mastery")).toEqual({ name: "profile", section: "mastery" });
  });

  it("treats an unknown profile screen as not found", () => {
    expect(parseHash("#/profile/secrets")).toEqual({ name: "not-found" });
  });
});
