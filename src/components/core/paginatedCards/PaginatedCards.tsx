"use client";

import { ReactNode, useEffect, useState } from "react";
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
  const [firstCard, setFirstCard] = useState(0);
  const screenType = useScreenType();
  const resolvedCardsPerPage = cardsPerPageMap?.[screenType] || 1;

  const normalPages = Math.ceil(cards.length / resolvedCardsPerPage);
  const totalPages = normalPages === 0 ? 0 : Math.max(1, normalPages - (isOverlayingCards ? 1 : 0));
  const lastPage = Math.max(0, totalPages - 1);
  const clampPage = (page: number) => Math.max(0, Math.min(page, lastPage));
  const lastCard = Math.max(0, cards.length - 1);
  const pageForCard = (cardIndex: number) => clampPage(Math.floor(cardIndex / resolvedCardsPerPage));
  const currentPage = pageForCard(firstCard);

  useEffect(() => {
    if (firstCard > lastCard) setFirstCard((previous) => Math.min(previous, lastCard));
  }, [firstCard, lastCard]);

  const startIndex = currentPage * resolvedCardsPerPage;
  const endIndex = startIndex + resolvedCardsPerPage;
  const visibleCards = cards.slice(startIndex, endIndex);

  const nextCardElement = cards[endIndex];
  const showNavigation = totalPages > 1;

  const goToPage = (pageNumber: number) => setFirstCard(clampPage(pageNumber) * resolvedCardsPerPage);
  const movePage = (delta: number) =>
    setFirstCard((previous) => {
      const page = pageForCard(previous);
      const destination = clampPage(page + delta);
      return destination === page ? previous : destination * resolvedCardsPerPage;
    });
  const { onTouchStart, onTouchEnd } = useSwipe(
    () => movePage(1),
    () => movePage(-1),
  );

  return (
    <PaginatedCardsContainer {...{ onTouchStart, onTouchEnd }}>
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
