import { expect, test } from "bun:test";
import { AUTO_PAN_ROUTES, getAutoPanRouteOrder } from "./pan-providers.server";

test("Auto Route uses only C and D", () => {
  expect(AUTO_PAN_ROUTES).toEqual(["C", "D"]);
});

test("Auto Route randomizes C and D and can retry the other route", () => {
  expect(getAutoPanRouteOrder(0.25)).toEqual(["C", "D"]);
  expect(getAutoPanRouteOrder(0.75)).toEqual(["D", "C"]);
});