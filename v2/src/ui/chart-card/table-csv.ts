/** One table cell: its text, and the source URLs it links, if any. */
export interface CsvCell {
  readonly text: string;
  readonly links: readonly string[];
}

/** A chart's semantic table, read from the page. */
export interface CsvTable {
  readonly head: readonly string[];
  readonly rows: readonly (readonly CsvCell[])[];
}

/** Label and value rows that say what the numbers are and where from. */
export interface CsvProvenance {
  readonly rows: readonly (readonly [string, string])[];
}

function escapeCsv(value: string): string {
  const cleaned = value.trim();
  return /[",\r\n]/.test(cleaned)
    ? `"${cleaned.replaceAll('"', '""')}"`
    : cleaned;
}

function line(cells: readonly string[]): string {
  return cells.map(escapeCsv).join(",");
}

/**
 * A chart table as CSV that keeps its citations: a cell that links Registrar
 * sources holds their URLs, and the file ends with the chart's scope, page
 * and source so a number copied elsewhere can be traced back.
 */
export function tableCsv(table: CsvTable, provenance: CsvProvenance): string {
  const lines = [
    ...(table.head.length > 0 ? [line(table.head)] : []),
    ...table.rows.map((row) =>
      line(
        row.map((cell) =>
          cell.links.length > 0 ? cell.links.join(" ") : cell.text,
        ),
      ),
    ),
  ];
  if (provenance.rows.length > 0) {
    lines.push("", ...provenance.rows.map((row) => line(row)));
  }
  return `${lines.join("\r\n")}\r\n`;
}
