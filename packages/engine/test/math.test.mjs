import {
  boundsArea,
  boundsContains,
  boundsIntersect,
  boundsIntersection,
  randFloat,
  randInt,
} from "../dist/utils/math.js";
import test from "ava";

test("bounds-utils", (t) => {
  let b1 = [0, 0, 1920, 1080];
  let b2 = [50, 50, 100, 100];

  t.deepEqual(boundsIntersection(b1, b2), [50, 50, 100, 100]);
  t.assert(boundsArea(boundsIntersection(b1, b2)) > 0);
  t.true(boundsIntersect(b1, b2));
  t.true(boundsContains(b1, b2));

  b1 = [0, 0, 10, 10];
  b2 = [100, 100, 20, 30];

  t.deepEqual(boundsIntersection(b1, b2), [100, 100, -90, -90]);
  t.assert(boundsArea(boundsIntersection(b1, b2)) <= 0);
  t.false(boundsIntersect(b1, b2));
  t.false(boundsContains(b2, b1));
});

test("randomization", (t) => {
  for (let i = 0; i < 10; i++) {
    const float = randFloat(0.2, 0.5);
    const int = randInt(2, 10);

    t.assert(float >= 0.2);
    t.assert(float < 0.5);
    t.assert(int >= 2);
    t.assert(int < 10);
  }

  t.throws(() => {
    try {
      randFloat(0.6, 0.4);
    } catch (e) {
      // eslint-disable-next-line
      throw new Error(e);
    }
  });

  t.throws(() => {
    try {
      randInt(50, 35);
    } catch (e) {
      // eslint-disable-next-line
      throw new Error(e);
    }
  });
});
