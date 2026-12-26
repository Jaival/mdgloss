import { describe, expect, it } from "vitest";
import {
  colorScheme,
  isAccentSetting,
  isLayoutMode,
  isTextSize,
  isThemeSetting,
  parseAccent,
  parseLayout,
  parseSetting,
  parseTextSize,
  resolveTheme,
} from "./theme";

describe("resolveTheme", () => {
  it("follows the OS only for the system setting", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("sepia", true)).toBe("sepia");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("colorScheme", () => {
  it("treats sepia as a light theme", () => {
    expect(colorScheme("sepia")).toBe("light");
    expect(colorScheme("light")).toBe("light");
    expect(colorScheme("dark")).toBe("dark");
  });
});

describe("parseSetting", () => {
  it("keeps known settings and falls back to system", () => {
    expect(parseSetting("sepia")).toBe("sepia");
    expect(parseSetting("dark")).toBe("dark");
    expect(parseSetting(null)).toBe("system");
    expect(parseSetting("solarized")).toBe("system");
  });

  it("agrees with isThemeSetting", () => {
    expect(isThemeSetting("sepia")).toBe(true);
    expect(isThemeSetting("Sepia")).toBe(false);
  });
});

describe("parseAccent", () => {
  it("keeps known accents and falls back to cobalt", () => {
    expect(parseAccent("cobalt")).toBe("cobalt");
    expect(parseAccent("signal")).toBe("signal");
    expect(parseAccent("mono")).toBe("mono");
    expect(parseAccent(null)).toBe("cobalt");
    expect(parseAccent("cyan")).toBe("cobalt");
  });

  it("agrees with isAccentSetting", () => {
    expect(isAccentSetting("signal")).toBe(true);
    expect(isAccentSetting("orange")).toBe(false);
  });
});

describe("parseLayout", () => {
  it("keeps known layout modes and falls back to rail", () => {
    expect(parseLayout("rail")).toBe("rail");
    expect(parseLayout("classic")).toBe("classic");
    expect(parseLayout(null)).toBe("rail");
    expect(parseLayout("legacy")).toBe("rail");
  });

  it("agrees with isLayoutMode", () => {
    expect(isLayoutMode("classic")).toBe(true);
    expect(isLayoutMode("modern")).toBe(false);
  });
});

describe("parseTextSize", () => {
  it("keeps known sizes and falls back to medium", () => {
    expect(parseTextSize("small")).toBe("small");
    expect(parseTextSize("medium")).toBe("medium");
    expect(parseTextSize("large")).toBe("large");
    expect(parseTextSize(null)).toBe("medium");
    expect(parseTextSize("19px")).toBe("medium");
  });

  it("agrees with isTextSize", () => {
    expect(isTextSize("large")).toBe(true);
    expect(isTextSize("Large")).toBe(false);
  });
});
