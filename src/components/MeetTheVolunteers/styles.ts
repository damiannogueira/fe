import { BaseCard } from "@/components/styled/container";
import Image from "next/image";
import styled from "styled-components";

export const ReelViewport = styled(BaseCard)`
  width: min(100%, 320px);
  min-width: 0;
  aspect-ratio: 9 / 16;
  align-self: flex-start;
  position: relative;
  background: var(--color-orchid-dark);
  border-radius: var(--border-radius-large);
`;

export const ReelPlaceholder = styled.button`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-16);
  padding: var(--spacing-16);
  background: transparent;
  border: 0;
  border-radius: inherit;
  color: var(--color-midnight);
  font: inherit;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--color-midnight);
    outline-offset: 2px;
  }
`;

export const ReelCover = styled(Image)`
  object-fit: cover;
  border-radius: inherit;
`;

export const ReelCoverPlayIcon = styled.span`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  padding: var(--spacing-8);
  border-radius: 50%;
  color: var(--color-white);
  background: color-mix(in srgb, var(--color-midnight) 80%, transparent);
`;

export const ReelCoverCaption = styled.span`
  position: absolute;
  inset: auto 0 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-8);
  padding: var(--spacing-16) var(--spacing-8) var(--spacing-8);
  border-radius: 0 0 var(--border-radius-large) var(--border-radius-large);
  color: var(--color-white);
  background: linear-gradient(transparent, var(--color-midnight) var(--spacing-16));
`;

export const ReelFrame = styled.iframe`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: inherit;
`;

export const InstagramLink = styled.a`
  align-self: flex-start;
  color: var(--color-aubergine);
`;
