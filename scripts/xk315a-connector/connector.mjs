import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * Windows RS232 XK315A Diagnostic & Offline Queue Connector
 * ---------------------------------------------------------
 * IMPORTANT: XK315A serial wire protocol is NOT invented here.
 * This service operates in DIAGNOSTIC CAPTURE MODE by default until raw frames
 * captured from the physical COM port are verified against the device indicator.
 */

export function encodeFrameToHex(buf) {
  return Buffer.from(buf).toString('hex');
}

export class SerialFrameBuffer {
  constructor() {
    this.chunks = [];
  }

  pushChunk(chunk) {
    this.chunks.push(Buffer.from(chunk));
    const combined = Buffer.concat(this.chunks);
    const frames = [];
    let start = 0;
    for (let i = 0; i < combined.length; i++) {
      if (combined[i] === 0x0a || combined[i] === 0x0d) {
        const slice = combined.subarray(start, i);
        if (slice.length > 0) {
          frames.push({
            rawHex: encodeFrameToHex(slice),
            rawText: slice.toString('ascii'),
          });
        }
        start = i + 1;
      }
    }
    this.chunks = start < combined.length ? [combined.subarray(start)] : [];
    return frames;
  }
}

export class LocalSqliteQueue {
  constructor(dbPath) {
    const dir = dirname(resolve(dbPath));
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS queued_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_idempotency_key TEXT NOT NULL UNIQUE,
        raw_payload TEXT NOT NULL,
        raw_hex TEXT NOT NULL,
        sample_label TEXT NOT NULL,
        event_timestamp TEXT NOT NULL,
        synced INTEGER NOT NULL DEFAULT 0,
        retry_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT NULL
      );
    `);
  }

  enqueue(rawText, rawHex, sampleLabel = 'DIAGNOSTIC') {
    const ts = new Date().toISOString();
    const key = createHash('sha256')
      .update(`${ts}|${rawHex}|${Math.random()}`)
      .digest('hex')
      .slice(0, 32);

    this.db
      .prepare(
        `INSERT INTO queued_readings (event_idempotency_key, raw_payload, raw_hex, sample_label, event_timestamp)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(key, rawText, rawHex, sampleLabel, ts);
    return key;
  }

  getPending(limit = 50) {
    return this.db
      .prepare(
        `SELECT id, event_idempotency_key, raw_payload, raw_hex, sample_label, event_timestamp, retry_count
         FROM queued_readings WHERE synced = 0 ORDER BY id ASC LIMIT ?`,
      )
      .all(limit);
  }

  markSynced(id) {
    this.db.prepare(`UPDATE queued_readings SET synced = 1 WHERE id = ?`).run(id);
  }

  markFailed(id, errMsg) {
    this.db
      .prepare(`UPDATE queued_readings SET retry_count = retry_count + 1, last_error = ? WHERE id = ?`)
      .run(String(errMsg), id);
  }
}

export async function syncPendingToErp({ apiBaseUrl, jwtToken, connectorId, deviceId, queue }) {
  const pending = queue.getPending(50);
  if (pending.length === 0) return { synced: 0, duplicates_skipped: 0 };

  const resp = await fetch(`${apiBaseUrl}/api/v1/m14/offline-sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwtToken}`,
    },
    body: JSON.stringify({
      connector_id: connectorId,
      device_id: deviceId || undefined,
      events: pending.map((p) => ({
        event_idempotency_key: p.event_idempotency_key,
        local_sequence: p.id,
        raw_payload: `${p.raw_hex} (${p.raw_payload})`,
        event_timestamp: p.event_timestamp,
      })),
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    for (const p of pending) queue.markFailed(p.id, errText);
    throw new Error(`ERP sync failed (${resp.status}): ${errText}`);
  }

  for (const p of pending) queue.markSynced(p.id);
  return resp.json();
}
