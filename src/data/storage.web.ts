import { initial, type State } from "../domain/model";
export function load(): State {
  return JSON.parse(localStorage.getItem("workleft-v1") || "null") ?? initial;
}
export function save(s: State, _verifyRestore = false) {
  localStorage.setItem("workleft-v1", JSON.stringify(s));
}
