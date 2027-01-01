import { initial, type State } from "../domain/model.ts";
import { validate } from "./sqliteStore.ts";
import { StorageConflict } from "./storageError.ts";

const key = "workleft-v1";
let lastRead: string | null | undefined;

export function load(): State {
  lastRead = undefined;
  const raw = localStorage.getItem(key);
  const state: State = raw === null ? initial : JSON.parse(raw);
  validate(state);
  lastRead = raw;
  return state;
}

export function save(s: State, _verifyRestore = false) {
  validate(s);
  const next = JSON.stringify(s);
  if (lastRead === undefined || localStorage.getItem(key) !== lastRead)
    throw new StorageConflict();
  localStorage.setItem(key, next);
  lastRead = next;
}
