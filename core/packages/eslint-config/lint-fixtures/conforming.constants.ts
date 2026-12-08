import type { Status } from './conforming.types';

export const DEFAULT_STATUS: Status = 'open';
export const STATUS_LABELS = { open: 'Aberto', closed: 'Fechado' } as const satisfies Record<Status, string>;
