import { Status } from './conforming.types';

export function isOpen(status: Status) {
  return status === 'open';
}
