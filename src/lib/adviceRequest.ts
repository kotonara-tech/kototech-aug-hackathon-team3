import type {
  AdviceRequest,
  AdviceRequestDetail,
  PropertyDetail,
} from "./types";

/** 空文字なら省く。数値に解釈できない値も省く。 */
function toNumber(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function toText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** 未入力（undefined）のキーを落として JSON 化しても消えない形にする */
function compact(entries: [keyof AdviceRequestDetail, unknown][]) {
  return Object.fromEntries(
    entries.filter(([, v]) => v !== undefined),
  ) as AdviceRequestDetail;
}

/** 画面の入力内容を API へ送る JSON の形に変換する */
export function buildAdviceRequest(
  prefecture: string,
  city: string,
  detail: PropertyDetail,
): AdviceRequest {
  return {
    prefecture: prefecture.trim(),
    city: city.trim(),
    detail: compact([
      ["tsubo", toNumber(detail.tsubo)],
      ["built_years", toNumber(detail.builtYears)],
      ["structure", toText(detail.structure)],
      ["property_type", toText(detail.propertyType)],
      ["floors", toText(detail.floors)],
      ["parking", toText(detail.parking)],
    ]),
  };
}
