/**
 * Converts a YYYY-MM-DD date string (or arbitrary date string) into DD-MM-YYYY format
 * (e.g. "2026-12-31" -> "31-12-2026").
 */
export function formatLocalDateDDMMYYYY(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return dateStr;
}
