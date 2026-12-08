import { z } from 'zod';

export const QUOTE_FILTER_SCHEMA = z.object({ status: z.string() });
