import type { SourceAdapter } from '../types.ts';
import { arbeitnow } from './arbeitnow.ts';
import { ashby } from './ashby.ts';
import { greenhouse } from './greenhouse.ts';
import { lever } from './lever.ts';

export const sources: SourceAdapter[] = [greenhouse, lever, ashby, arbeitnow];
