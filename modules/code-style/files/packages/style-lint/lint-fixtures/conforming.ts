import { DEFAULT_STATUS, STATUS_LABELS } from './conforming.constants';
import type { Status } from './conforming.types';

export function getStatusLabel(status: Status = DEFAULT_STATUS) {
  switch (status) {
    case 'open':
      return STATUS_LABELS.open;
    case 'closed':
      return STATUS_LABELS.closed;
  }
}

export async function loadLabel(load: () => Promise<Status>) {
  const status = await load();
  return getStatusLabel(status);
}
