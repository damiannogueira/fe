import { ArrowsButtonContainer } from "@/components/styled/container";
import { useTranslation } from "react-i18next";
import CircleArrow from "../../svg/CircleArrow";
import { colorMap } from "../../svg/utils";
import { ControlButton } from "./styles";

interface Props {
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
  lastIndex: number;
  color: keyof typeof colorMap;
}

export function ArrowButtons({ currentIndex, setCurrentIndex, lastIndex, color }: Props) {
  const { t } = useTranslation();
  const atStart = currentIndex <= 0;
  const atEnd = currentIndex >= lastIndex;

  return (
    <ArrowsButtonContainer id="arrows-button-container">
      <ControlButton
        type="button"
        aria-label={t("common.pagination.previousPage")}
        aria-disabled={atStart}
        onClick={() => {
          if (!atStart) setCurrentIndex(currentIndex - 1);
        }}
      >
        <CircleArrow direction="left" color={color} isFilled={!atStart} aria-hidden="true" focusable="false" />
      </ControlButton>
      <ControlButton
        type="button"
        aria-label={t("common.pagination.nextPage")}
        aria-disabled={atEnd}
        onClick={() => {
          if (!atEnd) setCurrentIndex(currentIndex + 1);
        }}
      >
        <CircleArrow direction="right" color={color} isFilled={!atEnd} aria-hidden="true" focusable="false" />
      </ControlButton>
    </ArrowsButtonContainer>
  );
}

export default ArrowButtons;
