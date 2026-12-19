import { expect, it } from 'vitest';
import { initialPair, matchingScope, difference } from '@/view/compare';

it('prefers matching reports and orders older runs first', () => {
  const run = {url:'https://test.example/',questions:['A','b']};
  const older = {url:'https://test.example/#top',questions:['B','a']};
  const changed = {...run,questions:['A']};
  expect(initialPair([changed, run, older])).toEqual([2,1]);
  expect(matchingScope(run, changed)).toBe(false);
  expect(matchingScope(run, {...run,url:run.url+'docs'})).toBe(false);
  expect(initialPair([changed,run])).toEqual([1,0]);
});

it('distinguishes zero scores from missing checks', () => {
  expect(difference(null,80)).toBe('—');
  expect(difference(0,80)).toBe('+80');
  expect(difference(80,0)).toBe('-80');
  expect(difference(0,0)).toBe('0');
});
