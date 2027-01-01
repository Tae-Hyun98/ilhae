# v0.22 출시 점검표

패키지 및 번들 ID 후보 com.workleft.mintday · Android 23 · iOS 23. 개발자 소유 계정의 등록 가능 여부를 확인하기 전에는 확정하지 않습니다.

[v0.22 QA 결과 및 미검증 항목](qa-0.22.md)

## 공개 전 필수 확인
- [ ] Android 홈에서 두 번 뒤로가기, 2초 경과와 백그라운드 복귀, 키보드 및 모달 닫기, 기기별 햅틱과 토스트 읽기 동작을 확인합니다.
- [ ] 개발자 표시 이름, 지원 이메일 및 지원 페이지, 개인정보 담당자, 배포 국가와 대상 연령을 정합니다.
- [ ] privacy-draft.html의 모든 대괄호와 초안 표시를 검토하고 실제 처리 내용을 확인합니다. 확정한 개인정보처리방침을 로그인 없는 공개 HTML 주소에 게시하고 스토어 및 앱 내 안내에서 접근할 수 있게 연결합니다.
- [ ] 최종 바이너리의 네트워크 요청과 매니페스트, iOS 개인정보 매니페스트를 점검합니다. 로컬 기록, 알림 권한, 파일 공유와 SDK의 수집·공유·추적을 구분하여 Play 데이터 보안과 Apple 앱 개인정보 항목을 각각 작성합니다. SDK 포함 상태에서 수집 없음으로 일괄 응답하지 않습니다.
- [ ] 테스트 광고는 개발 모드에서만 EXPO_PUBLIC_TEST_ADS=1로 실행한 뒤 설정에서 켤 수 있습니다. 기본 프로덕션은 광고 요청을 하지 않습니다. 앱 ID는 Google 샘플입니다. 실광고는 별도 작업이며 실제 앱·광고 단위 ID, 동의와 철회 경로, 광고 및 추적 관련 공개 항목을 검토한 뒤에만 활성화합니다.
- [ ] 실광고가 없는 첫 출시라면 SDK 제거 또는 잔여 SDK 동작 검증 후 광고 포함 여부를 최종 확인합니다. Google 광고 ID와 Android 광고 서비스의 ID·기여 분석·관심 주제 권한을 차단했습니다. SDK의 모든 전송이 차단된다는 뜻은 아닙니다.
- [ ] 스토어 소개, 카테고리, 연령 등급, 콘텐츠 및 금융 기능 관련 질문과 계정별 테스트 요구 사항을 콘솔에서 확인합니다. 가상 자료로 만든 웹 화면은 구도 예시이며 모바일 최종 빌드의 실제 화면으로 교체합니다.
- [ ] 기존 설치본 백업 후 업그레이드, 첫 실행, 휴무·야간, 결산, 초기화 취소, 오프라인, 공유와 복원, 권한 거부, 알림 탭, 큰 글꼴, 화면 읽기 및 작은 화면을 Android와 iOS 기기에서 각각 확인합니다.
- [ ] 테스트 APK는 스토어 제출용이 아닙니다. 개발자 계정에서 업로드 키와 배포 서명을 분리하고 안전하게 관리합니다. 서명이 다르면 기존 테스트 앱을 덮어쓸 수 없으므로 삭제 전 JSON을 별도로 보관합니다.
- [ ] eas.json의 production은 Android App Bundle, iOS 스토어 배포용 설정입니다. 계정과 프로젝트 연결 후 승인된 환경에서 빌드합니다. 클라우드 빌드·서명·업로드는 수행하지 않았습니다. 새 빌드는 각 콘솔의 기존 번호와 중복되지 않게 조정합니다.

## 공식 자료
- [Google Play 사용자 데이터](https://support.google.com/googleplay/android-developer/answer/10144311?hl=ko)
- [Play 그래픽 및 스크린샷](https://support.google.com/googleplay/android-developer/answer/9866151?hl=ko)
- [Google 광고 SDK 데이터 공개](https://developers.google.com/admob/android/privacy/play-data-disclosure)
- [Apple 앱 개인정보](https://developer.apple.com/app-store/app-privacy-details/)
- [Apple 스크린샷 크기](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
