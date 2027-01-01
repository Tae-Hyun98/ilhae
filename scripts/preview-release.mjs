import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const read = name => readFileSync(new URL("../release/" + name, import.meta.url), "utf8").replace(/^\uFEFF/, "");
const op = JSON.parse(read("operator.local.json"));
const out = process.argv[2];
if (!out || !op.developerName.trim() || !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]+$/i.test(op.supportEmail)) throw Error("출력 폴더와 개발자명, 지원 이메일을 확인하세요.");
const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const name = escape(op.developerName);
const mail = '<a href="mailto:' + op.supportEmail + '">' + op.supportEmail + '</a>';
const support = read("support-ko.html")
  .replace("문의처와 개인정보처리방침은 검토 중입니다.", "개인정보처리방침은 검토 중입니다.")
  .replace("지원 이메일 · 등록 예정", "개발자 · " + name + "<br>고객지원 · " + mail);
const privacy = read("privacy-draft.html")
  .replace("운영자 [개발자 또는 사업자명]", "공개 개발자 · " + name + "<br>고객지원 · " + mail)
  .replace("개인정보 문의 [연락처 및 이메일]", "개인정보 문의 · " + escape(op.privacyContact || "[담당자 및 문의처 확정 필요]"))
  .replace("위 연락처로", "개인정보 문의처로")
  .replace("</html>", '<p><a href="support-ko.html">고객지원으로 돌아가기</a></p></html>');
mkdirSync(out,{recursive:true});
for (const [file, body] of [["support-ko.html",support],["privacy-draft.html",privacy]]) {
  if (!body.includes(mail) || !body.includes(name)) throw Error(file);
  writeFileSync(join(out,file),body);
}
