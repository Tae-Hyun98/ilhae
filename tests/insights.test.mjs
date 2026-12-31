import test from 'node:test'
import assert from 'node:assert/strict'
import {buy,labor,minutesText,week} from '../src/domain/insights.ts'
import {initial,logFor,calculate,offset} from '../src/domain/model.ts'
const day="2026-12-28",s={...initial,rate:"hourly",salary:18000,base:[3000,4500,10500,0]},l=logFor(s,day)
test("간식 6천원은 20분, 기록 전 원본 유지",()=>{
 assert.equal(minutesText(labor(l,6000)),"20분")
 const next=buy(l,"간식",6000,false)
 assert.equal(calculate(l,50400).net,54000)
 assert.equal(calculate(next,50400).net,48000)
 assert.equal(calculate(next,50400).end,120000)
})
test("기존 비용 교체 및 추가",()=>{
 assert.equal(buy(l,"커피",6000,true).costs[1],6000)
 assert.equal(buy(l,"커피",6000,false).costs[1],10500)
 assert.equal(buy({...l,done:true},"",500,false).done,false)
 assert.throws(()=>buy(l,"",0,false))
})
test("새해를 걸친 월~일 5일 결산",()=>{
 const logs=Object.fromEntries(Array.from({length:5},(_,i)=>[offset(day,i),{...(i===4?buy(l,"간식",6000,false):l),done:true}]))
 const r=week({...s,logs},"2027-01-03")
 assert.equal(r.start,day);assert.equal(r.net,624000);assert.equal(r.count,5);assert.equal(r.time,320);assert.equal(r.items[0].name,"점심")
 assert.equal(week({...s,logs},"2027-01-04").cost,0)
})
test("휴무와 미결산 제외, 저장 시점 단가로 합산",()=>{
 const logs={[day]:{...l,done:true},[offset(day,1)]:{...l,salary:36000,done:true},[offset(day,2)]:l,[offset(day,3)]:{...l,done:true}}
 const r=week({...s,logs,schedule:{[offset(day,3)]:false}},day)
 assert.equal(r.count,2);assert.equal(r.time,90)
})
test("합계 계산 후 한 번만 올림",()=>assert.equal(minutesText(labor(l,10)*2),"1분"))
