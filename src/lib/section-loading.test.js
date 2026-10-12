import { describe, expect, test } from "bun:test";
import { SectionLoadingProgress } from "./section-loading";

describe("section loading completion", () => {
  test("starts at 1 and reaches 100 only after every request settles", () => {
    const progress = new SectionLoadingProgress();
    expect(progress.percent).toBe(1);
    progress.begin();
    progress.begin();
    progress.settle(true);
    expect(progress.percent).toBe(50);
    expect(progress.complete()).toBe(false);
    progress.settle(true);
    expect(progress.percent).toBe(99);
    expect(progress.complete()).toBe(true);
    expect(progress.percent).toBe(100);
  });

  test("failed data requests cannot report successful completion", () => {
    const progress = new SectionLoadingProgress();
    progress.begin();
    progress.settle(false);
    expect(progress.pending).toBe(0);
    expect(progress.complete()).toBe(false);
    expect(progress.percent).toBeLessThan(100);
  });

  test("follow-up requests keep completion pending without decreasing progress", () => {
    const progress = new SectionLoadingProgress();
    progress.begin();
    progress.settle(true);
    progress.begin();
    expect(progress.percent).toBe(99);
    expect(progress.complete()).toBe(false);
    progress.settle(true);
    expect(progress.complete()).toBe(true);
  });
});