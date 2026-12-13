import { getLocales, type Locale } from "expo-localization";

export type SportKey =
  | "football" | "basketball" | "rugby" | "volleyball" | "tennis" | "hockey" | "cricket" | "baseball";

/** Home screen order of the sports, most popular first, by country / language. */
export const SPORT_ORDERS = {
  france: ["football", "basketball", "rugby", "volleyball", "tennis", "hockey", "cricket", "baseball"],
  northAmerica: ["baseball", "basketball", "football", "hockey", "tennis", "volleyball", "cricket", "rugby"],
  uk: ["football", "cricket", "rugby", "tennis", "basketball", "hockey", "baseball", "volleyball"],
  spain: ["football", "basketball", "tennis", "volleyball", "cricket", "rugby", "baseball", "hockey"],
  brazil: ["football", "volleyball", "basketball", "tennis", "baseball", "cricket", "rugby", "hockey"],
  italy: ["football", "basketball", "volleyball", "tennis", "rugby", "cricket", "baseball", "hockey"],
  germany: ["football", "basketball", "hockey", "tennis", "volleyball", "rugby", "cricket", "baseball"],
  poland: ["football", "volleyball", "basketball", "tennis", "hockey", "rugby", "cricket", "baseball"],
  turkey: ["football", "basketball", "volleyball", "tennis", "cricket", "rugby", "baseball", "hockey"],
  russia: ["football", "hockey", "basketball", "volleyball", "tennis", "cricket", "baseball", "rugby"],
  japan: ["baseball", "football", "basketball", "tennis", "volleyball", "rugby", "cricket", "hockey"],
  china: ["basketball", "football", "tennis", "volleyball", "baseball", "cricket", "rugby", "hockey"],
  india: ["cricket", "football", "hockey", "basketball", "tennis", "volleyball", "baseball", "rugby"],
  pakistan: ["cricket", "football", "hockey", "basketball", "tennis", "volleyball", "baseball", "rugby"],
  australia: ["cricket", "football", "rugby", "tennis", "basketball", "baseball", "hockey", "volleyball"],
  default: ["football", "basketball", "cricket", "tennis", "volleyball", "rugby", "baseball", "hockey"],
} as const satisfies Record<string, readonly SportKey[]>;

type LocaleLike = Pick<Locale, "languageCode"> & Partial<Pick<Locale, "regionCode">>;

/**
 * The sport order for the phone's main locale (language + region):
 * English by country (US / Canada, UK, India, Australia), Spanish in Spain,
 * Portuguese in Brazil, the other languages whatever the region.
 */
export function sportOrderFor(locale: LocaleLike | undefined): readonly SportKey[] {
  const lang = locale?.languageCode?.toLowerCase();
  const region = locale?.regionCode?.toUpperCase() ?? null;
  switch (lang) {
    case "fr": return SPORT_ORDERS.france;
    case "en":
      if (region === "US" || region === "CA") return SPORT_ORDERS.northAmerica;
      if (region === "GB") return SPORT_ORDERS.uk;
      if (region === "IN") return SPORT_ORDERS.india;
      if (region === "AU") return SPORT_ORDERS.australia;
      return SPORT_ORDERS.default;
    case "es": return region === "ES" || region === null ? SPORT_ORDERS.spain : SPORT_ORDERS.default;
    case "pt": return region === "BR" || region === null ? SPORT_ORDERS.brazil : SPORT_ORDERS.default;
    case "it": return SPORT_ORDERS.italy;
    case "de": return SPORT_ORDERS.germany;
    case "pl": return SPORT_ORDERS.poland;
    case "tr": return SPORT_ORDERS.turkey;
    case "ru": return SPORT_ORDERS.russia;
    case "ja": return SPORT_ORDERS.japan;
    case "zh": return SPORT_ORDERS.china;
    case "hi": return SPORT_ORDERS.india;
    case "ur": return SPORT_ORDERS.pakistan;
    default: return SPORT_ORDERS.default;
  }
}

/** The order for this phone (its first preferred locale). */
export function deviceSportOrder(): readonly SportKey[] {
  try {
    return sportOrderFor(getLocales()[0]);
  } catch {
    return SPORT_ORDERS.default;
  }
}
