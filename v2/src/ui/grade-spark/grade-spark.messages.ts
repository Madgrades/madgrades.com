export const gradeSparkMessages = {
  label: /*i18n*/ {
    id: "gradeSpark.label",
    comment:
      "A tiny bar chart of a course's grades; {grade} is a letter such as A or AB.",
    message: "Grade distribution: most common grade {grade}",
  },
  labelFew: /*i18n*/ {
    id: "gradeSpark.labelFew",
    comment:
      "As gradeSpark.label, for a course with fewer than 30 A to F grades, whose tiny chart is drawn faded because it rests on so few.",
    message:
      "Grade distribution: most common grade {grade} (only {count, plural, one {# grade} other {# grades}})",
  },
};
