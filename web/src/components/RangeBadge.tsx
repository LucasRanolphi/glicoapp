import { useTranslations } from "next-intl";
import { RANGE_SYMBOL, type RangeKey } from "@/lib/glucose";

export const RANGE_TEXT_CLASS: Record<RangeKey, string> = {
  veryLow: "text-range-very-low",
  low: "text-range-low",
  inRange: "text-range-in",
  high: "text-range-high",
  veryHigh: "text-range-very-high",
};

/** Selo de faixa: cor + símbolo + texto (nunca só a cor). */
export function RangeBadge({ range, size = "md" }: { range: RangeKey; size?: "sm" | "md" }) {
  const t = useTranslations("range");
  const sizing = size === "sm" ? "px-2 py-0.5 text-sm" : "px-2.5 py-1 text-base";

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-current font-bold ${sizing} ${RANGE_TEXT_CLASS[range]}`}
    >
      <span aria-hidden="true">{RANGE_SYMBOL[range]}</span>
      {t(range)}
    </span>
  );
}
