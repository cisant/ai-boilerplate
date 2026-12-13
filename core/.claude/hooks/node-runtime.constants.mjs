// Where each Node version manager keeps its installs, relative to its root folder. The root comes
// from the manager's own variable when set, else from the first default under the home folder.
export const NODE_MANAGERS = [
  {
    name: 'nvm',
    rootEnv: 'NVM_DIR',
    defaultRoots: ['.nvm'],
    versionsDir: 'versions/node',
    binDir: 'bin',
    install: (wanted) => `nvm install ${wanted}`,
  },
  {
    name: 'fnm',
    rootEnv: 'FNM_DIR',
    defaultRoots: ['.local/share/fnm', 'Library/Application Support/fnm', '.fnm'],
    versionsDir: 'node-versions',
    binDir: 'installation/bin',
    install: (wanted) => `fnm install ${wanted}`,
  },
  {
    name: 'volta',
    rootEnv: 'VOLTA_HOME',
    defaultRoots: ['.volta'],
    versionsDir: 'tools/image/node',
    binDir: 'bin',
    install: (wanted) => `volta install node@${wanted}`,
  },
  {
    name: 'mise',
    rootEnv: 'MISE_DATA_DIR',
    defaultRoots: ['.local/share/mise'],
    versionsDir: 'installs/node',
    binDir: 'bin',
    install: (wanted) => `mise install node@${wanted}`,
  },
  {
    name: 'asdf',
    rootEnv: 'ASDF_DATA_DIR',
    defaultRoots: ['.asdf'],
    versionsDir: 'installs/nodejs',
    binDir: 'bin',
    install: (wanted) => `asdf install nodejs latest:${wanted}`,
  },
];

export const NODE_DOWNLOAD_URL = 'https://nodejs.org/en/download';

export const NODE_MESSAGES = {
  switched: ({ version, bin, active }) =>
    `Node ${version} (${bin}) posto à frente do PATH desta sessão: o ativo era o ${active}, fora do que o .nvmrc e o engines pedem. Os comandos seguem sem prefixo (pnpm verify).`,
  noEnvFile: ({ version, bin }) =>
    `Esta versão do Claude Code não passou o CLAUDE_ENV_FILE ao hook: o Node não foi trocado. Peça ao dev para abrir o claude num shell com o Node ${version} (${bin}) no PATH.`,
  missing: ({ wanted, active, hint }) =>
    `Nenhum Node instalado atende ao projeto (.nvmrc e engines: ${wanted}); o ativo é o ${active}. Pare e peça ao dev para instalar: ${hint}. Não instale sozinho. No /next é parada de ambiente (next.md, "Parar").`,
  noManager: (wanted) =>
    `instale um gerenciador de versões (nvm, fnm, volta, mise ou asdf) e nele o Node ${wanted}, ou o Node ${wanted} de ${NODE_DOWNLOAD_URL}`,
};
