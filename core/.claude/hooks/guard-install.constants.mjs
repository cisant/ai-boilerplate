// The one install that runs without a prompt (contract §3.2, "Permissões"): it only installs what the
// lockfile already has. Everything else asks, by this list of what passes, not by one of what does not.
export const SAFE_INSTALL_ARGS = ['install', '--frozen-lockfile'];

export const INSTALL_SUBCOMMANDS = ['install', 'i', 'install-test', 'it'];

// Another folder is another lockfile and other scripts, as with `pnpm --dir`
export const DIRECTORY_CHANGERS = ['cd', 'pushd', 'popd'];

// An install that splitShell does not open: `sh -c`, eval, xargs and `$(pnpm ...)`. Text that only cites
// the command, as in the body of a pull request, does not match.
export const HIDDEN_INSTALL =
  /(?:\b(?:ba|z|da)?sh\s+-c\b[^\n]*|\beval\b[^\n]*|\bxargs\b[^\n]*|\$\(\s*)\bpnpm\b[^\n;&|]*\s(?:install|i|install-test|it)\b/;
