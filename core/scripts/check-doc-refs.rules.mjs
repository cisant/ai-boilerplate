import { CLAUDE_IMPORT, EXTERNAL_TARGET, MARKDOWN_LINK } from './check-doc-refs.constants.mjs';

/** Local targets a markdown file points to: relative links and CLAUDE.md `@` imports, without anchors. */
export function findLocalTargets(markdown) {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  const links = [...withoutCode.matchAll(MARKDOWN_LINK)].map((match) => match[1] ?? '');
  const imports = [...markdown.matchAll(CLAUDE_IMPORT)].map((match) => match[1] ?? '');
  return [...links, ...imports]
    .filter((target) => target !== '' && !EXTERNAL_TARGET.test(target))
    .map((target) => decodeURIComponent(target.split('#')[0] ?? ''))
    .filter((target) => target !== '');
}
