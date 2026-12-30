export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/maxns1980';

export function getBuyMeACoffeeCopy(
  language: 'en' | 'pl',
  languageSelected: boolean
): { shortLabel: string; ariaLabel: string } {
  if (!languageSelected) {
    return {
      shortLabel: 'Buy me a coffee',
      ariaLabel: 'Buy me a coffee / Postaw mi kawę (buymeacoffee.com)',
    };
  }
  if (language === 'pl') {
    return {
      shortLabel: 'Postaw kawę',
      ariaLabel: 'Postaw mi kawę na Buy Me a Coffee',
    };
  }
  return {
    shortLabel: 'Buy me a coffee',
    ariaLabel: 'Buy me a coffee on buymeacoffee.com',
  };
}
