import { IndicatorsContainer } from "@/components/styled/container";
import styled from "styled-components";

export const ControlButton = styled.button`
  display: inline-grid;
  place-items: center;
  border: 0;
  padding: 0;
  background: transparent;
  border-radius: 50%;
  cursor: pointer;

  &[aria-disabled="true"] {
    cursor: default;
  }

  &:focus-visible {
    outline: 2px solid var(--color-midnight);
    outline-offset: -2px;
  }
`;

export const IndicatorButton = styled(ControlButton)`
  width: 24px;
  height: 24px;
  flex: none;
`;

export const IndicatorRow = styled(IndicatorsContainer)`
  gap: 0;
`;
