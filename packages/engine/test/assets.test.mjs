import { packItems } from "../dist/core/assets.js";
import test from "ava";

test("pack-items-basic", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 4, h: 3 },
      { id: "B", w: 5, h: 5 },
      { id: "C", w: 2, h: 4 },
      { id: "D", w: 3, h: 2 },
    ],
    { width: 10, height: 10 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 4, h: 3, layer: 0, id: "A" },
    { x: 4, y: 0, w: 5, h: 5, layer: 0, id: "B" },
    { x: 0, y: 5, w: 2, h: 4, layer: 0, id: "C" },
    { x: 0, y: 3, w: 3, h: 2, layer: 0, id: "D" },
  ]);
});

test("pack-items-exact-fit", (t) => {
  const placements = packItems([{ id: "A", w: 10, h: 10 }], { width: 10, height: 10 });

  t.deepEqual(placements, [{ x: 0, y: 0, w: 10, h: 10, layer: 0, id: "A" }]);
});

test("pack-items-horizontal-split", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 3, h: 4 },
      { id: "B", w: 5, h: 4 },
      { id: "C", w: 4, h: 4 },
    ],
    { width: 12, height: 4 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 3, h: 4, layer: 0, id: "A" },
    { x: 3, y: 0, w: 5, h: 4, layer: 0, id: "B" },
    { x: 8, y: 0, w: 4, h: 4, layer: 0, id: "C" },
  ]);
});

test("pack-items-vertical-split", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 4, h: 3 },
      { id: "B", w: 4, h: 5 },
      { id: "C", w: 4, h: 4 },
    ],
    { width: 4, height: 12 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 4, h: 3, layer: 0, id: "A" },
    { x: 0, y: 3, w: 4, h: 5, layer: 0, id: "B" },
    { x: 0, y: 8, w: 4, h: 4, layer: 0, id: "C" },
  ]);
});

test("pack-items-mixes-sizes", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 7, h: 5 },
      { id: "B", w: 4, h: 8 },
      { id: "C", w: 6, h: 3 },
      { id: "D", w: 3, h: 6 },
      { id: "E", w: 5, h: 4 },
      { id: "F", w: 2, h: 7 },
    ],
    { width: 16, height: 16 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 7, h: 5, layer: 0, id: "A" },
    { x: 0, y: 5, w: 4, h: 8, layer: 0, id: "B" },
    { x: 0, y: 0, w: 6, h: 3, layer: 1, id: "C" },
    { x: 6, y: 0, w: 3, h: 6, layer: 1, id: "D" },
    { x: 0, y: 3, w: 5, h: 4, layer: 1, id: "E" },
    { x: 0, y: 0, w: 2, h: 7, layer: 2, id: "F" },
  ]);
});

test("pack-items-identical-items", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 4, h: 4 },
      { id: "B", w: 4, h: 4 },
      { id: "C", w: 4, h: 4 },
      { id: "D", w: 4, h: 4 },
      { id: "E", w: 4, h: 4 },
      { id: "F", w: 4, h: 4 },
      { id: "G", w: 4, h: 4 },
      { id: "H", w: 4, h: 4 },
      { id: "I", w: 4, h: 4 },
    ],
    { width: 12, height: 12 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 4, h: 4, layer: 0, id: "A" },
    { x: 0, y: 4, w: 4, h: 4, layer: 0, id: "B" },
    { x: 0, y: 8, w: 4, h: 4, layer: 0, id: "C" },
    { x: 4, y: 0, w: 4, h: 4, layer: 0, id: "D" },
    { x: 8, y: 0, w: 4, h: 4, layer: 0, id: "E" },
    { x: 4, y: 4, w: 4, h: 4, layer: 0, id: "F" },
    { x: 4, y: 8, w: 4, h: 4, layer: 0, id: "G" },
    { x: 8, y: 4, w: 4, h: 4, layer: 0, id: "H" },
    { x: 8, y: 8, w: 4, h: 4, layer: 0, id: "I" },
  ]);
});

test("pack-items-impossible-fit", (t) => {
  t.throws(() => {
    try {
      packItems([{ id: "A", w: 11, h: 5 }], { width: 10, height: 10 });
    } catch (e) {
      // eslint-disable-next-line
      throw new Error(e);
    }
  });
});

test("pack-items-awkward fit", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 6, h: 6 },
      { id: "B", w: 4, h: 6 },
      { id: "C", w: 6, h: 4 },
      { id: "D", w: 4, h: 4 },
    ],
    { width: 10, height: 10 },
  );

  t.deepEqual(placements, [
    { x: 0, y: 0, w: 6, h: 6, layer: 0, id: "A" },
    { x: 6, y: 0, w: 4, h: 6, layer: 0, id: "B" },
    { x: 0, y: 6, w: 6, h: 4, layer: 0, id: "C" },
    { x: 6, y: 6, w: 4, h: 4, layer: 0, id: "D" },
  ]);
});
