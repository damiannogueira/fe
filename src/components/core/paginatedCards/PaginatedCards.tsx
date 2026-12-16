"use client";

import { ReactNode, useState } from "react";
import { ArrowButtons } from "./ArrowButtons";
import { colorMap } from "../../svg/utils";
import { PaginationIndicators } from "./PaginationIndicators";
import {
  NextVisibleCardContainer,
  OverlayingVisibleCardsContainer,
  PaginatedCardsContainer,
  VisibleCardsContainer,
} from "@/components/styled/container";
import { useSwipe } from "@/hooks";
import { useScreenType } from "@/context/DeviceContext";
import { ScreenTypes } from "@/config/constants";

interface Props {
  cards: ReactNode[];
  arrowButtonColor: keyof typeof colorMap;
  bottomIndicatorColor: keyof typeof colorMap;
  bottomCurrentIndicatorColor: keyof typeof colorMap;
  cardsPerPageMap?: Record<ScreenTypes, number>;
  isOverlayingCards?: boolean;
}

export function PaginatedCards({
  cards,
  arrowButtonColor,
  bottomIndicatorColor,
  bottomCurrentIndicatorColor,
  cardsPerPageMap,
  isOverlayingCards = false,
}: Props) {
  const [storedPage, setStoredPage] = useState(0);
  const screenType = useScreenType();
  const resolvedCardsPerPage = cardsPerPageMap?.[screenType] || 1;

  const normalPages = Math.ceil(cards.length / resolvedCardsPerPage);
  const totalPages = normalPages === 0 ? 0 : Math.max(1, normalPages - (isOverlayingCards ? 1 : 0));
  const lastPage = Math.max(0, totalPages - 1);
  const clampPage = (page: number) => Math.max(0, Math.min(page, lastPage));
  const currentPage = clampPage(storedPage);
  // Persist the clamped page so resizing cannot restore an obsolete page.
  if (storedPage !== currentPage) {
    setStoredPage(currentPage);
  }

  const startIndex = currentPage * resolvedCardsPerPage;
  const endIndex = startIndex + resolvedCardsPerPage;
  const visibleCards = cards.slice(startIndex, endIndex);

  const nextCardElement = cards[endIndex];
  const showNavigation = totalPages > 1;

  const goToPage = (pageNumber: number) => setStoredPage(clampPage(pageNumber));
  const movePage = (delta: number) => setStoredPage((previous) => clampPage(clampPage(previous) + delta));
  const { onTouchStart, onTouchEnd } = useSwipe(
    () => movePage(1),
    () => movePage(-1),
  );

  return (
    <PaginatedCardsContainer id="paginated-cards-container" {...{ onTouchStart, onTouchEnd }}>
      {showNavigation && (
        <ArrowButtons
          currentIndex={currentPage}
          lastIndex={lastPage}
          setCurrentIndex={goToPage}
          color={arrowButtonColor}
        />
      )}

      {isOverlayingCards ? (
        <OverlayingVisibleCardsContainer id="overlaying-visible-cards-container">
          {visibleCards}
          {nextCardElement == null || typeof nextCardElement === "boolean" ? null : currentPage === lastPage ? (
            nextCardElement
          ) : (
            <NextVisibleCardContainer>{nextCardElement}</NextVisibleCardContainer>
          )}
        </OverlayingVisibleCardsContainer>
      ) : (
        <VisibleCardsContainer id="visible-cards-container">{visibleCards}</VisibleCardsContainer>
      )}

      {showNavigation && (
        <PaginationIndicators
          currentPage={currentPage}
          totalPages={totalPages}
          indicatorColor={bottomIndicatorColor}
          currentIndicatorColor={bottomCurrentIndicatorColor}
          goToPage={goToPage}
        />
      )}
    </PaginatedCardsContainer>
  );
}

export default PaginatedCards;
