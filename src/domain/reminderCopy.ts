import type { Kind } from "./reminders.ts";

const messages = {
  start: [
    ["오늘도 통장에 출근 도장 🐾", "일단 출근비부터 챙겨 볼까요? 퇴근할 때 뭐가 남는지 보게요."],
    ["커피 한 잔, 몇 분짜리일까? ☕", "첫 모금 전에 ‘살까 말까’에 커피값을 넣어 보세요."],
    ["오늘의 미션은 무사 퇴근", "그 전에 딱 하나, 오늘 근무 일정이 맞는지 확인해 봐요."],
    ["출근비도 출근했나요?", "매일 드는 비용 중 오늘은 빠져도 될 친구가 있나 봐요."],
    ["점심 메뉴보다 어려운 문제 🍚", "오늘 점심값은 몇 분 일하면 벌 수 있을까요?"],
    ["월급으로 가는 길", "오늘은 얼마를 벌고 얼마를 쓸지 미리 가늠해 봐요."],
    ["지갑도 스트레칭 중 🤸", "오늘 쓸 돈을 가볍게 훑고 시작해 볼까요?"],
    ["오늘의 첫 회의 안건", "커피는 한 잔일까, 두 잔일까? 예상 출근비를 적어 봐요."],
    ["내 시간의 가격표 🏷️", "사고 싶던 물건 하나, 근무시간으로 바꿔 보면 어때요?"],
    ["일해서 뭐 남지?", "오늘의 답은 퇴근할 때 공개! 일단 출근비부터 확인해요."],
    ["출근 준비물 하나 더", "오늘 나를 위해 쓸 시간도 슬쩍 챙겨 가세요."],
    ["오늘도 잘 부탁해, 내 지갑 👛", "이번 달 예산은 얼마나 남았는지 보고 시작할까요?"],
  ],
  end: [
    ["퇴근! 그래서 뭐 남지? 👀", "오늘 번 돈에서 출근비를 빼 보면 답이 나와요."],
    ["지갑도 퇴근시켜 주세요", "오늘 쓴 돈을 확인하고 하루 결산을 마쳐요."],
    ["오늘의 엔딩 크레딧 🎬", "주연은 나, 조연은 출근비. 오늘의 결산을 열어 볼까요?"],
    ["커피값의 정체를 밝혀라 ☕", "오늘 쓴 돈이 근무시간으로 몇 분인지 확인해 봐요."],
    ["수고했어요. 이제 내 시간!", "하루 결산만 마치고 일 생각은 여기 두고 가요."],
    ["오늘의 숫자 맞히기 🎯", "출근비를 빼면 얼마가 남을까요? 예상하고 결산해 봐요."],
    ["퇴근 도장, 한 칸 남았어요", "오늘 놓친 지출이 없는지 보고 결산을 저장해요."],
    ["월급까지 한 걸음 더 👣", "오늘 하루 내 몫으로 얼마가 남았는지 볼까요?"],
    ["사라진 간식비를 찾아서 🍪", "깜빡한 작은 지출까지 챙기면 오늘 결산 끝!"],
    ["오늘도 한 편 끝났네요", "오늘의 출근비를 기록해 두면 주간 리포트에서 다시 볼 수 있어요."],
    ["마지막 업무는 나를 위해", "일한 시간 중 얼마를 나를 위해 남겼는지 확인해 봐요."],
    ["이제부터는 퇴근 모드 🌿", "오늘 결산은 가볍게, 남은 시간은 온전히 내 걸로!"],
  ],
} as const;

// Shuffle each calendar block independently. The seed never contains user data.
function shuffle(size: number, seed: number) {
  const order = Array.from({ length: size }, (_, i) => i);
  let state = seed >>> 0;
  for (let i = size - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function reminderCopy(day: string, kind: Kind, seed: number) {
  const list = messages[kind];
  const size = list.length;
  const index = Date.parse(day + "T00:00:00Z") / 86400000;
  const block = Math.floor(index / size);
  const deck = (n: number) => shuffle(size,
    seed ^ Math.imul(n, 0x9e3779b1) ^ (kind === "end" ? 0x85ebca6b : 0));
  const order = deck(block);
  // Swapping only the first two keeps the previous block's last item predictable.
  if (order[0] === deck(block - 1)[size - 1])
    [order[0], order[1]] = [order[1], order[0]];
  const [title, body] = list[order[index - block * size]];
  return { title, body };
}
