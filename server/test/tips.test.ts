import { expect, it } from 'vitest';
import { skills } from '../src/config/skills.ts';
import { tips } from '../src/config/tips.ts';

it('has one tip for every skill', () => {
  expect(Object.keys(tips).sort()).toEqual(skills.map(({ name }) => name).sort());
});
