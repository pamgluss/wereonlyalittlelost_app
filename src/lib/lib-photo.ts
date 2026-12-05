import * as SQLite from "expo-sqlite";
import { getDb } from "./db";

export type ImageMetadata = {
  path: string; // /images/trip/filename.png
  uri: string; // local filepath
  remote_url?: string; // r2 destination
  width: number;
  height: number;
  caption: string;
};

export type Photo = {
  id: number;
  entry_id: number;
  local_uri: string | null;
  remote_url: string | null;
  caption: string | null;
  position: number;
  created_at: number;
};

export type InputPhoto = {
  entry_id: number;
  local_uri: string | null;
  remote_url?: string | null;
  caption?: string | null;
  position?: number;
};

// Photo helpers
export async function getLastUploadedPhotos(limit: string): Promise<Photo[]> {
  const db = await getDb();
  return db.getAllAsync<Photo>(
    "SELECT * FROM photos ORDER BY position, id LIMIT ?",
    limit,
  );
}

export async function listPhotosByEntryId(entryId: number): Promise<Photo[]> {
  const db = await getDb();
  return db.getAllAsync<Photo>(
    "SELECT * FROM photos WHERE entry_id = ? ORDER BY position, id",
    entryId,
  );
}

export async function addPhoto(input: InputPhoto): Promise<Photo> {
  const db = await getDb();
  const now = Date.now();
  const result = await db.runAsync(
    "INSERT INTO photos (entry_id, local_uri, remote_url, caption, position, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    input.entry_id,
    input.local_uri,
    input.remote_url ?? null,
    input.caption ?? null,
    input.position ?? 0,
    now,
  );
  return {
    id: result.lastInsertRowId,
    entry_id: input.entry_id,
    local_uri: input.local_uri,
    remote_url: input.remote_url ?? null,
    caption: input.caption ?? null,
    position: input.position ?? 0,
    created_at: now,
  };
}

export async function updatePhoto(
  id: number,
  patch: {
    local_uri?: string | null;
    remote_url?: string | null;
    caption?: string | null;
    position?: number;
  },
): Promise<void> {
  const db = await getDb();
  const sets: string[] = [];
  const params: SQLite.SQLiteBindValue[] = [];
  if (patch.local_uri !== undefined) {
    sets.push("local_uri = ?");
    params.push(patch.local_uri);
  }
  if (patch.remote_url !== undefined) {
    sets.push("remote_url = ?");
    params.push(patch.remote_url);
  }
  if (patch.caption !== undefined) {
    sets.push("caption = ?");
    params.push(patch.caption);
  }
  if (patch.position !== undefined) {
    sets.push("position = ?");
    params.push(patch.position);
  }
  if (sets.length === 0) return;
  params.push(id);
  await db.runAsync(
    `UPDATE photos SET ${sets.join(", ")} WHERE id = ?`,
    ...params,
  );
}

export async function deletePhoto(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM photos WHERE id = ?", id);
}
