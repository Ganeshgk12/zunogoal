import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPushServiceUrl } from './pushServices';
import { LIMITS, takeSlot } from './rateLimit';
import { ownsPath } from './storage';

test('real push services are accepted', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/abc:def',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
    'https://web.push.apple.com/abc',
  ]) assert.equal(isPushServiceUrl(url), true, url);
});

test('any other push address is refused', () => {
  for (const url of [
    'http://fcm.googleapis.com/fcm/send/abc', 'https://169.254.169.254/latest/meta-data', 'https://localhost/x',
    'https://fcm.googleapis.com.evil.test/x', 'https://evilnotify.windows.com.test/', 'https://fcm.googleapis.com:8443/x',
    'https://user@fcm.googleapis.com/x', 'https://evil.test/?fcm.googleapis.com', 'not a url', '',
  ]) assert.equal(isPushServiceUrl(url), false, url);
});

test('a user is limited per action and the limit lifts after an hour', () => {
  for (let i = 0; i < LIMITS.tone; i++) assert.equal(takeSlot('tone', 'a', 1000), 0);
  assert.equal(takeSlot('tone', 'a', 1000), 3600);
  assert.equal(takeSlot('tone', 'b', 1000), 0);
  assert.equal(takeSlot('invite', 'a', 1000), 0);
  assert.equal(takeSlot('tone', 'a', 1000 + 3_600_000), 0);
});

test('files belong to the user named in the first folder', () => {
  assert.equal(ownsPath('me', 'me/task.mp3'), true);
  for (const path of ['other/task.mp3', 'me/../other/task.mp3', 'me', '', null]) assert.equal(ownsPath('me', path), false);
});
