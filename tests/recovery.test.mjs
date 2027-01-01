import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { initial } from "../src/domain/model.ts";
import { openStore } from "../src/data/sqliteStore.ts";
import { StorageConflict, saveMessage } from "../src/data/storageError.ts";
import { load, save } from "../src/data/storage.web.ts";

function adapter(sql) {
  return {
    execSync: query => sql.exec(query),
    runSync: (query, ...params) => sql.prepare(query).run(...params),
    getAllSync: query => sql.prepare(query).all(),
  };
}
test("동일 파일의 다른 연결이 변경한 급여를 오래된 화면에서 덮어쓰지 않는다", t => {
  const dir = mkdtempSync(join(tmpdir(), "workleft-conflict-"));
  const path = join(dir, "test.db");
  const a = new DatabaseSync(path), b = new DatabaseSync(path);
  t.after(() => { a.close(); b.close(); rmSync(dir, {recursive:true}); });
  const first = openStore(adapter(a)), second = openStore(adapter(b));
  const old = first.load();
  second.save({...second.load(), salary:4000000});
  assert.throws(() => first.save(initial), StorageConflict);
  assert.equal(first.load(), old);
  const fresh = openStore(adapter(a));
  assert.equal(fresh.load().salary,4000000);
  fresh.save({...fresh.load(), theme:"blue"});
  assert.equal(openStore(adapter(b)).load().theme,"blue");
});
test("잘못된 플래그, 누락된 원본 행과 무결성 오류는 초기화하지 않는다", t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const api = adapter(db);
  db.exec("CREATE TABLE data(id INTEGER PRIMARY KEY, body TEXT)");
  assert.throws(() => openStore(api));
  assert.equal(db.prepare("PRAGMA user_version").get().user_version,0);
  db.prepare("INSERT INTO data VALUES (1, ?)").run(JSON.stringify(initial));
  openStore(api);
  assert.throws(() => openStore({...api, getAllSync(q) {
    return q.includes("quick_check") ? [{quick_check:"error"}] : api.getAllSync(q);
  }}));
  db.exec("UPDATE user_settings SET onboarding=2");
  assert.throws(() => openStore(api));
  assert.equal(db.prepare("SELECT onboarding FROM user_settings").get().onboarding,2);
});
test("COMMIT 실패 시 이전 상태와 입력을 유지하고 재시도한다", t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const api = adapter(db);
  const store = openStore(api);
  const old = store.load(), next = {...old, salary: 4100000};
  const exec = api.execSync;
  api.execSync = q => { if(q==="COMMIT") throw Error("SQLITE_FULL"); exec(q); };
  assert.throws(() => store.save(next), /SQLITE_FULL/);
  assert.equal(store.load(),old);
  api.execSync=exec;
  assert.equal(openStore(api).load().salary,old.salary);
  store.save(next);
  assert.equal(openStore(api).load().salary,4100000);
});
test("웹 손상 기록은 첫 실행으로 대체하지 않으며 다시 읽기 전 쓰기 차단", () => {
  let data = null;
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:()=>data, setItem:(_,value)=>{data=value;},
  }});
  assert.equal(load(),initial);
  for(const raw of ["", "null", "{", "{}", JSON.stringify({...initial, salary:-1})]){
    data=raw;
    assert.throws(load);
    assert.throws(()=>save(initial),StorageConflict);
    assert.equal(data,raw);
  }
  data=JSON.stringify(initial);
  assert.deepEqual(load(),initial);
  data=JSON.stringify({...initial,theme:"plum"});
  assert.throws(()=>save(initial),StorageConflict);
  assert.equal(load().theme,"plum");
  save({...initial,theme:"blue"});
  assert.equal(load().theme,"blue");
});
test("저장 오류 안내에 내부 오류문과 사용자 정보가 노출되지 않는다", () => {
  assert.match(saveMessage(Error("SQLITE_FULL")),/부족/);
  assert.match(saveMessage(Error("SQLITE_BUSY")),/사용 중/);
  assert.match(saveMessage(new StorageConflict()),/다시 열어/);
  assert.doesNotMatch(saveMessage(Error("급여 4100000")),/4100000/);
});
