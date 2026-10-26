import { HERO, MILESTONES, PHYSICS, SCENE, SPAWN, SPRITES } from "../constants";

export type ObstacleKind = (typeof SPAWN.obstacles)[number];
export type EntityKind = ObstacleKind | "gem" | "flag";

export interface IEntity {
  id: number;
  kind: EntityKind;
  x: number;
  lift: number;
  consumed: boolean;
  passed: boolean;
}

export interface IWorldEvents {
  structureChanged: boolean;
  stumbled: boolean;
  gemCollected: boolean;
  milestoneChanged: boolean;
}

interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const MS_IN_SECOND = 1000;
const OFFSCREEN_MARGIN = 120;
const SPAWN_MARGIN = 40;
const GEM_CHANCE = 0.7;

function intersects(a: IBox, b: IBox) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export class RunnerWorld {
  entities: IEntity[] = [];
  heroLift = 0;
  milestoneIndex = 0;
  gems = 0;
  stumbleMs = 0;
  distance = 0;

  private velocity = 0;
  private nextId = 1;
  private spawnedItems = 0;
  private sinceSpawn = 0;
  private nextGap: number = SPAWN.startOffset;

  constructor(private readonly random: () => number = Math.random) {}

  get isGrounded() {
    return this.heroLift === 0 && this.velocity === 0;
  }

  get nextMilestone() {
    return MILESTONES[(this.milestoneIndex + 1) % MILESTONES.length];
  }

  jump() {
    if (!this.isGrounded) {
      return false;
    }
    this.velocity = PHYSICS.jumpVelocity;

    return true;
  }

  update(deltaMs: number): IWorldEvents {
    const events: IWorldEvents = {
      structureChanged: false,
      stumbled: false,
      gemCollected: false,
      milestoneChanged: false,
    };
    const seconds = Math.min(deltaMs, PHYSICS.maxFrameMs) / MS_IN_SECOND;
    const speed = PHYSICS.speed * (this.stumbleMs > 0 ? PHYSICS.stumbleSpeedFactor : 1);
    const shift = speed * seconds;

    this.stumbleMs = Math.max(0, this.stumbleMs - seconds * MS_IN_SECOND);
    this.distance += shift;
    this.moveHero(seconds);

    for (const entity of this.entities) {
      entity.x -= shift;
    }

    this.sinceSpawn += shift;
    if (this.sinceSpawn >= this.nextGap) {
      this.spawn();
      events.structureChanged = true;
    }

    this.checkContacts(events);

    const before = this.entities.length;
    this.entities = this.entities.filter((entity) => entity.x > -OFFSCREEN_MARGIN);
    if (this.entities.length !== before) {
      events.structureChanged = true;
    }

    return events;
  }

  private moveHero(seconds: number) {
    if (this.isGrounded) {
      return;
    }
    this.velocity -= PHYSICS.gravity * seconds;
    this.heroLift += this.velocity * seconds;

    if (this.heroLift <= 0) {
      this.heroLift = 0;
      this.velocity = 0;
    }
  }

  private spawn() {
    this.sinceSpawn = 0;
    this.nextGap = SPAWN.minGap + this.random() * (SPAWN.maxGap - SPAWN.minGap);
    this.spawnedItems += 1;
    const x = SCENE.width + SPAWN_MARGIN;

    if (this.spawnedItems % SPAWN.flagEvery === 0) {
      this.add("flag", x, 0);

      return;
    }

    const kind = SPAWN.obstacles[Math.floor(this.random() * SPAWN.obstacles.length)];

    this.add(kind, x, 0);
    if (this.random() < GEM_CHANCE) {
      const lift = SPAWN.gemLift[Math.floor(this.random() * SPAWN.gemLift.length)];

      this.add("gem", x + (SPRITES[kind].width - SPRITES.gem.width) / 2, lift);
    }
  }

  private add(kind: EntityKind, x: number, lift: number) {
    this.entities.push({ id: this.nextId++, kind, x, lift, consumed: false, passed: false });
  }

  private checkContacts(events: IWorldEvents) {
    const hero = this.heroBox();

    for (const entity of this.entities) {
      if (entity.kind === "flag") {
        if (!entity.passed && entity.x + SPRITES.flag.width < HERO.x) {
          entity.passed = true;
          this.milestoneIndex = (this.milestoneIndex + 1) % MILESTONES.length;
          events.milestoneChanged = true;
        }
        continue;
      }
      if (entity.consumed || !intersects(hero, this.boxOf(entity))) {
        continue;
      }

      entity.consumed = true;
      events.structureChanged = true;

      if (entity.kind === "gem") {
        this.gems += 1;
        events.gemCollected = true;
      } else if (this.stumbleMs === 0) {
        this.stumbleMs = PHYSICS.stumbleMs;
        events.stumbled = true;
      }
    }
  }

  private heroBox(): IBox {
    const width = HERO.width - HERO.hitboxInsetX * 2;
    const height = HERO.height - HERO.hitboxInsetTop;

    return {
      x: HERO.x + HERO.hitboxInsetX,
      y: SCENE.groundY - this.heroLift - height,
      width,
      height,
    };
  }

  private boxOf(entity: IEntity): IBox {
    const { width, height } = SPRITES[entity.kind];

    return { x: entity.x, y: SCENE.groundY - entity.lift - height, width, height };
  }
}
