import { openDatabaseSync } from "expo-sqlite";
import type { State } from "../domain/model";
import { openStore } from "./sqliteStore";

let store: ReturnType<typeof openStore> | undefined;
let connection: ReturnType<typeof openDatabaseSync> | undefined;

export function load(): State {
  // Called at startup, explicit recovery and recovery export only.
  const db = connection ?? openDatabaseSync("workleft.db");
  try {
    store = openStore(db);
    connection = db;
    return store.load();
  } catch (error) {
    store = undefined;
    connection = undefined;
    try { db.closeSync(); } catch { /* Preserve the original failure. */ }
    throw error;
  }
}

export function save(s: State, verifyRestore = false) {
  if (!store) throw new Error("저장소가 열리지 않았습니다.");
  store.save(s, verifyRestore);
}
