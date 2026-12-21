"use client";
import { EventsSection } from "@/components/EventsSection";
import { FooterPartnersSection } from "@/components/FooterPartners";
import { Header } from "@/components/Header";
import N4DLogo from "@/components/Layout/PageLayout/logos/N4DLogo";
import { ProcessStepsSection } from "@/components/ProcessSteps";
import { AppContainer } from "@/components/styled/container";
import { MeetTheVolunteers } from "@/components/MeetTheVolunteers";
import { VolunteeringCategoriesSection } from "@/components/VolunteeringCategories";
import { ScreenTypes } from "@/config/constants";
import { useScreenType } from "@/context/DeviceContext";
import { Hero } from "./Hero";

export function Landing() {
  const screenType = useScreenType();
  const isBurgerMenu = screenType === ScreenTypes.MOBILE;

  return (
    <AppContainer id="app-container" style={{ paddingTop: "var(--layout-static-page-header-height)" }}>
      <Header
        logo={<N4DLogo />}
        isBurgerMenu={isBurgerMenu}
        height="var(--layout-static-page-header-height)"
        padding="var(--layout-static-page-header-padding)"
        menuItemColor="var(--color-midnight)"
      />
      <Hero />
      <VolunteeringCategoriesSection />
      <EventsSection />
      <MeetTheVolunteers />
      <ProcessStepsSection />
      <FooterPartnersSection />
    </AppContainer>
  );
}
export default Landing;
