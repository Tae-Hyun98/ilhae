import { DatabaseSync } from "node:sqlite";
import { initial, logFor, offset } from "../src/domain/model.ts";
import * as insights from "../src/domain/insights.ts";
import { openStore } from "../src/data/sqliteStore.ts";

function median(fn, count = 15) {
  fn(); fn();
  const times = Array.from({length: count}, () => {
    const start = performance.now();
    fn();
    return performance.now() - start;
  });
  return +times.sort((a,b) => a-b)[Math.floor(count/2)].toFixed(3);
}

const recent = insights.recentAmounts ?? (logs =>
  [...new Set(Object.keys(logs).sort().reverse()
    .flatMap(k => logs[k].costs.filter(x => x > 0)))].slice(0,3));
const day = "2026-12-30";
for (const days of [365,1825,3650]) {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: q => sql.exec(q),
    runSync: (q,...args) => sql.prepare(q).run(...args),
    getAllSync: (q,...args) => sql.prepare(q).all(...args),
  };
  const store = openStore(db);
  const state = {...initial, onboarding:false, schedule:{}, logs:{}};
  for (let i=0; i<days; i++) {
    const k = offset(day,-i);
    state.schedule[k] = true;
    state.logs[k] = {...logFor(state,k), done:true, costs:[3000,4500,10000+i%10,0]};
  }
  store.save(state,true);
  console.log(JSON.stringify({
    days, open:median(()=>openStore(db),5),
    theme:median(()=>{
      const s = store.load();
      store.save({...s,theme:s.theme==="blue"?"mint":"blue"});
    }),
    edit:median(()=>{
      const s = store.load(), log = s.logs[day];
      store.save({...s,logs:{...s.logs,[day]:{...log,done:!log.done}}});
    }),
    recent:median(()=>recent(state.logs)),
    week:median(()=>insights.week(state,day)),
    month:median(()=>insights.month(state,day)),
  }));
  sql.close();
}
