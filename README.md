# 잿빛 서약 · Ashen Oath

안드로이드에서 오프라인으로 즐기는 횡스크롤 액션 튜토리얼입니다. 세 구역을 지나 마지막 보스를 쓰러뜨리면 한 판이 끝납니다. 예상 플레이 시간은 약 3분입니다.

**[Android APK 내려받기](https://github.com/k01020774181-wq/ashen-oath/releases/download/v1.0.0/Ashen-Oath-1.0.0.apk)** · [릴리스와 소스 ZIP](https://github.com/k01020774181-wq/ashen-oath/releases/tag/v1.0.0)

![휴대폰 가로 화면의 잿빛 서약 타이틀](docs/preview.png)

은발, 붉은 귀수, 사슬, 대검을 가진 **던전앤파이터 남귀검사** 외형을 참고해 주인공의 그림과 동작을 코드로 재구성했습니다. 원작에서 추출한 캐릭터 스프라이트를 사용한 버전은 아닙니다. 넥슨·네오플의 공식 작품이 아닙니다.

## 안드로이드에서 실행

GitHub 릴리스에 첨부된 `Ashen-Oath-1.0.0.apk`를 휴대폰에 내려받아 설치합니다. 가로 화면으로 실행되며, 네트워크 연결이나 계정이 필요하지 않습니다. Android 7 이상 및 최신 Android System WebView를 권장합니다.

- 왼쪽 조이스틱: 이동
- 공격 길게 누르기: 3단 연속 베기
- 승천참: 적 띄우기 / 파동참: 전방 원거리 공격
- 회피: 짧은 무적 이동
- 각성: 마지막 방에서 해방되는 광역 공격. 적중으로 충전합니다.

기술은 튜토리얼 진행에 따라 열립니다. 일시 정지 메뉴에서 소리, 진동, 섬광·화면 흔들림을 조절할 수 있습니다. 쓰러지면 현재 구역에서 재도전합니다. 최고 점수는 기기에 저장됩니다.

## PC 미리 보기와 검증

Node.js 20 이상에서 별도 패키지 설치 없이 실행합니다.

```sh
node tools/serve.mjs
# http://127.0.0.1:4173
node --test tests/*.test.mjs
```

키보드: WASD / 방향키 이동, J 공격, K 승천참, L 파동참, Space 회피, U 각성, Esc 일시 정지.

`tools/playtest.mjs`는 세 구역 전체를 실제 키보드 입력으로 진행합니다. `tools/touch-test.mjs`는 작은 가로 화면에서 두 손가락 입력과 메뉴 상태를 검사합니다. 이 두 검사에는 로컬 Chrome과 `puppeteer-core`가 필요합니다. `PUPPETEER_CORE`에 해당 모듈의 설치 경로를, 필요하면 `CHROME_PATH`에 Chrome 실행 파일을 지정합니다. `?test=1` 검사 인터페이스는 `127.0.0.1`에서만 활성화됩니다.

## Android APK 빌드

Java 21, Android SDK Platform 35, Build Tools 35.0.0을 사용합니다. Gradle이나 네트워크 의존성 다운로드 없이 로컬 SDK로 빌드합니다. 자신의 서명 키를 준비한 후 PowerShell에서 실행합니다.

```powershell
$env:ANDROID_HOME = '경로\Android\Sdk'
$env:JAVA_HOME = '경로\jdk-21'
$env:ASHEN_KEYSTORE = '경로\release.jks'
$env:ASHEN_STORE_PASSWORD = '자신의 서명 비밀번호'
./tools/build-android.ps1
```

기본 키 별칭은 `ashen-oath`입니다. 다른 별칭은 `-KeyAlias`로 지정합니다. APK는 `outputs/Ashen-Oath-1.0.0.apk`에 생성됩니다. 서명 키와 비밀번호는 저장소에 포함하지 않습니다.

## 구성

`web/engine.mjs`는 전투·튜토리얼 상태, `renderer.mjs`는 화면과 효과, `slayer.mjs`는 주인공 그림·애니메이션, `main.mjs`는 입력과 메뉴, `audio.mjs`는 로컬 합성 음악·효과음을 담당합니다. `android/`는 외부 네트워크 접근 없이 앱 내부 자료만 불러오는 WebView 컨테이너입니다.

그래픽과 글꼴의 출처는 [CREDITS.md](CREDITS.md)에 기록했습니다. 실제 안드로이드 휴대폰에서의 실행 검증은 아직 하지 못했습니다.
