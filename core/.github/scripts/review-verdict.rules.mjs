import {
  APPROVED_MARKER,
  APPROVED_MESSAGE,
  CHANGES_REQUESTED_MARKER,
  CHANGES_REQUESTED_MESSAGE,
  NO_VERDICT_MESSAGE,
  REPORT_HEADER_PREFIX,
} from './review-verdict.constants.mjs';

/** Reads the verdict from the first non-empty line of a review report. Fails closed. */
export function readVerdict(report) {
  const headerLine = report
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '');

  if (!headerLine?.startsWith(REPORT_HEADER_PREFIX)) return { approved: false, message: NO_VERDICT_MESSAGE };
  // Checked first so a header carrying both markers fails closed
  if (headerLine.includes(CHANGES_REQUESTED_MARKER))
    return { approved: false, message: CHANGES_REQUESTED_MESSAGE };
  if (!headerLine.includes(APPROVED_MARKER)) return { approved: false, message: NO_VERDICT_MESSAGE };
  return { approved: true, message: APPROVED_MESSAGE };
}
