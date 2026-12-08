/** Today's rotating hero titles: text before, the red word, text after. */
export const heroTitles = [
  {
    prefix: /*i18n*/ { id: "home.title1.prefix", message: "Enroll with " },
    highlight: /*i18n*/ { id: "home.title1.highlight", message: "confidence" },
    suffix: /*i18n*/ { id: "home.title1.suffix", message: "." },
  },
  {
    prefix: /*i18n*/ { id: "home.title2.prefix", message: "Plan with " },
    highlight: /*i18n*/ {
      id: "home.title2.highlight",
      message: "peace of mind",
    },
    suffix: /*i18n*/ { id: "home.title2.suffix", message: "." },
  },
  {
    prefix: /*i18n*/ { id: "home.title3.prefix", message: "Your " },
    highlight: /*i18n*/ { id: "home.title3.highlight", message: "Badger" },
    suffix: /*i18n*/ { id: "home.title3.suffix", message: " compass." },
  },
  {
    prefix: undefined,
    highlight: /*i18n*/ { id: "home.title4.highlight", message: "Smarter" },
    suffix: /*i18n*/ { id: "home.title4.suffix", message: " enrollment." },
  },
  {
    prefix: undefined,
    highlight: /*i18n*/ { id: "home.title5.highlight", message: "Navigate" },
    suffix: /*i18n*/ { id: "home.title5.suffix", message: " your semester." },
  },
  {
    prefix: /*i18n*/ {
      id: "home.title6.prefix",
      message: "Grade distributions, ",
    },
    highlight: /*i18n*/ { id: "home.title6.highlight", message: "visualized" },
    suffix: /*i18n*/ { id: "home.title6.suffix", message: "." },
  },
] as const;

export const homeHeroMessages = {
  pageTitle: /*i18n*/ {
    id: "home.pageTitle",
    message: "UW Madison Grade Distributions",
  },
  description: /*i18n*/ {
    id: "home.description",
    message:
      "Search and visualize University of Wisconsin Madison (UW Madison) course grade distributions.",
  },
  subtitle: /*i18n*/ {
    id: "home.subtitle",
    message:
      "Visualize historical grade data for UW-Madison to compare course and section difficulty. Pick your classes with confidence.",
  },
};
