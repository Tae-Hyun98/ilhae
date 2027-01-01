import { useState } from "react";
import { Modal, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { expo } from "../../app.json";
import type { State } from "../domain/model";
import { themes } from "../ui/shared";

const sections = [
  ["기기에 저장하는 정보", "급여와 근무 일정, 출근비, 결산과 예산을 기기에서 계산하고 보관해요. 회원가입은 없고 이 기록을 개발자 서버로 전송하지 않아요. 앱 데이터베이스에 별도의 암호화는 적용하지 않아요."],
  ["근무 알림", "첫 설정 후 알림 권한을 요청해요. 처음 허용하면 출근 30분 전에 출근 알림을, 퇴근 정시에 결산 알림을 보내요. 알림에 급여나 지출 금액은 표시하지 않아요. 설정에서 끄거나 기기 권한을 변경할 수 있어요."],
  ["백업과 공유", "JSON과 CSV에는 급여나 지출 정보가 포함될 수 있어요. 파일은 암호화되지 않아요. 저장·공유 시 선택한 앱과 저장 위치의 정책이 적용돼요. 공유용 사본은 기기 캐시에 남을 수 있어요."],
  ["기록 수정과 삭제", "오늘과 설정에서 내용을 바꿀 수 있어요. 설정 하단의 기록 및 설정 초기화로 앱 기록을 삭제할 수 있어요. 따로 저장하거나 공유한 파일은 해당 위치에서 직접 삭제해 주세요."],
  ["광고와 외부 서비스", "설치 앱에는 Google 모바일 광고 SDK가 포함돼요. 광고는 기본으로 꺼져 있어요. 리포트 광고 또는 테스트 광고를 켜면 Google이 IP 주소, 기기 식별자, 광고 상호작용과 진단 정보를 처리할 수 있어요. 급여나 지출 내역을 광고 요청에 넣지 않아요."],
  ["계산 안내", "표시 금액은 입력한 급여와 근무시간에 따른 예상액이에요. 실제 급여명세서나 계좌 잔액과 다를 수 있어요."],
];

export function PrivacyGuide({ theme }: { theme: State["theme"] }) {
  const [visible, show] = useState(false);
  const { css, txt, button, muted, green } = themes[theme ?? "mint"];
  return (
    <>
      {button("개인정보 및 데이터 안내", () => show(true))}
      <Modal visible={visible} animationType="slide" onRequestClose={() => show(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "white", alignItems: "center" }}>
          <View style={{ flex: 1, width: "100%", maxWidth: 450 }}>
            <View style={[css.row, { padding: 16, gap: 8 }]}>
              {txt("개인정보 및 데이터 안내", 20, 800)}
              {button("닫기", () => show(false))}
            </View>
            <ScrollView contentContainerStyle={css.panel}>
              {sections.map(([title, body]) => (
                <View key={title} style={{ gap: 8 }}>
                  {txt(title, 17, 800, green)}
                  {txt(body, 15)}
                </View>
              ))}
              {txt("일해서뭐남지 · v" + expo.version, 14, 500, muted)}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}
