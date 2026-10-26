import styled, { css, keyframes } from "styled-components";

import { PARALLAX, SCENE } from "../constants";

const bob = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
`;

const blink = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

export const Card = styled.section`
  display: grid;
  gap: 20px;
  padding: 15px 22px 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-ink);
  color: #fff;

  @media (width <= 767px) {
    padding: 16px 12px 20px;
  }
`;

export const Header = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  min-height: 34px;
`;

export const Title = styled.h2`
  color: #fff;
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  width: 228px;
  max-width: 50%;
  height: 28px;
  padding-inline: 12px;
  border-radius: var(--cabinet-radius-chip);
  background: #fff;
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
  font-variant-numeric: tabular-nums;

  @media (width <= 767px) {
    width: auto;
  }
`;

export const Viewport = styled.div<{ $scale: number }>`
  position: relative;
  width: 100%;
  height: ${({ $scale }) => SCENE.height * $scale}px;
  overflow: hidden;
  border-radius: 20px;
  margin-inline: 0;
`;

export const Stage = styled.div<{ $scale: number }>`
  position: absolute;
  top: 0;
  left: 0;
  width: ${SCENE.width}px;
  height: ${SCENE.height}px;
  transform: scale(${({ $scale }) => $scale});
  transform-origin: top left;
`;

export const Layer = styled.img`
  position: absolute;
  max-width: none;
  user-select: none;
  pointer-events: none;
`;

export const Sprite = styled.img`
  display: block;
  max-width: none;
  user-select: none;
  pointer-events: none;
`;

export const Sky = styled(Layer)`
  top: 0;
  left: 0;
  width: ${SCENE.width}px;
  height: ${SCENE.height}px;
`;

export const Skyline = styled(Layer)`
  top: ${PARALLAX.skylineTop}px;
  left: 0;
  width: ${PARALLAX.skylineWidth}px;
  will-change: transform;
`;

export const Ground = styled(Layer)`
  top: ${PARALLAX.groundTop}px;
  left: 0;
  width: ${PARALLAX.groundWidth}px;
  will-change: transform;
`;

export const EntityBox = styled.div<{ $top: number; $consumed: boolean }>`
  position: absolute;
  top: ${({ $top }) => $top}px;
  left: 0;
  opacity: ${({ $consumed }) => ($consumed ? 0 : 1)};
  transition: opacity 0.2s ease;
  will-change: transform;
`;

export const HeroBox = styled.div<{ $left: number; $top: number }>`
  position: absolute;
  top: ${({ $top }) => $top}px;
  left: ${({ $left }) => $left}px;
  will-change: transform;
`;

export const HeroSprite = styled.div<{ $running: boolean; $stumbling: boolean }>`
  ${({ $running }) =>
    $running &&
    css`
      animation: ${bob} 0.36s ease-in-out infinite;
    `}
  ${({ $stumbling }) =>
    $stumbling &&
    css`
      animation: ${blink} 0.24s linear infinite;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const MilestoneCard = styled.div`
  position: absolute;
  top: 18px;
  left: 20px;
  display: flex;
  gap: 20px;
  align-items: center;
  min-width: 280px;
  height: 78px;
  padding-inline: 16px 20px;
  border-radius: 14px;
  background: #fff;
`;

export const Year = styled.span`
  color: var(--cabinet-accent);
  white-space: nowrap;
  font-size: 27px;
  font-weight: 700;
  line-height: 33px;
`;

export const MilestoneText = styled.span`
  display: grid;
  color: var(--cabinet-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 22px;
`;

export const Teaser = styled.span`
  position: absolute;
  top: 82px;
  left: 760px;
  color: var(--cabinet-ink);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  white-space: nowrap;
`;

export const Overlay = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  gap: 14px;
  justify-items: start;
  min-width: 300px;
  padding: 22px 28px;
  border-radius: 14px;
  background: #fff;
  color: var(--cabinet-ink);
  font-size: 25px;
  font-weight: 700;
  line-height: 30px;
  transform: translate(-50%, -50%);
`;

export const OverlayHint = styled.p`
  max-width: 340px;
  color: var(--cabinet-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 18px;
`;

export const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: center;

  @media (width > 1100px) {
    flex-wrap: nowrap;
  }
`;

export const ControlButton = styled.div<{ $width: number }>`
  width: ${({ $width }) => $width}px;
  max-width: 100%;
`;

export const Hint = styled.span<{ $offset: number }>`
  margin-left: ${({ $offset }) => $offset}px;
  color: #fff;
  font-size: 13px;
  line-height: 16px;
  white-space: nowrap;

  @media (width <= 1100px) {
    margin-left: 0;
  }
`;

export const Sound = styled.span<{ $offset: number }>`
  margin-left: ${({ $offset }) => $offset}px;
  color: #fff;
  font-size: 12px;
  line-height: 15px;
  white-space: nowrap;

  @media (width <= 1100px) {
    margin-left: 0;
  }
`;

export const JumpSlot = styled.div`
  margin-left: auto;

  @media (width <= 767px) {
    width: 100%;
    margin-left: 0;
  }
`;
