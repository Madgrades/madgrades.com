/**
 * Searches typed into the home search box's placeholder. They are search
 * terms, not copy, so they stay untranslated.
 *
 * Every example is a real UW-Madison course: typing the query into the
 * search finds that course first, and it has grades in recent terms. Each
 * entry pins the course the search should find (its number and title as
 * the API names it), so the examples can be rechecked against the live
 * search:
 *
 *     npm run check-examples                          # beta.madgrades.com
 *     npm run check-examples -- http://localhost:4321 # any site, such as local dev
 *
 * The check asks the site's own suggestion route (what the box itself asks)
 * and fails for an example whose top result is another course, or whose
 * course has no grades in the last two years. It calls a live site, so it
 * never runs in CI. To refresh the list, pick well-known courses from the
 * explore page (most students, recent terms), add each with the course its
 * top result names, and run the check. Keep the mix: subject and number
 * ("Chem 103"), full titles ("Introduction to Psychology") and a few fun
 * ones, cased the way students type them.
 */
export interface SearchExample {
  /** What the box types. */
  readonly query: string;
  /** The course number of the search's top result. */
  readonly number: string;
  /** The title of the search's top result, as the API has it. */
  readonly title: string;
}

export const searchExampleCourses: readonly SearchExample[] = [
  {
    query: "Math 222",
    number: "222",
    title: "Calculus and Analytic Geometry 2",
  },
  {
    query: "Calculus 2",
    number: "222",
    title: "Calculus and Analytic Geometry 2",
  },
  {
    query: "Math 234",
    number: "234",
    title: "Calculus--Functions of Several Variables",
  },
  { query: "General Chemistry I", number: "103", title: "General Chemistry I" },
  { query: "Chem 103", number: "103", title: "General Chemistry I" },
  { query: "Chem 104", number: "104", title: "General Chemistry II" },
  { query: "Organic Chemistry", number: "343", title: "Organic Chemistry I" },
  { query: "Chem 343", number: "343", title: "Organic Chemistry I" },
  { query: "Chem 345", number: "345", title: "Organic Chemistry II" },
  { query: "Bio 101", number: "101", title: "Animal Biology" },
  { query: "Biology 151", number: "151", title: "Introductory Biology" },
  { query: "Biology 152", number: "152", title: "Introductory Biology" },
  {
    query: "Introductory Ecology",
    number: "260",
    title: "Introductory Ecology",
  },
  { query: "Physics 103", number: "103", title: "General Physics" },
  { query: "Physics 202", number: "202", title: "General Physics" },
  {
    query: "Biochem 501",
    number: "501",
    title: "Introduction to Biochemistry",
  },
  {
    query: "Microeconomics",
    number: "101",
    title: "Principles of Microeconomics",
  },
  {
    query: "Macroeconomics",
    number: "102",
    title: "Principles of Macroeconomics",
  },
  { query: "Econ 101", number: "101", title: "Principles of Microeconomics" },
  { query: "Psych 202", number: "202", title: "Introduction to Psychology" },
  {
    query: "Introduction to Psychology",
    number: "202",
    title: "Introduction to Psychology",
  },
  { query: "Human Sexuality", number: "453", title: "Human Sexuality" },
  {
    query: "Stat 301",
    number: "301",
    title: "Introduction to Statistical Methods",
  },
  {
    query: "Stat 371",
    number: "371",
    title: "Introductory Applied Statistics for the Life Sciences",
  },
  { query: "Linear Algebra", number: "341", title: "Linear Algebra" },
  { query: "Comp Sci 300", number: "300", title: "Programming II" },
  { query: "CS 200", number: "200", title: "Programming I" },
  { query: "Programming I", number: "200", title: "Programming I" },
  { query: "CS 400", number: "400", title: "Programming III" },
  { query: "Machine Learning", number: "760", title: "Machine Learning" },
  {
    query: "Introduction to Artificial Intelligence",
    number: "540",
    title: "Introduction to Artificial Intelligence",
  },
  { query: "Anatomy 337", number: "337", title: "Human Anatomy" },
  {
    query: "Comp Sci 354",
    number: "354",
    title: "Machine Organization and Programming",
  },
  {
    query: "Comm Arts 100",
    number: "100",
    title: "Introduction to Speech Composition",
  },
  {
    query: "Introduction to Speech Composition",
    number: "100",
    title: "Introduction to Speech Composition",
  },
  {
    query: "Introduction to College Composition",
    number: "100",
    title: "Introduction to College Composition",
  },
  {
    query: "Journalism 201",
    number: "201",
    title: "Introduction to Mass Communication",
  },
  { query: "Weather and Climate", number: "100", title: "Weather and Climate" },
  {
    query: "Gender & Women's Studies 103",
    number: "103",
    title: "Gender, Women, Bodies, and Health",
  },
  {
    query: "Soc 134",
    number: "134",
    title: "Sociology of Race & Ethnicity in the United States",
  },
  { query: "Marriage and Family", number: "120", title: "Marriage and Family" },
  {
    query: "Political Science 104",
    number: "104",
    title: "Introduction to American Politics and Government",
  },
  {
    query: "Intro to American Politics",
    number: "104",
    title: "Introduction to American Politics and Government",
  },
  {
    query: "Philosophy 101",
    number: "101",
    title: "Introduction to Philosophy",
  },
  {
    query: "Ethics",
    number: "461",
    title: "Data and Algorithms: Ethics and Policy",
  },
  { query: "Logic", number: "211", title: "Elementary Logic" },
  {
    query: "History 101",
    number: "101",
    title: "Amer Hist to the Civil War Era, the Origin & Growth of the U S",
  },
  {
    query: "The Historian's Craft",
    number: "201",
    title: "The Historian's Craft",
  },
  {
    query: "History 102",
    number: "102",
    title: "American History, Civil War Era to the Present",
  },
  {
    query: "Anthropology 104",
    number: "104",
    title: "Cultural Anthropology and Human Diversity",
  },
  { query: "Spanish 203", number: "203", title: "Third Semester Spanish" },
  {
    query: "Spanish 226",
    number: "226",
    title:
      "Intermediate Language Practice with Emphasis on Writing and Grammar",
  },
  {
    query: "First Semester French",
    number: "101",
    title: "First Semester French",
  },
  {
    query: "First Semester Italian",
    number: "101",
    title: "First Semester Italian",
  },
  {
    query: "First Semester Chinese",
    number: "101",
    title: "First Semester Chinese",
  },
  {
    query: "First Semester Japanese",
    number: "103",
    title: "First Semester Japanese",
  },
  {
    query: "African American Studies",
    number: "156",
    title: "Black Music and American Cultural History",
  },
  { query: "Folklore", number: "210", title: "The African Storyteller" },
  {
    query: "Astron 103",
    number: "103",
    title: "The Evolving Universe: Stars, Galaxies, and Cosmology",
  },
  {
    query: "Art History 202",
    number: "202",
    title: "History of Western Art II: From Renaissance to Contemporary",
  },
  { query: "Marketing 300", number: "300", title: "Marketing Management" },
  {
    query: "Marketing Management",
    number: "300",
    title: "Marketing Management",
  },
  { query: "Finance 300", number: "300", title: "Introduction to Finance" },
  {
    query: "Accounting 100",
    number: "100",
    title: "Introductory Financial Accounting",
  },
  { query: "Business Law", number: "301", title: "Business Law" },
  { query: "Real Estate 306", number: "306", title: "The Real Estate Process" },
  {
    query: "Managing Organizations",
    number: "300",
    title: "Managing Organizations",
  },
  {
    query: "Supply Chain Management",
    number: "300",
    title: "Operations and Supply Chain Management",
  },
  { query: "Consumer Science", number: "111", title: "Financial Life Skills" },
  {
    query: "Personal Finance",
    number: "275",
    title: "Introduction to Personal Financial Planning",
  },
  {
    query: "Nutritional Sciences 132",
    number: "132",
    title: "Nutrition Today",
  },
  { query: "Music 113", number: "113", title: "Music in Performance" },
  { query: "Varsity Band", number: "42", title: "Varsity Band" },
  { query: "Concert Choir", number: "50", title: "Concert Choir" },
  { query: "Drawing I", number: "112", title: "Drawing for Non-Art Majors" },
  {
    query: "Theatre 120",
    number: "120",
    title: "Introduction to Theatre and Dramatic Literature",
  },
  {
    query: "Experiencing Theatre",
    number: "100",
    title: "Experiencing Theatre",
  },
  {
    query: "Intro to Media Production",
    number: "355",
    title: "Introduction to Media Production",
  },
  {
    query: "Contemporary Hollywood Cinema",
    number: "552",
    title: "Contemporary Hollywood Cinema",
  },
  { query: "Biology of Viruses", number: "575", title: "Biology of Viruses" },
  {
    query: "Videogames & Learning",
    number: "277",
    title: "Videogames & Learning",
  },
  {
    query: "Rhetoric of Campaigns and Revolutions",
    number: "372",
    title: "Rhetoric of Campaigns and Revolutions",
  },
  {
    query: "Television Industries",
    number: "351",
    title: "Television Industries",
  },
  {
    query: "World Regions in Global Context",
    number: "340",
    title: "World Regions in Global Context",
  },
  { query: "Statics", number: "201", title: "Statics" },
  { query: "Thermodynamics", number: "361", title: "Thermodynamics" },
  {
    query: "Polymer Processing",
    number: "310",
    title: "Manufacturing: Polymer Processing and Engineering",
  },
  {
    query: "Global Change: Atmospheric Issues",
    number: "171",
    title: "Global Change: Atmospheric Issues and Problems",
  },
  { query: "Scand St 101", number: "101", title: "First Semester Norwegian" },
  {
    query: "Forests of the World",
    number: "100",
    title: "Forests of the World",
  },
  {
    query: "Principles of Wildlife Ecology",
    number: "318",
    title: "Principles of Wildlife Ecology",
  },
  {
    query: "Entomology",
    number: "201",
    title: "Insects and Human Culture-A Survey Course in Entomology",
  },
  { query: "Physics in the Arts", number: "109", title: "Physics in the Arts" },
  { query: "Genetics 466", number: "466", title: "Principles of Genetics" },
  {
    query: "Kinesiology 119",
    number: "119",
    title: "Introduction to Kinesiology",
  },
  { query: "How People Learn", number: "301", title: "How People Learn" },
];

/** The queries alone, in order, for the search box. */
export const searchExamples: readonly string[] = searchExampleCourses.map(
  (e) => e.query,
);
