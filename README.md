# 연구 분대

클로드 앱의 프로젝트 채팅에서 논문을 요약하고 원문과 대조하는 데스크톱 확장입니다. 채팅의 클로드가 대장이 되어 일을 나누고, 다른 모델이 요약과 검증을 맡습니다.

## 확장

### research-squad (연구 분대, 1.1.1)

| 도구 | 담당 | 하는 일 |
|---|---|---|
| `list_papers` | 확장 | 저자, 연도, 제목의 낱말로 논문 찾기(파일 이름만 검색) |
| `summarize_paper` | Haiku | 논문 한 편을 진술 5~30개로 요약하고 근거 구절을 붙임 |
| `verify_claims` | Sonnet, 따로 2회 | 진술을 원문과 대조 |
| `cross_check_gemini` | 제미나이 1회 | 진술을 원문과 교차 검증 |

모델이 든 근거 구절이 원문에 실제로 있는지 코드로 한 번 더 확인합니다.

### gemini-partner (제미나이 파트너, 1.0.1)

`ask_gemini` 도구 하나로 제미나이의 의견을 묻습니다.

## 필요한 것

- Windows용 클로드 데스크톱 앱
- 클로드 코드 CLI(로그인): 요약과 대조
- Node.js(`npx`): PDF, HWP, HWPX, DOCX 본문 추출([kordoc](https://www.npmjs.com/package/kordoc))
- `agy`(Antigravity CLI, 로그인): 제미나이

웹과 휴대폰에서는 쓸 수 없습니다.

## 설치

1. `dist/`의 `.mcpb` 파일을 내려받습니다.
2. 앱의 설정 → 확장 프로그램 → 고급 설정에서 설치합니다.
3. 연구 분대는 논문 폴더를 지정하고 스위치가 켜졌는지 확인합니다.
4. [docs/project-instructions.md](docs/project-instructions.md)를 프로젝트 지침에 붙여 넣습니다.

## 쓰기

```
김장환 2024 "기록관리 생태계의 선순환 구조에 관한 단상" 논문을 찾아 분대로 정리해줘. 제미나이는 쓰지 마.
```

## 알아 둘 점

- "지적 없음"은 오류가 없다는 보증이 아닙니다. 직접 인용할 대목은 원문에서 확인하세요.
- 요약에서 빠진 내용은 대조로 잡히지 않습니다.
- `cross_check_gemini`와 `ask_gemini`는 내용을 구글로 보냅니다. 미공개 원고, 구술 자료, 개인정보에는 쓰지 마세요.
- PDF와 HWPX는 읽는 것을 확인했습니다. HWP와 DOCX는 아직 시험하지 않았습니다.

## 다시 묶기

`.mcpb`는 `manifest.json`과 `index.js`를 최상위에 둔 zip 파일입니다.

```powershell
Compress-Archive research-squad\* research-squad.zip
Move-Item research-squad.zip dist\research-squad.mcpb -Force
```

## 라이선스

[MIT](LICENSE)
