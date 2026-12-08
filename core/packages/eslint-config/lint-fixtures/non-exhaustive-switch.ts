import type { Status } from './conforming.types';

export function describe(status: Status) {
  switch (status) {
    case 'open':
      return 'aberto';
  }
  return 'desconhecido';
}
