# 오늘 뭐 사지

목표 체중과 현재 체중을 넣으면 하루 목표 칼로리를 계산하고, 그에 맞는 한 주 식단을 AI가 만들어 필요한 재료를 장보기 목록으로 정리해 주는 웹 앱입니다.

**사이트: https://diet-meal-plan.vercel.app**

## 실행

```bash
cp .env.local.example .env.local   # GOOGLE_GENERATIVE_AI_API_KEY 값을 채웁니다 (https://aistudio.google.com/apikey)
npm install
npm run dev
```

AI 키가 없어도 목표 계산과 체중 기록은 동작하고, 식단 생성 버튼을 누르면 키 설정 안내가 나옵니다.

## 화면

- `/` 목표: 신체 정보와 목표 체중 입력, 하루 목표 칼로리 계산
- `/plan` 식단: 한 주 식단 생성, 끼니별 "다른 메뉴로" 교체
- `/shopping` 장보기: 한 주 재료를 품목별로 합산한 체크 목록
- `/weight` 체중: 체중 기록. 최근 기록에 맞춰 목표 칼로리가 다시 계산됩니다

데이터는 로그인 없이 브라우저(localStorage)에만 저장됩니다.

## 계산 기준과 안전 한계

- 기초대사량은 Mifflin-St Jeor 공식, 여기에 활동 계수를 곱해 유지 칼로리를 구합니다 (`lib/calorie.ts`)
- 감량은 주당 최대 1kg, 증량은 주당 최대 0.5kg
- 하루 칼로리 하한: 여성 1,200kcal, 남성 1,500kcal
- 목표 체중이 BMI 18.5 미만이거나 만 19세 미만이면 식단을 만들지 않습니다
- 참고용 계산이며 의학적 조언이 아닙니다

## 확인

```bash
npm test        # 칼로리 계산, 재료 합산 테스트
npm run lint
npm run build
```
