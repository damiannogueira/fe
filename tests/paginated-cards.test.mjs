import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { loadModule } from "./helpers/load-module.mjs";

const directory = "src/components/core/paginatedCards/";
const cardList = (length) => Array.from({ length }, (_, i) => String(i + 1));
const colors = { arrowButtonColor: "orchid", bottomIndicatorColor: "orchid", bottomCurrentIndicatorColor: "papaya" };
const containers = Object.fromEntries(
  [
    "PaginatedCardsContainer",
    "VisibleCardsContainer",
    "OverlayingVisibleCardsContainer",
    "NextVisibleCardContainer",
    "IndicatorsContainer",
    "ArrowsButtonContainer",
  ].map((name) => [name, "div"]),
);

function harness({ realControls = false } = {}) {
  let page = 0;
  const queue = [];
  const effects = [];
  let screenType = "mobile";
  let cards = cardList(8);
  let isOverlayingCards = false;
  let cardsPerPageMap = { mobile: 1, tablet: 2, desktop: 3 };
  let swipe;
  const { PaginatedCards } = loadModule(directory + "PaginatedCards.tsx", {
    react: {
      useState: () => [page, (update) => queue.push(update)],
      useEffect: (effect) => effects.push(effect),
    },
    "react-i18next": { useTranslation: () => ({ t: (key) => key }) },
    "@/hooks": {
      useSwipe: (...callbacks) => {
        swipe = callbacks;
        return {};
      },
    },
    "@/context/DeviceContext": { useScreenType: () => screenType },
    "@/components/styled/container": containers,
    ...(realControls
      ? {}
      : {
          "./ArrowButtons": { ArrowButtons: "arrows" },
          "./PaginationIndicators": { PaginationIndicators: "indicators" },
        }),
  });
  return {
    render(options = {}) {
      ({
        screenType = screenType,
        cards = cards,
        isOverlayingCards = isOverlayingCards,
        cardsPerPageMap = cardsPerPageMap,
      } = options);
      for (let attempt = 0; attempt < 10; attempt++) {
        for (const update of queue.splice(0)) page = typeof update === "function" ? update(page) : update;
        const carousel = PaginatedCards({ ...colors, cards, isOverlayingCards, cardsPerPageMap });
        const [arrows, content, indicators] = carousel.props.children;
        for (const effect of effects.splice(0)) effect();
        if (queue.length === 0) return { carousel, arrows, content, indicators, swipe };
      }
      assert.fail("Pagination state did not converge");
    },
  };
}

test("eight cards retain the reference across repeated mobile, desktop and tablet transitions", () => {
  const h = harness();
  h.render().indicators.props.goToPage(7);
  assert.deepEqual(h.render().content.props.children, ["8"]);
  const desktop = h.render({ screenType: "desktop" });
  assert.deepEqual(desktop.content.props.children, ["7", "8"]);
  assert.equal(desktop.arrows.props.currentIndex, 2);
  assert.equal(desktop.indicators.props.currentPage, 2);
  assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["8"]);
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual(h.render({ screenType: "tablet" }).content.props.children, ["7", "8"]);
    assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["8"]);
    assert.deepEqual(h.render({ screenType: "desktop" }).content.props.children, ["7", "8"]);
  }
  h.render({ screenType: "mobile" });
  h.render().arrows.props.setCurrentIndex(1);
  assert.deepEqual(h.render().content.props.children, ["2"]);
  h.render().indicators.props.goToPage(6);
  assert.deepEqual(h.render({ screenType: "tablet" }).content.props.children, ["7", "8"]);
  assert.deepEqual(h.render({ screenType: "desktop" }).content.props.children, ["7", "8"]);
});

test("navigation after resizing updates the reference and blocked actions preserve it", () => {
  const h = harness({ realControls: true });
  h.render().indicators.props.goToPage(7);
  const desktop = h.render({ screenType: "desktop" });
  const [, next] = desktop.arrows.type(desktop.arrows.props).props.children;
  next.props.onClick();
  next.props.onClick();
  desktop.swipe[0]();
  assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["8"]);

  const tablet = h.render({ screenType: "tablet" });
  const [previous] = tablet.arrows.type(tablet.arrows.props).props.children;
  previous.props.onClick();
  assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["5"]);

  h.render({ screenType: "desktop" }).indicators.props.goToPage(2);
  assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["7"]);
  h.render({ screenType: "tablet" }).swipe[1]();
  assert.deepEqual(h.render({ screenType: "mobile" }).content.props.children, ["5"]);
});

test("multiple carousels omit the three shared static IDs", () => {
  const html = Array.from({ length: 2 }, () =>
    renderToStaticMarkup(harness({ realControls: true }).render().carousel),
  ).join("");
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 2);
  assert.doesNotMatch(html, /id="(?:indicators-container|arrows-button-container|paginated-cards-container)"/);
});

test("successive swipe callbacks advance once each and respect both bounds", () => {
  const h = harness();
  const {
    swipe: [next, previous],
  } = h.render();
  previous();
  assert.deepEqual(h.render().content.props.children, ["1"]);
  next();
  next();
  assert.deepEqual(h.render().content.props.children, ["3"]);
  for (let i = 0; i < 10; i++) next();
  assert.deepEqual(h.render().content.props.children, ["8"]);
  previous();
  assert.deepEqual(h.render().content.props.children, ["7"]);
});

test("shrinking, emptying and repopulating cards discard obsolete pages", () => {
  const h = harness();
  h.render().indicators.props.goToPage(7);
  assert.deepEqual(h.render({ cards: cardList(2) }).content.props.children, ["2"]);
  assert.deepEqual(h.render({ cards: cardList(8) }).content.props.children, ["2"]);
  const empty = h.render({ cards: [] });
  assert.deepEqual(empty.content.props.children, []);
  assert.equal(empty.arrows, false);
  assert.equal(empty.indicators, false);
  assert.deepEqual(h.render({ cards: cardList(8) }).content.props.children, ["1"]);
});

test("one normal page and small overlay lists show content without navigation or an empty preview", () => {
  const h = harness();
  assert.deepEqual(h.render({ screenType: "desktop", cards: cardList(2) }).content.props.children, ["1", "2"]);
  for (const cards of [[], ["1"]]) {
    const { arrows, indicators, content } = h.render({ cards, isOverlayingCards: true });
    assert.equal(arrows, false);
    assert.equal(indicators, false);
    assert.deepEqual(content.props.children[0], cards);
    assert.equal(content.props.children[1], null);
  }
});

test("Process Steps preserves partial previews and the full last card", () => {
  const h = harness();
  const options = {
    screenType: "desktop",
    cards: cardList(7),
    isOverlayingCards: true,
    cardsPerPageMap: { mobile: 1, tablet: 2, desktop: 1 },
  };
  const first = h.render(options);
  assert.equal(first.indicators.props.totalPages, 6);
  for (let index = 0; index < 6; index++) {
    h.render().indicators.props.goToPage(index);
    const [visible, preview] = h.render().content.props.children;
    assert.deepEqual(visible, [String(index + 1)]);
    if (index === 5) assert.equal(preview, "7");
    else assert.equal(preview.props.children, String(index + 2));
  }
});

for (const [lang, [previous, next, pageTwo]] of Object.entries({
  en: ["Previous page", "Next page", "Go to page 2"],
  de: ["Vorherige Seite", "Nächste Seite", "Zu Seite 2 wechseln"],
})) {
  test(`${lang}: controls render native buttons and decorative SVGs`, async () => {
    const catalog = JSON.parse(readFileSync(new URL(`../public/locales/${lang}/translations.json`, import.meta.url)));
    const i18n = i18next.createInstance();
    await i18n.init({ lng: lang, resources: { [lang]: { translation: catalog } } });
    const dependencies = {
      "react-i18next": { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
      "@/components/styled/container": containers,
    };
    const { ArrowButtons } = loadModule(directory + "ArrowButtons.tsx", dependencies);
    const { PaginationIndicators } = loadModule(directory + "PaginationIndicators.tsx", dependencies);
    const destinations = [];
    const select = (index) => destinations.push(index);
    const arrows = (currentIndex) =>
      ArrowButtons({ currentIndex, lastIndex: 2, setCurrentIndex: select, color: "orchid" });
    const [left, right] = arrows(1).props.children;
    const html = renderToStaticMarkup(arrows(1));
    assert.match(html, /<button type="button"/);
    assert.ok(html.includes(`aria-label="${previous}"`));
    assert.ok(html.includes(`aria-label="${next}"`));
    assert.equal((html.match(/<svg[^>]*aria-hidden="true"[^>]*focusable="false"/g) ?? []).length, 2);
    const expectedStates = [
      [true, false],
      [false, false],
      [false, true],
    ];
    for (const [index, expected] of expectedStates.entries()) {
      const buttons = arrows(index).props.children;
      assert.deepEqual(
        buttons.map((button) => button.props["aria-disabled"]),
        expected,
      );
      assert.doesNotMatch(renderToStaticMarkup(arrows(index)), /\sdisabled(?=[\s=>])/);
    }
    const [firstPrevious] = arrows(0).props.children;
    const [, lastNext] = arrows(2).props.children;
    firstPrevious.props.onClick();
    assert.deepEqual(destinations, []);
    lastNext.props.onClick();
    assert.deepEqual(destinations, []);
    firstPrevious.props.onClick();
    lastNext.props.onClick();
    assert.deepEqual(destinations, []);
    left.props.onClick();
    right.props.onClick();
    const dots = PaginationIndicators({
      currentPage: 1,
      totalPages: 3,
      indicatorColor: "orchid",
      currentIndicatorColor: "papaya",
      goToPage: select,
    });
    const dotHtml = renderToStaticMarkup(dots);
    assert.equal((dotHtml.match(/<button type="button"/g) ?? []).length, 3);
    assert.equal((dotHtml.match(/<svg[^>]*aria-hidden="true"[^>]*focusable="false"/g) ?? []).length, 3);
    assert.equal((dotHtml.match(/aria-current="page"/g) ?? []).length, 1);
    assert.ok(dotHtml.includes(`aria-label="${pageTwo}" aria-current="page"`));
    dots.props.children[1].props.onClick();
    assert.deepEqual(destinations, [0, 2, 1]);
  });
}
