import {
  boundsIntersection,
  boundsArea,
  boundsIntersect,
  boundsContains,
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
