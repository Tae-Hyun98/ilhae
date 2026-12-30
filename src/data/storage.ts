import { openDatabaseSync } from "expo-sqlite";
import { initial, type State } from "../domain/model";
let db: ReturnType<typeof openDatabaseSync>;
export function load(): State {
  db = openDatabaseSync("workleft.db");
  db.execSync(
    "CREATE TABLE IF NOT EXISTS data (id INTEGER PRIMARY KEY, body TEXT NOT NULL)",
  );
  const r = db.getFirstSync<{ body: string }>(
    "SELECT body FROM data WHERE id=1",
  );
  return r ? JSON.parse(r.body) : initial;
}
export function save(s: State) {
  db.runSync(
    "INSERT OR REPLACE INTO data(id,body) VALUES(1,?)",
    JSON.stringify(s),
  );
}
