import { getLocales } from "expo-localization";
import { SPORT_ORDERS, deviceSportOrder, sportOrderFor } from "@/utils/sportOrder";

const loc = (languageCode: string, regionCode: string | null = null) => ({ languageCode, regionCode });

describe("sportOrderFor", () => {
  it("every order lists the 8 sports once", () => {
    for (const order of Object.values(SPORT_ORDERS)) {
      expect([...order].sort()).toEqual(
        ["baseball", "basketball", "cricket", "football", "hockey", "rugby", "tennis", "volleyball"],
      );
    }
  });

  it.each([
    [loc("fr", "FR"), "france"],
    [loc("fr", "BE"), "france"],
    [loc("en", "US"), "northAmerica"],
    [loc("en", "CA"), "northAmerica"],
    [loc("en", "GB"), "uk"],
    [loc("en", "IN"), "india"],
    [loc("en", "AU"), "australia"],
    [loc("en", "IE"), "default"],
    [loc("es", "ES"), "spain"],
    [loc("es", "MX"), "default"],
    [loc("pt", "BR"), "brazil"],
    [loc("pt", "PT"), "default"],
    [loc("it", "IT"), "italy"],
    [loc("de", "DE"), "germany"],
    [loc("pl", "PL"), "poland"],
    [loc("tr", "TR"), "turkey"],
    [loc("ru", "RU"), "russia"],
    [loc("ja", "JP"), "japan"],
    [loc("zh", "CN"), "china"],
    [loc("hi", "IN"), "india"],
    [loc("ur", "PK"), "pakistan"],
    [loc("nl", "NL"), "default"],
  ] as const)("%o → %s", (locale, key) => {
    expect(sportOrderFor(locale)).toBe(SPORT_ORDERS[key]);
  });

  it("matches the requested rankings", () => {
    expect(SPORT_ORDERS.france[0]).toBe("football");
    expect(SPORT_ORDERS.northAmerica.slice(0, 2)).toEqual(["baseball", "basketball"]);
    expect(SPORT_ORDERS.japan[0]).toBe("baseball");
    expect(SPORT_ORDERS.china[0]).toBe("basketball");
    expect(SPORT_ORDERS.india[0]).toBe("cricket");
    expect(SPORT_ORDERS.russia.slice(0, 2)).toEqual(["football", "hockey"]);
  });

  it("uses the phone's first locale (expo-localization)", () => {
    (getLocales as jest.Mock).mockReturnValueOnce([{ languageCode: "ja", regionCode: "JP", languageTag: "ja-JP" }]);
    expect(deviceSportOrder()).toBe(SPORT_ORDERS.japan);
  });

  it("falls back to the default order without a locale", () => {
    (getLocales as jest.Mock).mockReturnValueOnce([]);
    expect(deviceSportOrder()).toBe(SPORT_ORDERS.default);
  });
});
