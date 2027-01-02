import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newFocusTimer, parseFocusTimer, pauseTimer, secondsLeft, startTimer } from './focusTimer';

test('time left follows the clock, not the number of ticks', () => {
  const t = startTimer(newFocusTimer(1500), 0);
  assert.equal(secondsLeft(t, 0), 1500);
  assert.equal(secondsLeft(t, 600_000), 900);
  assert.equal(secondsLeft(t, 9_999_999), 0);
});

test('pausing keeps the time left and starting continues from it', () => {
  const paused = pauseTimer(startTimer(newFocusTimer(1500), 0), 60_000);
  assert.equal(secondsLeft(paused, 5_000_000), 1440);
  assert.equal(secondsLeft(startTimer(paused, 5_000_000), 5_010_000), 1430);
});

test('starting twice does not extend the session, and a finished timer starts afresh', () => {
  const t = startTimer(newFocusTimer(60), 0);
  assert.equal(startTimer(t, 30_000).endsAt, 60_000);
  assert.equal(startTimer({ ...t, endsAt: null, remaining: 0 }, 0).endsAt, 60_000);
});

test('a stored timer survives a reload; damaged data gives a fresh timer', () => {
  const t = startTimer(newFocusTimer(2700, 'task'), 1000);
  assert.deepEqual(parseFocusTimer(JSON.stringify(t)), t);
  for (const bad of [null, '', '{}', '{"duration":-5,"remaining":1,"endsAt":null}', '{"duration":60,"remaining":90,"endsAt":null}', '{"duration":60,"remaining":60,"endsAt":"x"}']) {
    assert.deepEqual(parseFocusTimer(bad), newFocusTimer());
  }
});
