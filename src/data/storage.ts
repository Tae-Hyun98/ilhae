import { openDatabaseSync } from "expo-sqlite";
import type { State } from "../domain/model";
import { openStore } from "./sqliteStore";

let store: ReturnType<typeof openStore> | undefined;
export function load(): State {
  store ??= openStore(openDatabaseSync("workleft.db"));
  return store.load();
}
export function save(s: State, verifyRestore = false) {
  if (!store) throw new Error("저장소가 열리지 않았습니다.");
  store.save(s, verifyRestore);
}
