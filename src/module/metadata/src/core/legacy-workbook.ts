import { isOle } from "@timestate/module-private-files";

type LegacyValue = string | number | boolean | null;
type LegacySheet = { name: string; rows: { row: number; values: LegacyValue[] }[] };
type LegacyResult =
  | { state: "completed"; sheets: LegacySheet[] }
  | { state: "failed" | "blocked"; reasonCode: string };

const maxBytes = 10 * 1024 * 1024;
const maxRows = 100_000;
const maxCells = 1_000_000;

// BIFF8 values come from stored cells; formulas, macros and external references are not executed.
export async function parseLegacyWorkbook(bytes: Uint8Array): Promise<LegacyResult> {
  if (bytes.byteLength > maxBytes) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
  if (!isOle(bytes)) return { state: "failed", reasonCode: "WORKBOOK_PARSE_FAILED" };
  try {
    const { read } = await import("xlsx");
    const workbook = read(bytes, {
      type: "array",
      dense: true,
      bookVBA: false,
      cellFormula: false,
      cellHTML: false,
      cellText: false,
      cellDates: true,
    });
    if (workbook.SheetNames.length > 100) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
    let rowsTotal = 0;
    let cellsTotal = 0;
    let textTotal = 0;
    const sheets: LegacySheet[] = [];
    for (const name of workbook.SheetNames) {
      const data = workbook.Sheets[name]?.["!data"];
      if (!data) continue;
      rowsTotal += data.length;
      if (data.length > 65_536 || rowsTotal > maxRows)
        return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
      const rows: LegacySheet["rows"] = [];
      for (const [index, cells] of data.entries()) {
        if (!cells) continue;
        cellsTotal += cells.length;
        if (cells.length > 256 || cellsTotal > maxCells)
          return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
        const values = Array.from(cells, (cell): LegacyValue => {
          const value = cell?.v;
          if (cell?.t === "e") return cell.w ?? `Excel error ${String(value)}`;
          if (value instanceof Date)
            return Number.isFinite(value.getTime()) ? value.toISOString() : null;
          return typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
            ? value
            : null;
        });
        if (values.every((value) => value === null || value === "")) continue;
        textTotal += JSON.stringify(values).length;
        if (textTotal > 1_600_000) return { state: "blocked", reasonCode: "DOCUMENT_LIMIT" };
        rows.push({ row: index + 1, values });
      }
      sheets.push({ name, rows });
    }
    return { state: "completed", sheets };
  } catch (error) {
    if (error instanceof Error && /password|encrypt/i.test(error.message))
      return { state: "blocked", reasonCode: "POSSIBLY_ENCRYPTED_WORKBOOK" };
    return { state: "failed", reasonCode: "WORKBOOK_PARSE_FAILED" };
  }
}
