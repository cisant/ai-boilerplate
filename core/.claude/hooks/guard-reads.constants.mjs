// What separates a read from the form of the same command that writes or runs a program
// (contract §3.2, "Permissões").

// `(gh`, `{ gh`, `<(gh`, `!gh`: what the shell lets sit against the program name
export const SHELL_GROUPING = /^[<>(){}!]+/;
// Built by the shell at run time, so it cannot be read here: a variable, a substitution, `{a,b}`
export const BUILT_BY_SHELL = /[$`{]/;
// Inside double quotes the shell still expands these two
export const BUILT_BY_SHELL_IN_QUOTES = /[$`]/;
// Outside quotes, a glob can also turn one word into several
export const EXPANDED_UNQUOTED = /[$`{*]/;

// git flags before the subcommand whose next word is a value
export const GIT_FLAGS_WITH_VALUE = [
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--config-env',
  '--super-prefix',
];
// Configuration for this run only (core.sshCommand, for example), or another folder of git programs
export const FETCH_CONFIG_FLAG = /^(-c$|--config-env|--exec-path)/;
// git accepts any unambiguous abbreviation of --upload-pack, and --upl is the shortest
export const FETCH_PROGRAM_OPTION = '--upl';
// `ext::<command>` and any other `<helper>::<address>` run a program as the remote
export const FETCH_TRANSPORT_HELPER = '::';
// The same forms inside a subshell or `sh -c`, which splitShell does not open. A text that only
// mentions `git fetch` does not match.
export const HIDDEN_FETCH_PROGRAM =
  /\bgit\b(?=[^\n;&|]*\bfetch\b)[^\n;&|]*(--upl|::|\s-c\s|--config-env|--exec-path)/;

export const HIDDEN_GH_API = /\bgh\s+api\b/;
export const GH_API_READ_METHOD = 'GET';
export const GH_API_METHOD_FLAGS = ['-X', '--method'];
export const GH_API_BOOLEAN_FLAGS = /^(-i+|--include|--paginate|--slurp|--silent|--verbose)$/;
export const GH_API_VALUE_FLAGS = [...GH_API_METHOD_FLAGS, '-q', '--jq', '-t', '--template', '--cache'];
// A short flag with a value, alone or after -i in the same word: -XGET, -X=GET, -iX
export const GH_API_SHORT_FLAG = /^-i*([A-Za-z])([\s\S]*)$/;
// A path of the GitHub API: no scheme, no shell syntax, and only gh's own placeholders in braces
export const GH_API_PATH = /^(?!.*:\/\/)(?:[\w./%@:+=?&,-]|\{(?:owner|repo|branch)\})+$/;
export const GRAPHQL_PATH = /^\/*graphql\/*(\?|$)/;
// `repos/../graphql` resolves to another path; `main...feat/x`, of a comparison, does not
export const RELATIVE_PATH_STEP = /(^|\/)\.{1,2}(\/|\?|$)/;
export const DISCARDED_OUTPUT = /^\d*>\/dev\/null$/;
// splitShell ends the segment at the `&` of `2>&1`, and leaves `2>` as its last word
export const REDIRECT_CUT_AT_AMPERSAND = /^\d*>$/;
