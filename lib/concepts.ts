import { Section } from './types';

export const SAT_SECTIONS: Section[] = [
  {
    id: 'algebra',
    name: 'Algebra',
    emoji: '📐',
    subject: 'math',
    concepts: [
      { id: 'linear-equations', name: 'Linear Equations' },
      { id: 'linear-inequalities', name: 'Linear Inequalities' },
      { id: 'systems-of-equations', name: 'Systems of Equations' },
      { id: 'slope-and-intercepts', name: 'Slope and Intercepts' },
      { id: 'word-problems-linear', name: 'Word Problems with Linear Equations' },
    ],
  },
  {
    id: 'advanced-math',
    name: 'Advanced Math',
    emoji: '📐',
    subject: 'math',
    concepts: [
      { id: 'quadratic-equations', name: 'Quadratic Equations' },
      { id: 'polynomial-expressions', name: 'Polynomial Expressions' },
      { id: 'exponential-functions', name: 'Exponential Functions' },
      { id: 'rational-expressions', name: 'Rational Expressions' },
      { id: 'functions-and-notation', name: 'Functions and Notation' },
      { id: 'radical-equations', name: 'Radical Equations' },
    ],
  },
  {
    id: 'problem-solving-data',
    name: 'Problem Solving & Data',
    emoji: '📊',
    subject: 'math',
    concepts: [
      { id: 'ratios-and-proportions', name: 'Ratios and Proportions' },
      { id: 'percentages', name: 'Percentages' },
      { id: 'statistics-data-interpretation', name: 'Statistics and Data Interpretation' },
      { id: 'probability', name: 'Probability' },
      { id: 'scatterplots-and-trends', name: 'Scatterplots and Trends' },
      { id: 'unit-conversions', name: 'Unit Conversions' },
    ],
  },
  {
    id: 'geometry-trig',
    name: 'Geometry & Trig',
    emoji: '📐',
    subject: 'math',
    concepts: [
      { id: 'lines-and-angles', name: 'Lines and Angles' },
      { id: 'triangles', name: 'Triangles' },
      { id: 'circles', name: 'Circles' },
      { id: 'area-and-volume', name: 'Area and Volume' },
      { id: 'trigonometry', name: 'Trigonometry' },
      { id: 'coordinate-geometry', name: 'Coordinate Geometry' },
    ],
  },
  {
    id: 'information-ideas',
    name: 'Information & Ideas',
    emoji: '📖',
    subject: 'reading',
    concepts: [
      { id: 'main-idea-and-purpose', name: 'Main Idea and Purpose' },
      { id: 'supporting-details', name: 'Supporting Details' },
      { id: 'data-evidence-interpretation', name: 'Data and Evidence Interpretation' },
      { id: 'inference-questions', name: 'Inference Questions' },
    ],
  },
  {
    id: 'craft-structure',
    name: 'Craft & Structure',
    emoji: '📖',
    subject: 'reading',
    concepts: [
      { id: 'vocabulary-in-context', name: 'Vocabulary in Context' },
      { id: 'text-structure-and-purpose', name: 'Text Structure and Purpose' },
      { id: 'authors-perspective', name: "Author's Perspective" },
      { id: 'cross-text-connections', name: 'Cross Text Connections' },
    ],
  },
];

export const TOTAL_CONCEPTS = SAT_SECTIONS.reduce(
  (total, section) => total + section.concepts.length,
  0
);

export function getSectionForConcept(conceptId: string): Section | undefined {
  return SAT_SECTIONS.find((s) => s.concepts.some((c) => c.id === conceptId));
}

export function getConceptName(conceptId: string): string {
  for (const section of SAT_SECTIONS) {
    const concept = section.concepts.find((c) => c.id === conceptId);
    if (concept) return concept.name;
  }
  return conceptId;
}
