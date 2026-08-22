/**
 * 統計ダッシュボード API（総務省統計局）のクライアント。
 * https://dashboard.e-stat.go.jp/static/api
 *
 * 利用登録・API キーが不要なので、そのまま呼べる。
 * 取得に失敗しても診断は続けたいので、例外は投げず null / 空配列を返す。
 */

const DEFAULT_BASE_URL = "https://dashboard.e-stat.go.jp/api/1.0/Json";

/** 通常は既定値のまま。検証環境などで向き先を変えたいときだけ .env で上書きする */
function baseUrl(): string {
  return process.env.ESTAT_API_BASE?.trim() || DEFAULT_BASE_URL;
}

/** 市区町村（政令市の区を含む） */
export type Region = { code: string; name: string };

/** 1 年ぶんの観測値 */
export type Observation = { year: number; value: number };

/** 照合用に空白（全角含む）を落とす */
function normalize(name: string): string {
  return name.replace(/[\s　]/g, "");
}

/** API は要素が 1 件だと配列でなくオブジェクトを返すことがある */
function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

async function getJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** ネストしたキーを順にたどる。途中で欠けたら undefined */
function dig(source: unknown, ...keys: string[]): unknown {
  return keys.reduce<unknown>(
    (current, key) =>
      typeof current === "object" && current !== null
        ? (current as Record<string, unknown>)[key]
        : undefined,
    source,
  );
}

type RegionClass = {
  "@regionCode"?: string;
  "@name"?: string;
  /** 6=郡 7=特別区部 8=政令市 9=市 10=特別区 11=政令市の区 */
  "@level"?: string;
};

/**
 * 下にさらに市区町村がぶら下がる中間ノードの階層。
 * 6=郡（町村を含む） / 7=特別区部（23区） / 8=政令指定都市（行政区）
 */
const GROUP_LEVELS = new Set(["6", "7", "8"]);

/** getRegionInfo の応答から「親の名前」と「子の一覧」を取り出す */
async function fetchChildren(
  parentCode: string,
): Promise<{ parentName: string; children: RegionClass[] }> {
  const body = await getJson(
    `${baseUrl()}/getRegionInfo?Lang=JP&ParentRegionCode=${parentCode}`,
  );
  const groups = toArray(
    dig(body, "GET_META_REGION_INF", "METADATA_INF", "CLASS_INF", "CLASS_OBJ"),
  ) as { "@name"?: string; CLASS?: RegionClass | RegionClass[] }[];

  const group = groups[0];
  return {
    parentName: group?.["@name"] ?? "",
    children: toArray(group?.CLASS),
  };
}

/**
 * 市区町村名から地域コード（5桁）を引く。
 *
 * 都道府県の直下には、市のほかに「郡」「特別区部」「政令市」という
 * 中間ノードがあり、町村や行政区はその下にぶら下がる。
 * 直下で見つからなければ、中間ノードを 1 階層だけ潜って探す。
 */
export async function findRegion(
  prefectureCode: string,
  cityName: string,
): Promise<Region | null> {
  const target = normalize(cityName);
  if (target === "") return null;

  const { children } = await fetchChildren(`${prefectureCode}000`);

  const direct = children.find((c) => normalize(c["@name"] ?? "") === target);
  if (direct?.["@regionCode"]) {
    return { code: direct["@regionCode"], name: direct["@name"] ?? cityName };
  }

  const groups = children.filter((c) =>
    GROUP_LEVELS.has(c["@level"] ?? ""),
  );
  for (const group of groups) {
    const groupCode = group["@regionCode"];
    if (!groupCode) continue;
    const groupName = normalize(group["@name"] ?? "");

    const { children: members } = await fetchChildren(groupCode);
    const hit = members.find((m) => {
      const member = normalize(m["@name"] ?? "");
      // 「中京区」でも「京都市中京区」でも当てられるようにする
      return member === target || `${groupName}${member}` === target;
    });
    if (hit?.["@regionCode"]) {
      // 政令市の「北区」のように重複しやすい名前には市名を添えて返す
      const name =
        group["@level"] === "8"
          ? `${group["@name"]}${hit["@name"]}`
          : (hit["@name"] ?? cityName);
      return { code: hit["@regionCode"], name };
    }
  }

  return null;
}

type DataValue = { "@time"?: string; $?: string };

/** 指標の時系列を古い順に返す。数値でない年（"-" など）は除く */
export async function fetchSeries(
  indicatorCode: string,
  regionCode: string,
): Promise<Observation[]> {
  const body = await getJson(
    `${baseUrl()}/getData?Lang=JP&IndicatorCode=${indicatorCode}&RegionCode=${regionCode}`,
  );
  const rows = toArray(
    dig(body, "GET_STATS", "STATISTICAL_DATA", "DATA_INF", "DATA_OBJ"),
  ) as { VALUE?: DataValue }[];

  return rows
    .map(({ VALUE }) => {
      // "2023FY00"（年度）/ "2025CY00"（暦年）の先頭 4 桁が年
      const year = Number(VALUE?.["@time"]?.slice(0, 4));
      const value = Number(VALUE?.$);
      return { year, value };
    })
    .filter((o) => Number.isFinite(o.year) && Number.isFinite(o.value))
    .sort((a, b) => a.year - b.year);
}
