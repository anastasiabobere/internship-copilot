import { expect, it } from 'vitest';
import { skills } from '../src/config/skills.ts';
import { DEFAULT_TIP, tips } from '../src/config/tips.ts';

it('has a default tip for skills outside our list', () => expect(DEFAULT_TIP).not.toBe(''));

it('has one tip for every skill', () => {
  expect(Object.keys(tips).sort()).toEqual(skills.map(({ name }) => name).sort());
});
