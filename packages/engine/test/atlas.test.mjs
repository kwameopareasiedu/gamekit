import test from "ava";
import { packItems } from "../dist/utils/atlas.js";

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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 4, h: 3, l: 0 },
    B: { x: 4, y: 0, w: 5, h: 5, l: 0 },
    C: { x: 0, y: 5, w: 2, h: 4, l: 0 },
    D: { x: 0, y: 3, w: 3, h: 2, l: 0 },
  });
});

test("pack-items-exact-fit", (t) => {
  const placements = packItems([{ id: "A", w: 10, h: 10 }], { width: 10, height: 10 });

  t.deepEqual(placements, { A: { x: 0, y: 0, w: 10, h: 10, l: 0 } });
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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 3, h: 4, l: 0 },
    B: { x: 3, y: 0, w: 5, h: 4, l: 0 },
    C: { x: 8, y: 0, w: 4, h: 4, l: 0 },
  });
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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 4, h: 3, l: 0 },
    B: { x: 0, y: 3, w: 4, h: 5, l: 0 },
    C: { x: 0, y: 8, w: 4, h: 4, l: 0 },
  });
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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 7, h: 5, l: 0 },
    B: { x: 0, y: 5, w: 4, h: 8, l: 0 },
    C: { x: 0, y: 13, w: 6, h: 3, l: 0 },
    D: { x: 4, y: 5, w: 3, h: 6, l: 0 },
    E: { x: 6, y: 11, w: 5, h: 4, l: 0 },
    F: { x: 11, y: 0, w: 2, h: 7, l: 0 },
  });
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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 4, h: 4, l: 0 },
    B: { x: 0, y: 4, w: 4, h: 4, l: 0 },
    C: { x: 0, y: 8, w: 4, h: 4, l: 0 },
    D: { x: 4, y: 0, w: 4, h: 4, l: 0 },
    E: { x: 8, y: 0, w: 4, h: 4, l: 0 },
    F: { x: 4, y: 4, w: 4, h: 4, l: 0 },
    G: { x: 4, y: 8, w: 4, h: 4, l: 0 },
    H: { x: 8, y: 4, w: 4, h: 4, l: 0 },
    I: { x: 8, y: 8, w: 4, h: 4, l: 0 },
  });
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

  t.deepEqual(placements, {
    A: { x: 0, y: 0, w: 6, h: 6, l: 0 },
    B: { x: 6, y: 0, w: 4, h: 6, l: 0 },
    C: { x: 0, y: 6, w: 6, h: 4, l: 0 },
    D: { x: 6, y: 6, w: 4, h: 4, l: 0 },
  });
});

test("pack-items-basic-with-padding", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 4, h: 3 },
      { id: "B", w: 5, h: 5 },
      { id: "C", w: 2, h: 4 },
      { id: "D", w: 3, h: 2 },
    ],
    { width: 20, height: 20, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 4, h: 3, l: 0 },
    B: { x: 7, y: 1, w: 5, h: 5, l: 0 },
    C: { x: 1, y: 6, w: 2, h: 4, l: 0 },
    D: { x: 14, y: 1, w: 3, h: 2, l: 0 },
  });
});

test("pack-items-exact-fit-with-padding", (t) => {
  const placements = packItems([{ id: "A", w: 10, h: 10 }], { width: 20, height: 20, padding: 1 });

  t.deepEqual(placements, { A: { x: 1, y: 1, w: 10, h: 10, l: 0 } });
});

test("pack-items-horizontal-split-with-padding", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 3, h: 4 },
      { id: "B", w: 5, h: 4 },
      { id: "C", w: 4, h: 4 },
    ],
    { width: 18, height: 6, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 3, h: 4, l: 0 },
    B: { x: 6, y: 1, w: 5, h: 4, l: 0 },
    C: { x: 13, y: 1, w: 4, h: 4, l: 0 },
  });
});

test("pack-items-vertical-split-with-padding", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 4, h: 3 },
      { id: "B", w: 4, h: 5 },
      { id: "C", w: 4, h: 4 },
    ],
    { width: 6, height: 18, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 4, h: 3, l: 0 },
    B: { x: 1, y: 6, w: 4, h: 5, l: 0 },
    C: { x: 1, y: 13, w: 4, h: 4, l: 0 },
  });
});

test("pack-items-mixes-sizes-with-padding", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 7, h: 5 },
      { id: "B", w: 4, h: 8 },
      { id: "C", w: 6, h: 3 },
      { id: "D", w: 3, h: 6 },
      { id: "E", w: 5, h: 4 },
      { id: "F", w: 2, h: 7 },
    ],
    { width: 24, height: 24, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 7, h: 5, l: 0 },
    B: { x: 1, y: 8, w: 4, h: 8, l: 0 },
    C: { x: 1, y: 18, w: 6, h: 3, l: 0 },
    D: { x: 7, y: 8, w: 3, h: 6, l: 0 },
    E: { x: 10, y: 1, w: 5, h: 4, l: 0 },
    F: { x: 9, y: 16, w: 2, h: 7, l: 0 },
  });
});

test("pack-items-identical-items-with-padding", (t) => {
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
    { width: 18, height: 18, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 4, h: 4, l: 0 },
    B: { x: 1, y: 7, w: 4, h: 4, l: 0 },
    C: { x: 1, y: 13, w: 4, h: 4, l: 0 },
    D: { x: 7, y: 1, w: 4, h: 4, l: 0 },
    E: { x: 13, y: 1, w: 4, h: 4, l: 0 },
    F: { x: 7, y: 7, w: 4, h: 4, l: 0 },
    G: { x: 7, y: 13, w: 4, h: 4, l: 0 },
    H: { x: 13, y: 7, w: 4, h: 4, l: 0 },
    I: { x: 13, y: 13, w: 4, h: 4, l: 0 },
  });
});

test("pack-items-impossible-fit-with-padding", (t) => {
  t.throws(() => {
    try {
      packItems([{ id: "A", w: 11, h: 5 }], { width: 12, height: 12, padding: 1 });
    } catch (e) {
      // eslint-disable-next-line
      throw new Error(e);
    }
  });
});

test("pack-items-awkward fit-with-padding", (t) => {
  const placements = packItems(
    [
      { id: "A", w: 6, h: 6 },
      { id: "B", w: 4, h: 6 },
      { id: "C", w: 6, h: 4 },
      { id: "D", w: 4, h: 4 },
    ],
    { width: 16, height: 16, padding: 1 },
  );

  t.deepEqual(placements, {
    A: { x: 1, y: 1, w: 6, h: 6, l: 0 },
    B: { x: 1, y: 9, w: 4, h: 6, l: 0 },
    C: { x: 9, y: 1, w: 6, h: 4, l: 0 },
    D: { x: 7, y: 9, w: 4, h: 4, l: 0 },
  });
});
