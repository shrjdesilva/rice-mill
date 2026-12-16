import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import {
  LocalSqliteQueue,
  SerialFrameBuffer,
  encodeFrameToHex,
} from './connector.mjs';

test('SerialFrameBuffer handles fragmented RS232 chunks and emits raw text + hex', () => {
  const buf = new SerialFrameBuffer();
  const part1 = buf.pushChunk(Buffer.from('ST,GS,+00', 'ascii'));
  assert.equal(part1.length, 0);

  const part2 = buf.pushChunk(Buffer.from('4500kg\r\n', 'ascii'));
  assert.equal(part2.length, 1);
  assert.equal(part2[0].rawText, 'ST,GS,+004500kg');
  assert.equal(part2[0].rawHex, encodeFrameToHex('ST,GS,+004500kg'));
});

test('LocalSqliteQueue persists offline frames safely and marks synced without discarding failed events', () => {
  const dbFile = join(tmpdir(), `xk315a-test-${Date.now()}.sqlite`);
  const queue = new LocalSqliteQueue(dbFile);

  const key = queue.enqueue('ST,GS,+005000kg', '53542c47532c2b3030353030306b67', 'KNOWN_TEST_LOAD');
  assert.ok(key.length >= 16);

  const pending = queue.getPending(10);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].sample_label, 'KNOWN_TEST_LOAD');

  queue.markFailed(pending[0].id, 'Network timeout');
  const afterFail = queue.getPending(10);
  assert.equal(afterFail.length, 1);
  assert.equal(afterFail[0].retry_count, 1);

  queue.markSynced(pending[0].id);
  const afterSync = queue.getPending(10);
  assert.equal(afterSync.length, 0);

  queue.db.close();
  rmSync(dbFile, { force: true });
});
