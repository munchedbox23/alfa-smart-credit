import { MILESTONES, PHYSICS, SCENE, SPAWN, SPRITES } from "../constants";
import { RunnerWorld } from "./runner-world";

const FRAME_MS = 16;
const HERO_OVERLAP_X = 190;
const APPROACHING_X = 300;

function run(world: RunnerWorld, milliseconds: number) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += FRAME_MS) {
    world.update(FRAME_MS);
  }
}

function placeCrate(world: RunnerWorld, x: number) {
  world.entities.push({
    id: 999,
    kind: "crate",
    x,
    lift: 0,
    consumed: false,
    passed: false,
  });
}

describe("RunnerWorld", () => {
  test("hero jumps only from the ground and lands back", () => {
    const world = new RunnerWorld(() => 0.5);

    expect(world.jump()).toBe(true);
    world.update(FRAME_MS);
    expect(world.heroLift).toBeGreaterThan(0);
    expect(world.jump()).toBe(false);

    run(world, 1000);
    expect(world.heroLift).toBe(0);
    expect(world.isGrounded).toBe(true);
  });

  test("a jump is high enough to clear a crate", () => {
    const world = new RunnerWorld(() => 0.5);
    let peak = 0;

    world.jump();
    for (let elapsed = 0; elapsed < 900; elapsed += FRAME_MS) {
      world.update(FRAME_MS);
      peak = Math.max(peak, world.heroLift);
    }

    expect(peak).toBeGreaterThan(SPRITES.crate.height);
  });

  test("a crate slows the hero down once", () => {
    const world = new RunnerWorld(() => 0.5);
    placeCrate(world, HERO_OVERLAP_X);

    const events = world.update(FRAME_MS);

    expect(events.stumbled).toBe(true);
    expect(world.stumbleMs).toBeGreaterThan(0);
    expect(world.update(FRAME_MS).stumbled).toBe(false);
  });

  test("jumping over the crate avoids the contact", () => {
    const world = new RunnerWorld(() => 0.5);
    placeCrate(world, APPROACHING_X);
    world.jump();

    let stumbled = false;
    for (let elapsed = 0; elapsed < 700; elapsed += FRAME_MS) {
      stumbled ||= world.update(FRAME_MS).stumbled;
    }

    expect(stumbled).toBe(false);
  });

  test("spawns obstacles ahead and removes the ones left behind", () => {
    const world = new RunnerWorld(() => 0.5);

    run(world, (SPAWN.startOffset / PHYSICS.speed) * 1000 + 200);
    expect(world.entities.length).toBeGreaterThan(0);
    expect(world.entities.every((entity) => entity.x <= SCENE.width + 100)).toBe(true);

    run(world, 60_000);
    expect(world.entities.every((entity) => entity.x > -200)).toBe(true);
  });

  test("passing a flag moves to the next milestone and wraps around", () => {
    const world = new RunnerWorld(() => 0.5);

    for (let index = 0; index < MILESTONES.length; index += 1) {
      world.entities.push({
        id: 100 + index,
        kind: "flag",
        x: 40,
        lift: 0,
        consumed: false,
        passed: false,
      });
      run(world, 1000);
    }

    expect(world.milestoneIndex).toBe(0);
  });
});
