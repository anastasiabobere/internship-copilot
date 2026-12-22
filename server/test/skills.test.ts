import { describe, expect, it } from 'vitest';
import { skills } from '../src/config/skills.ts';
import { matchScore } from '../src/score.ts';
import { findSkills } from '../src/skills.ts';

describe('findSkills', () => {
  it.each([
    ['JS', ['JavaScript']],
    ['javascript', ['JavaScript']],
    ['Java', ['Java']],
    ['C++', ['C++']],
    ['C#', ['C#']],
    ['Node.js / TypeScript', ['TypeScript', 'Node.js']],
    ['SQL-Kenntnisse', ['SQL']],
    ['Golang', ['Go']],
    ['K8s', ['Kubernetes']],
    ['R&D team', []],
    ['go the extra mile and excel', []],
    ['PostgreSQL', ['PostgreSQL']],
  ])('"%s"', (text, expected) => expect(findSkills(text)).toEqual(expected));

  it('finds every skill by its own name, and no name is listed twice', () => {
    for (const { name } of skills) expect(findSkills(name)).toContain(name);
    expect(new Set(skills.map(({ name }) => name)).size).toBe(skills.length);
  });
});

describe('matchScore', () => {
  it.each([
    [['Python', 'Git'], ['Python', 'Git'], 100],
    [['Python', 'Git'], ['Python', 'Git', 'Qiskit'], 67],
    [['Python'], ['Python', 'Git', 'Qiskit'], 33],
    [[], ['Python'], 0],
    [['Python', 'Python'], ['Python', 'Python', 'Git'], 50],
  ])('user %j, ad %j: %d', (user, ad, score) => expect(matchScore(user, ad)).toBe(score));

  it('is null when the ad lists no skills', () => {
    expect(matchScore(['Python'], [])).toBeNull();
    expect(matchScore([], [])).toBeNull();
  });
});
