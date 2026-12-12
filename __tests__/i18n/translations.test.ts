import { resolveLanguage, translations, t, SUPPORTED_LANGUAGES, type Language } from "@/i18n";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = `${prefix}${key}`;
    if (typeof value === "string") acc[path] = value;
    else Object.assign(acc, flatten(value, `${path}.`));
    return acc;
  }, {});

const placeholders = (text: string) => (text.match(/%\{\w+\}/g) ?? []).sort();

const reference = flatten(translations.en as Tree);

describe("translation files", () => {
  it("supports the 11 languages", () => {
    expect(SUPPORTED_LANGUAGES.sort()).toEqual(
      ["de", "en", "es", "fr", "it", "ja", "pl", "pt-BR", "ru", "tr", "zh-CN"],
    );
  });

  describe.each(SUPPORTED_LANGUAGES.filter((l) => l !== "en"))("%s", (lang) => {
    const strings = flatten(translations[lang as Language] as Tree);

    it("has exactly the English keys", () => {
      expect(Object.keys(strings).sort()).toEqual(Object.keys(reference).sort());
    });

    it("keeps every %{placeholder}", () => {
      for (const [key, text] of Object.entries(reference)) {
        expect([key, placeholders(strings[key] ?? "")]).toEqual([key, placeholders(text)]);
      }
    });

    it("has no empty text", () => {
      for (const [key, text] of Object.entries(strings)) {
        expect([key, text.trim().length > 0]).toEqual([key, true]);
      }
    });
  });
});

describe("resolveLanguage", () => {
  const locale = (languageTag: string, extra: object = {}) => ({
    languageTag,
    languageCode: languageTag.split("-")[0],
    regionCode: null,
    languageScriptCode: null,
    ...extra,
  });

  it.each([
    ["fr-FR", "fr"], ["fr-CA", "fr"], ["en-US", "en"], ["en-GB", "en"],
    ["es-MX", "es"], ["it-IT", "it"], ["de-AT", "de"], ["pl-PL", "pl"],
    ["tr-TR", "tr"], ["ru-RU", "ru"], ["ja-JP", "ja"],
  ])("%s → %s", (tag, expected) => {
    expect(resolveLanguage([locale(tag)])).toBe(expected);
  });

  it("maps every Portuguese to pt-BR", () => {
    expect(resolveLanguage([locale("pt-BR")])).toBe("pt-BR");
    expect(resolveLanguage([locale("pt-PT")])).toBe("pt-BR");
  });

  it("maps Simplified Chinese to zh-CN", () => {
    expect(resolveLanguage([locale("zh-CN", { regionCode: "CN" })])).toBe("zh-CN");
    expect(resolveLanguage([locale("zh-Hans-SG", { languageScriptCode: "Hans", regionCode: "SG" })])).toBe("zh-CN");
  });

  it("doesn't use Simplified Chinese for Traditional Chinese", () => {
    expect(resolveLanguage([locale("zh-Hant-TW", { languageScriptCode: "Hant", regionCode: "TW" })])).toBe("en");
    expect(resolveLanguage([locale("zh-HK", { regionCode: "HK" })])).toBe("en");
  });

  it("falls back to English for an unsupported language", () => {
    expect(resolveLanguage([locale("el-GR")])).toBe("en");
    expect(resolveLanguage([locale("ko-KR")])).toBe("en");
    expect(resolveLanguage([])).toBe("en");
  });

  it("takes the first supported language in the phone's preference order", () => {
    expect(resolveLanguage([locale("el-GR"), locale("de-DE"), locale("fr-FR")])).toBe("de");
  });
});

describe("t()", () => {
  it("uses the phone language (French in the test setup)", () => {
    expect(t("common.close")).toBe("Fermer");
  });

  it("fills in the placeholders", () => {
    expect(t("cards.title", { team: "Lyon" })).toBe("Carton — Lyon");
    expect(t("hockey.period", { n: 2 })).toBe("Période 2");
  });
});
