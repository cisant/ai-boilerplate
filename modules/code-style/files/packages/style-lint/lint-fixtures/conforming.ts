import { DEFAULT_STATUS, STATUS_LABELS } from './conforming.constants';
import type { Status } from './conforming.types';

export function getStatusLabel(status: Status = DEFAULT_STATUS) {
  return STATUS_LABELS[status];
}

export async function loadLabel(load: () => Promise<Status>) {
  const status = await load();
  return getStatusLabel(status);
}
