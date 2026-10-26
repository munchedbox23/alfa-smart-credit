import { useRef } from "react";

import { formatClock } from "@shared/lib";
import { ActionButton } from "@shared/ui";

import barrierUrl from "../assets/scene-barrier.svg?url";
import coneUrl from "../assets/scene-cone.svg?url";
import crateUrl from "../assets/scene-crate.svg?url";
import flagUrl from "../assets/scene-flag.svg?url";
import gemUrl from "../assets/scene-gem.svg?url";
import groundUrl from "../assets/scene-ground.svg?url";
import mascotUrl from "../assets/scene-mascot.svg?url";
import skyUrl from "../assets/scene-sky.svg?url";
import skylineUrl from "../assets/scene-skyline.svg?url";
import stackUrl from "../assets/scene-stack.svg?url";
import { GAME_COPY, HERO, MILESTONES, PARALLAX, SCENE, SPRITES } from "../constants";
import { type RunnerWorld, useRunnerGame, useSceneScale } from "../model";
import {
  Card,
  ControlButton,
  Controls,
  EntityBox,
  Ground,
  Header,
  HeroBox,
  HeroSprite,
  Hint,
  JumpSlot,
  MilestoneCard,
  MilestoneText,
  Overlay,
  OverlayHint,
  Pill,
  Sky,
  Skyline,
  Sound,
  Sprite,
  Stage,
  Teaser,
  Title,
  Viewport,
  Year,
} from "./styles";

const ENTITY_SPRITES = {
  crate: crateUrl,
  cone: coneUrl,
  barrier: barrierUrl,
  stack: stackUrl,
  gem: gemUrl,
  flag: flagUrl,
} as const;
const PAUSE_WIDTH = 178;
const JUMP_WIDTH = 160;
const HINT_OFFSET = 93;
const SOUND_OFFSET = 208;

interface IProps {
  applicationId: string;
  onHide: () => void;
}

function translate(x: number, y = 0) {
  return `translate3d(${x}px, ${y}px, 0)`;
}

export function AlfaJourneyGame(props: IProps) {
  const { applicationId, onHide } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const skylineRefs = useRef<(HTMLImageElement | null)[]>([]);
  const groundRefs = useRef<(HTMLImageElement | null)[]>([]);
  const entityRefs = useRef(new Map<number, HTMLDivElement>());
  const scale = useSceneScale(containerRef);

  const game = useRunnerGame({
    applicationId,
    onFrame: (world: RunnerWorld) => {
      const skylineOffset = (world.distance * PARALLAX.skyline) % PARALLAX.skylineWidth;
      const groundOffset = world.distance % PARALLAX.groundWidth;

      if (heroRef.current) {
        heroRef.current.style.transform = translate(0, -world.heroLift);
      }
      skylineRefs.current.forEach((node, index) => {
        if (node) {
          node.style.transform = translate(
            PARALLAX.skylineLeft + index * PARALLAX.skylineWidth - skylineOffset,
          );
        }
      });
      groundRefs.current.forEach((node, index) => {
        if (node) {
          node.style.transform = translate(index * PARALLAX.groundWidth - groundOffset);
        }
      });
      for (const entity of world.entities) {
        const node = entityRefs.current.get(entity.id);

        if (node) {
          node.style.transform = translate(entity.x);
        }
      }
    },
  });

  const milestone = MILESTONES[game.milestoneIndex];
  const next = MILESTONES[(game.milestoneIndex + 1) % MILESTONES.length];
  const isRunning = game.status === "running";
  const isFinished = game.status === "finished";

  const pauseLabel = isRunning ? GAME_COPY.pause : isFinished ? GAME_COPY.again : GAME_COPY.resume;

  const handlePause = () => {
    if (isRunning) {
      game.pause();
    } else if (isFinished) {
      game.restart();
    } else {
      game.resume();
    }
  };

  return (
    <Card aria-label={GAME_COPY.title}>
      <Header>
        <Title>{GAME_COPY.title}</Title>
        <Pill role="timer" aria-live="off">
          {GAME_COPY.pill} · {formatClock(game.secondsLeft)}
        </Pill>
      </Header>
      <div ref={containerRef}>
        <Viewport $scale={scale}>
          <Stage $scale={scale}>
            <Sky src={skyUrl} alt="" />
            {[0, 1].map((index) => (
              <Skyline
                key={index}
                ref={(node) => {
                  skylineRefs.current[index] = node;
                }}
                src={skylineUrl}
                alt=""
                style={{
                  transform: translate(PARALLAX.skylineLeft + index * PARALLAX.skylineWidth),
                }}
              />
            ))}
            {[0, 1].map((index) => (
              <Ground
                key={index}
                ref={(node) => {
                  groundRefs.current[index] = node;
                }}
                src={groundUrl}
                alt=""
                style={{ transform: translate(index * PARALLAX.groundWidth) }}
              />
            ))}
            <MilestoneCard>
              <Year>{milestone.year}</Year>
              <MilestoneText>
                <span>{milestone.lines[0]}</span>
                <span>{milestone.lines[1]}</span>
              </MilestoneText>
            </MilestoneCard>
            <Teaser>
              {next.year} · {next.label}
            </Teaser>
            {game.entities.map((entity) => (
              <EntityBox
                key={entity.id}
                ref={(node) => {
                  if (node) {
                    entityRefs.current.set(entity.id, node);
                  } else {
                    entityRefs.current.delete(entity.id);
                  }
                }}
                $top={SCENE.groundY - entity.lift - SPRITES[entity.kind].height}
                $consumed={entity.consumed && entity.kind === "gem"}
                style={{ transform: translate(entity.x) }}
              >
                <Sprite src={ENTITY_SPRITES[entity.kind]} alt="" />
              </EntityBox>
            ))}
            <HeroBox ref={heroRef} $left={HERO.x} $top={HERO.top}>
              <HeroSprite $running={isRunning && !game.isStumbling} $stumbling={game.isStumbling}>
                <Sprite src={mascotUrl} alt="" />
              </HeroSprite>
            </HeroBox>
            {!isRunning && (
              <Overlay role="status">
                {isFinished ? GAME_COPY.overlayFinished : GAME_COPY.overlayPaused}
                {game.isReducedMotion && !isFinished && (
                  <OverlayHint>{GAME_COPY.reducedMotion}</OverlayHint>
                )}
              </Overlay>
            )}
          </Stage>
        </Viewport>
      </div>
      <Controls>
        <ControlButton $width={PAUSE_WIDTH}>
          <ActionButton variant="secondary" block onClick={handlePause}>
            {pauseLabel}
          </ActionButton>
        </ControlButton>
        <ActionButton variant="inverse-link" onClick={onHide}>
          {GAME_COPY.hide}
        </ActionButton>
        <Hint $offset={HINT_OFFSET}>{GAME_COPY.hint}</Hint>
        <Sound $offset={SOUND_OFFSET}>{GAME_COPY.sound}</Sound>
        <JumpSlot>
          <ControlButton $width={JUMP_WIDTH}>
            <ActionButton variant="secondary" block disabled={!isRunning} onClick={game.jump}>
              {GAME_COPY.jump}
            </ActionButton>
          </ControlButton>
        </JumpSlot>
      </Controls>
    </Card>
  );
}
