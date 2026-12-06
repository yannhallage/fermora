import { describe, expect, it } from "vitest";
import { formatWhatsappNumber, whatsappNumberSchema } from "../src/modules/settings/settings.service.js";

describe("WhatsApp number setting", () => {
  it("normalises common Ivorian formats", () => {
    expect(whatsappNumberSchema.parse("+225 07 47 17 03 70")).toBe("2250747170370");
    expect(whatsappNumberSchema.parse("00225 0747170370")).toBe("2250747170370");
    expect(whatsappNumberSchema.parse("07 47 17 03 70")).toBe("2250747170370");
    expect(whatsappNumberSchema.safeParse("abc").success).toBe(false);
  });

  it("formats the number for display", () => {
    expect(formatWhatsappNumber("2250747170370")).toBe("+225 07 47 17 03 70");
  });
});
