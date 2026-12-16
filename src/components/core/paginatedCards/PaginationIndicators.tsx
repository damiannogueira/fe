import { useTranslation } from "react-i18next";
import Ellipse from "../../svg/Ellipse";
import { colorMap } from "../../svg/utils";
import { IndicatorButton, IndicatorRow } from "./styles";

interface Props {
  currentPage: number;
  totalPages: number;
  indicatorColor: keyof typeof colorMap;
  currentIndicatorColor: keyof typeof colorMap;
  goToPage: (pageNumber: number) => void;
}

export function PaginationIndicators({
  currentPage,
  totalPages,
  indicatorColor,
  currentIndicatorColor,
  goToPage,
}: Props) {
  const { t } = useTranslation();
  const pageArray = Array.from({ length: totalPages }, (_, index) => index);

  return (
    <IndicatorRow id="indicators-container">
      {pageArray.map((page) => (
        <IndicatorButton
          type="button"
          aria-label={t("common.pagination.goToPage", { page: page + 1 })}
          aria-current={page === currentPage ? "page" : undefined}
          key={page}
          onClick={() => goToPage(page)}
        >
          <Ellipse
            color={page === currentPage ? currentIndicatorColor : indicatorColor}
            aria-hidden="true"
            focusable="false"
          />
        </IndicatorButton>
      ))}
    </IndicatorRow>
  );
}

export default PaginationIndicators;
