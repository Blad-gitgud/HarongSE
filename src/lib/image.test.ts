import { describe, expect, it } from "vitest";
import { photosFitStorageBudget, photoDataUrlBytes, scaleImageDimensions } from "@/lib/image";

describe("image processing helpers", () => {
  it("keeps small images unchanged and scales the longest side to 1280", () => {
    expect(scaleImageDimensions(640, 480)).toEqual({ width: 640, height: 480 });
    expect(scaleImageDimensions(4000, 2000)).toEqual({ width: 1280, height: 640 });
    expect(scaleImageDimensions(1000, 3000)).toEqual({ width: 427, height: 1280 });
  });

  it("checks total data URL bytes against the storage budget", () => {
    const photo = "data:image/jpeg;base64,AAAA";
    expect(photoDataUrlBytes(photo)).toBe(3);
    expect(photosFitStorageBudget([[photo]], 3)).toBe(true);
    expect(photosFitStorageBudget([[photo], [photo]], 5)).toBe(false);
  });
});
