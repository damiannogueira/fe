"use client";

import { PaginatedCards } from "@/components/core/paginatedCards/PaginatedCards";
import { FullWidthContainer, SectionContainer } from "@/components/styled/container";
import { Heading2 } from "@/components/styled/text";
import { ScreenTypes } from "@/config/constants";
import { useTranslation } from "react-i18next";
import { ReelCard } from "./ReelCard";
import { REELS } from "./reels";
import { InstagramLink } from "./styles";

const CARDS_PER_PAGE = {
  [ScreenTypes.MOBILE]: 1,
  [ScreenTypes.TABLET]: 2,
  [ScreenTypes.DESKTOP]: 3,
};

export function MeetTheVolunteers() {
  const { t } = useTranslation();

  return (
    <FullWidthContainer id="meet-the-volunteers" background-color="var(--color-magnolia)">
      <SectionContainer as="section" aria-labelledby="meet-the-volunteers-title">
        <Heading2 id="meet-the-volunteers-title">{t("website.meetTheVolunteers.title")}</Heading2>
        <PaginatedCards
          cards={REELS.map((reel) => (
            <ReelCard key={reel.id} {...reel} />
          ))}
          arrowButtonColor="orchid-dark"
          bottomIndicatorColor="orchid-dark"
          bottomCurrentIndicatorColor="aubergine-light"
          cardsPerPageMap={CARDS_PER_PAGE}
        />
        <InstagramLink href="https://www.instagram.com/need4deed/">{t("website.meetTheVolunteers.more")}</InstagramLink>
      </SectionContainer>
    </FullWidthContainer>
  );
}
