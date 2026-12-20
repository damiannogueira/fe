import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { loadModule } from "./helpers/load-module.mjs";

const sectionPath = "src/components/MeetTheVolunteers/";
const { REELS } = loadModule(sectionPath + "reels.ts");

test("reel records match the supplied order and spelling", () => {
  assert.deepEqual(
    REELS.map(({ id, firstName }) => [id, firstName]),
    [
      ["DdoY8XGNiR-", "Alex"],
      ["DaiuqkiNZbT", "Margrét"],
      ["DZJ6R1XNrck", "Dana"],
      ["DX9Jrd-tCFW", "Alena"],
      ["DUSrEe6De2f", "Ricardo"],
      ["DSCcxPFDfJ3", "Anna"],
      ["DQoBnrRCBTj", "Hesham"],
      ["DOFwBhfDRQv", "Manar"],
    ],
  );
});

const expectedCoverFiles = ["alex", "margret", "dana", "alena", "ricardo", "anna", "hesham", "manar"];
const expectedCoverPaths = expectedCoverFiles.map((name) => "/images/meet-the-volunteers/" + name + ".webp");

test("all eight reels have the expected local WebP covers", () => {
  assert.deepEqual(
    REELS.map(({ cover }) => cover),
    expectedCoverPaths,
  );
  for (const cover of expectedCoverPaths) {
    const image = readFileSync(new URL(`../public${cover}`, import.meta.url));
    assert.equal(image.toString("ascii", 0, 4), "RIFF");
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
  }
});

const expected = {
  en: {
    title: "Meet the volunteers",
    notice: "Content is loaded from Instagram when you click.",
    more: "More on Instagram",
    load: "Load Instagram reel featuring {{firstName}}",
    frameTitle: "Instagram reel featuring {{firstName}}",
  },
  de: {
    title: "Meet the volunteers",
    notice: "Beim Anklicken werden Inhalte von Instagram geladen.",
    more: "Mehr auf Instagram",
    load: "Instagram-Reel mit {{firstName}} laden",
    frameTitle: "Instagram-Reel mit {{firstName}}",
  },
};

for (const [lang, strings] of Object.entries(expected)) {
  test(`${lang}: the section links to Need4Deed and activates only the selected reel`, async () => {
    const catalog = JSON.parse(readFileSync(new URL(`../public/locales/${lang}/translations.json`, import.meta.url)));
    assert.deepEqual(catalog.website.meetTheVolunteers, strings);
    const i18n = i18next.createInstance();
    await i18n.init({
      lng: lang,
      resources: { [lang]: { translation: catalog } },
      interpolation: { escapeValue: false },
    });
    const translation = { useTranslation: () => ({ t: i18n.t.bind(i18n) }) };
    const { MeetTheVolunteers } = loadModule(sectionPath + "MeetTheVolunteers.tsx", {
      "react-i18next": translation,
      "@/components/core/paginatedCards/PaginatedCards": { PaginatedCards: "carousel" },
      "@/components/styled/container": { FullWidthContainer: "div", SectionContainer: "section" },
      "@/components/styled/text": { Heading2: "h2" },
      "@/config/constants": { ScreenTypes: { MOBILE: "mobile", TABLET: "tablet", DESKTOP: "desktop" } },
      "./ReelCard": { ReelCard: "reel-card" },
      "./styles": { InstagramLink: "a" },
    });
    const [heading, carousel, link] = MeetTheVolunteers().props.children.props.children;
    assert.equal(heading.props.children, strings.title);
    assert.equal(link.props.href, "https://www.instagram.com/need4deed/");
    assert.equal(link.props.children, strings.more);
    assert.deepEqual(
      carousel.props.cards.map(({ key }) => key),
      REELS.map(({ id }) => id),
    );
    assert.deepEqual(
      carousel.props.cards.map(({ props }) => props.cover),
      expectedCoverPaths,
    );
    assert.deepEqual(carousel.props.cardsPerPageMap, { mobile: 1, tablet: 2, desktop: 3 });
    const fallbackReel = { id: "fallback-test", firstName: "Fallback" };
    const cards = [...REELS, fallbackReel];
    const active = cards.map(() => false);
    let cardIndex;
    const { ReelCard } = loadModule(sectionPath + "ReelCard.tsx", {
      "@phosphor-icons/react": { PlayCircleIcon: "svg" },
      react: {
        useId: () => `notice-${cardIndex}`,
        useState: () => {
          const index = cardIndex;
          return [active[index], (value) => (active[index] = value)];
        },
      },
      "react-i18next": translation,
      "./styles": {
        ReelViewport: "div",
        ReelFrame: "iframe",
        ReelPlaceholder: "button",
        ReelCover: "img",
        ReelCoverCaption: "span",
        ReelCoverPlayIcon: "span",
      },
    });
    const render = (index) => {
      cardIndex = index;
      return ReelCard(cards[index]).props.children;
    };

    cards.forEach(({ firstName }, index) => {
      const placeholder = render(index);
      assert.equal(placeholder.type, "button");
      assert.equal(placeholder.props.type, "button");
      assert.equal(placeholder.props["aria-label"], strings.load.replace("{{firstName}}", firstName));
      const children = placeholder.props.children.props.children;
      let name, icon, notice;
      if (expectedCoverPaths[index]) {
        const [cover, play, caption] = children;
        assert.equal(cover.type, "img");
        assert.equal(cover.props.src, expectedCoverPaths[index]);
        assert.equal(cover.props.alt, "");
        assert.equal(play.type, "span");
        assert.equal(caption.type, "span");
        icon = play.props.children;
        [name, notice] = caption.props.children;
      } else {
        [name, icon, notice] = children;
      }
      assert.equal(name.type, "strong");
      assert.equal(icon.type, "svg");
      assert.equal(notice.type, "span");
      assert.equal(name.props.children, firstName);
      assert.equal(icon.props["aria-hidden"], "true");
      assert.equal(notice.props.id, placeholder.props["aria-describedby"]);
      assert.equal(notice.props.children, strings.notice);
    });

    render(0).props.onClick();
    const iframe = render(0);
    const iframeHtml = renderToStaticMarkup(iframe);
    assert.match(iframeHtml, / allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"/);
    assert.match(iframeHtml, / allowfullscreen=""/i);
    assert.equal(iframe.type, "iframe");
    assert.equal(iframe.props.src, "https://www.instagram.com/reel/DdoY8XGNiR-/embed/");
    assert.equal(iframe.props.title, strings.frameTitle.replace("{{firstName}}", "Alex"));
    assert.equal(render(1).type, "button");
    const secondPlaceholder = render(1);
    secondPlaceholder.props.onClick();
    const secondFrame = render(1);
    assert.equal(secondFrame.props.src, "https://www.instagram.com/reel/DaiuqkiNZbT/embed/");
    assert.equal(secondFrame.props.title, strings.frameTitle.replace("{{firstName}}", "Margrét"));
    let focusCalls = 0;
    secondFrame.props.ref({ focus: () => focusCalls++ });
    assert.equal(focusCalls, 1);
  });
}
