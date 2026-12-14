import {
  boundsArea,
  boundsContains,
  boundsIntersect,
  boundsIntersection,
  cycle,
  randFloat,
  randInt,
  vectorAngle,
  vectorDistance,
  vectorDot,
  vectorFromRotation,
  vectorMag,
  vectorNorm,
  vectorSqrDistance,
  vectorSqrMag,
  worldPointToLocal,
} from "../lib/utils/math.js";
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
  t.is(boundsArea(boundsIntersection(b1, b2)), 8100);
  t.false(boundsIntersect(b1, b2));
  t.false(boundsContains(b2, b1));
  t.true(boundsContains(b1, [0, 0]));
  t.true(boundsContains(b1, [0, 5]));
  t.true(boundsContains(b1, [0, 10]));
  t.true(boundsContains(b1, [5, 0]));
  t.true(boundsContains(b1, [5, 5]));
  t.true(boundsContains(b1, [5, 10]));
  t.true(boundsContains(b1, [10, 0]));
  t.true(boundsContains(b1, [10, 5]));
  t.true(boundsContains(b1, [10, 10]));
  t.false(boundsContains(b1, [-1, -1]));
  t.false(boundsContains(b1, [5, -1]));
  t.false(boundsContains(b1, [11, -1]));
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

  t.throws(() => randFloat(0.6, 0.4));
  t.throws(() => randInt(50, 35));
});

test("vector-utils", (t) => {
  t.is(vectorMag([3, 4]), 5);
  t.is(vectorSqrMag([3, 4]), 25);
  t.is(vectorDistance([0, 0], [3, 4]), 5);
  t.is(vectorSqrDistance([0, 0], [3, 4]), 25);
  t.deepEqual(vectorNorm([0, 10]), [0, 1]);
  t.is(vectorDot([0, 1], [0, 1]), 1);
  t.is(vectorDot([0, 1], [1, 0]), 0);
  t.is(vectorDot([0, 1], [0, -1]), -1);
  t.is(vectorDot([0, 1], [-1, 0]), 0);
  t.deepEqual(vectorFromRotation(0), [0, 1]);
  t.deepEqual(vectorFromRotation(Math.PI / 2), [1, 0]);
  t.deepEqual(vectorFromRotation(Math.PI), [0, -1]);
  t.deepEqual(vectorFromRotation((3 * Math.PI) / 2), [-1, 0]);

  t.deepEqual(worldPointToLocal([0, 0], [0, 1], [0, 10]), [0, 10]);
  t.deepEqual(worldPointToLocal([0, 0], [1, 0], [0, 10]), [-10, 0]);
  t.deepEqual(worldPointToLocal([0, 0], [0, -1], [0, 10]), [0, -10]);
  t.deepEqual(worldPointToLocal([0, 0], [-1, 0], [0, 10]), [10, 0]);

  t.deepEqual(worldPointToLocal([0, 0], [0, 1], [5, 5]), [5, 5]);
  t.deepEqual(worldPointToLocal([0, 0], [1, 0], [5, 5]), [-5, 5]);
  t.deepEqual(worldPointToLocal([0, 0], [0, -1], [5, 5]), [-5, -5]);
  t.deepEqual(worldPointToLocal([0, 0], [-1, 0], [5, 5]), [5, -5]);

  t.is(vectorAngle([0, 1], [0, 1]), 0);
  t.is(vectorAngle([0, 1], [1, 0]), 0.5 * Math.PI);
  t.is(vectorAngle([0, 1], [0, -1]), Math.PI);
  t.is(vectorAngle([0, 1], [-1, 0]), 1.5 * Math.PI);
  t.is(vectorAngle([1, 0], [0, 1]), 1.5 * Math.PI);
  t.is(vectorAngle([1, 0], [1, 0]), 0);
  t.is(vectorAngle([1, 0], [0, -1]), 0.5 * Math.PI);
  t.is(vectorAngle([1, 0], [-1, 0]), Math.PI);
});

test("math-utils", (t) => {
  t.is(cycle(-1, 7, 10), 7);
  t.is(cycle(0, 7, 10), 8);
  t.is(cycle(1, 7, 10), 9);
  t.is(cycle(2, 7, 10), 10);
  t.is(cycle(3, 7, 10), 7);
  t.is(cycle(4, 7, 10), 8);
  t.is(cycle(5, 7, 10), 9);
  t.is(cycle(6, 7, 10), 10);
  t.is(cycle(7, 7, 10), 7);
  t.is(cycle(8, 7, 10), 8);
  t.is(cycle(9, 7, 10), 9);
  t.is(cycle(10, 7, 10), 10);
  t.is(cycle(11, 7, 10), 7);
  t.is(cycle(12, 7, 10), 8);
  t.is(cycle(13, 7, 10), 9);
  t.is(cycle(14, 7, 10), 10);
  t.is(cycle(15, 7, 10), 7);
  t.is(cycle(16, 7, 10), 8);
  t.is(cycle(17, 7, 10), 9);
  t.is(cycle(18, 7, 10), 10);
});
