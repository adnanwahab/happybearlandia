import { expect, test } from 'bun:test';
import { citizenLifeMarkup, citizenMemoryTime } from '../world/population/citizen-life-view.js';
import { citizenMetricRows, citizenTrendSvg, formatCitizenMeasure } from '../world/citizen-lives.js';

const person = () => ({ citizenLife: {
  schemaVersion: 'citizen-life.v1', available: true,
  wants: [{ id: 'care', label: 'Reliable childcare', priority: 90, progress: .25, status: 'blocked', reason: 'No place was available.' }],
  memories: [{ id: 'm1', minute: 1490, kind: 'care-rejected', label: 'Childcare application declined', detail: 'All places were allocated.', relatedEntityId: 'care-1' }],
  learned: { careReliability: .25, careObservations: 2 },
  explanation: 'Care responsibilities take priority over a leisure plan.',
  coverage: { fromMinute: 0, toMinute: 1500, retainedMemories: 1, totalMemories: 1, capacity: 8 }
} });

test('citizen life renders recorded goals, memories, times, and reasons without mutating its input', () => {
  const value = person(), before = structuredClone(value);
  Object.freeze(value.citizenLife.memories);
  const markup = citizenLifeMarkup(value);
  expect(markup).toContain('Reliable childcare');
  expect(markup).toContain('value="0.25"');
  expect(markup).toContain('Day 1 · 00:50');
  expect(markup).toContain('All places were allocated.');
  expect(markup).toContain('Care responsibilities take priority');
  expect(value).toEqual(before);
});

test('unknown and legacy histories remain explicit, without invented remembered events', () => {
  expect(citizenLifeMarkup(null)).toContain('No citizen-life record');
  const legacy = citizenLifeMarkup({ citizenLife: { available: false, explanation: 'This checkpoint predates citizen memories.' } });
  expect(legacy).toContain('This checkpoint predates citizen memories.');
  expect(legacy).not.toContain('data-memory-kind');
  const value = person(); value.citizenLife.memories = [];
  expect(citizenLifeMarkup(value)).toContain('No experiences have been retained yet');
  expect(citizenMemoryTime(NaN)).toBe('Time unavailable');
});

test('retained data cannot inject markup or attributes into the inspector', () => {
  const value = person(), attack = '"><img src=x onerror=alert(1)>';
  Object.assign(value.citizenLife.wants[0], { id: attack, label: attack, reason: attack, status: attack });
  Object.assign(value.citizenLife.memories[0], { kind: attack, label: attack, detail: attack, relatedEntityId: attack });
  value.citizenLife.explanation = attack;
  const markup = citizenLifeMarkup(value, { headingLevel: '1 onclick=alert(1)' });
  expect(markup).not.toContain('<img');
  expect(markup).not.toContain('<h1 onclick');
  expect(markup).toContain('&lt;img');
});

test('inspector keeps bounded goals and memory records and clamps invalid progress', () => {
  const value = person();
  value.citizenLife.wants = Array.from({ length: 20 }, (_, index) => ({ id: index, label: 'Goal', progress: index ? 5 : -2 }));
  value.citizenLife.memories = Array.from({ length: 30 }, (_, minute) => ({ minute, kind: 'activity-benefit', label: `Event ${minute}` }));
  const markup = citizenLifeMarkup(value);
  expect((markup.match(/data-citizen-want=/g) ?? []).length).toBe(3);
  expect((markup.match(/data-memory-kind=/g) ?? []).length).toBe(8);
  expect(markup).toContain('value="0"');
  expect(markup).toContain('value="1"');
  expect(markup).toContain('Event 29');
  expect(markup).not.toContain('Event 20');
});

test('comparison measures preserve units, signs and unavailable values', () => {
  expect(formatCitizenMeasure(null, 'USD')).toBe('Unavailable');
  expect(formatCitizenMeasure(-25, 'USD', { signed: true })).toContain('-$25');
  const html = citizenMetricRows([{ label: 'Subsidy exposure', unit: 'USD exposure', baseline: 10, policy: 30, delta: 20 }]);
  expect(html).toContain('USD exposure');
  expect(html).toContain('+$20');
  expect(html).not.toContain('public cost');
});

test('learned activity summaries and retained coverage remain visible and escaped', () => {
  const value = person();
  value.citizenLife.learned = { careReliability: null, careObservations: 0, activityPreferences: [{ id: 'HOME', label: '<home>', value: .25 }] };
  value.citizenLife.coverage.totalMemories = 12;
  const markup = citizenLifeMarkup(value);
  expect(markup).toContain('Learned benefit: &lt;home&gt;');
  expect(markup).toContain('0.25');
  expect(markup).not.toContain('<home>');
  expect(markup).toContain('Retained 1 of 12 recorded experiences.');
  expect(markup).not.toContain('<dt>care Reliability</dt>');
});

test('chart plots recorded points with missing-data gaps and escapes metric names', () => {
  const rows = [{ day: 0, baseline: { cash: 10 }, policy: { cash: 10 } }, { day: 1, baseline: { cash: null }, policy: { cash: 20 } }, { day: 2, baseline: { cash: 11 }, policy: { cash: 30 } }];
  const markup = citizenTrendSvg(rows, { id: 'cash', label: '<script>alert(1)</script>', unit: 'USD' }, 2);
  expect(markup).toContain('role="img"');
  expect(markup).toContain('Day 2');
  expect(markup).toContain('&lt;script&gt;');
  expect(markup).not.toContain('<script>');
  expect(markup).not.toContain('NaN');
  expect(markup).not.toContain('Infinity');
  const baseline = markup.match(/<path d="([^"]*)"/)[1];
  expect((baseline.match(/M/g) ?? []).length).toBe(2);
  expect(citizenTrendSvg([{ baseline: { cash: 5 } }], { id: 'cash' })).toContain('dates are unavailable');
  expect(citizenTrendSvg([{ day: 0, baseline: {} }], { id: 'cash' })).toContain('measure is unavailable');
});
