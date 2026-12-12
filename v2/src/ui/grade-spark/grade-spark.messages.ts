export const gradeSparkMessages = {
  shares: /*i18n*/ {
    id: "gradeSpark.shares",
    comment:
      "A tiny bar chart of a course's grades; {shares} lists each letter grade's share, such as 'A 30%, AB 15%, B 25%, BC 13%, C 10%, D 4%, F 2%'.",
    message: "Grade distribution: {shares}",
  },
  labelFew: /*i18n*/ {
    id: "gradeSpark.labelFew",
    comment:
      "As gradeSpark.shares, for a course with fewer than 30 A to F grades, whose tiny chart is drawn faded because it rests on so few.",
    message:
      "Grade distribution: {shares} (only {count, plural, one {# grade} other {# grades}})",
  },
};
