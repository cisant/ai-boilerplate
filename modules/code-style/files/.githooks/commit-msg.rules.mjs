import {
  GENERATED_PREFIXES,
  HEADER_MAX_LENGTH,
  HEADER_PATTERN,
  MESSAGES,
  REFS_FOOTER,
} from './commit-msg.constants.mjs';

/** Problems with a commit message, as user-facing sentences; empty when it is valid. */
export function findCommitMessageProblems(rawMessage) {
  const message = rawMessage
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n')
    .trim();
  if (GENERATED_PREFIXES.some((prefix) => message.startsWith(prefix))) return [];

  const header = message.split('\n')[0] ?? '';
  const problems = [];
  if (!HEADER_PATTERN.test(header)) problems.push(MESSAGES.header);
  if (header.length > HEADER_MAX_LENGTH) problems.push(MESSAGES.headerLength);
  if (!REFS_FOOTER.test(message)) problems.push(MESSAGES.refs);
  return problems;
}
