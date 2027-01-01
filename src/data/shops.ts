/**
 * Links to shops that pay us when somebody buys. Empty until the owner has signed something, and then nothing is shown anywhere.
 * They are always named as paid links, and never touch what the catalogue says about a part.
 */
export interface ShopLink { gearId: string; shop: string; url: string; /** Two-letter countries where this may be shown. */ countries: string[] }
export const SHOP_LINKS: ShopLink[] = [];

/** Only where the country is known and on the list. Unknown means no. */
export const shopsFor = (gearId: string, country: string | null, links = SHOP_LINKS): ShopLink[] =>
  links.filter((l) => l.gearId === gearId && country !== null && l.countries.includes(country) && l.url.startsWith("https://"));
