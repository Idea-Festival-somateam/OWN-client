# OWN API 연동 점검

백엔드 기준은 [OWN-server dev fc203e6](https://github.com/Idea-Festival-somateam/OWN-server/tree/fc203e654c2b974b22f19fffff5cdacf3fc8c0db)입니다. 배포 서버와 해당 커밋의 동일 여부는 확인되지 않았습니다.

## dev b556c27 통합 후 확인

- TypeScript, Expo ESLint, 오프라인 API 계약 테스트 8건을 통과했습니다.
- 일반 API와 채팅 API의 갱신 공유 및 재시도 대상, 소켓의 토큰 재발급 함수, 모임 생성·상세·관리 요청을 추가로 검사했습니다.
- 가입 약관 화면은 제거했습니다. 아래 파일 목록과 5건의 테스트 결과는 통합 전 기록입니다.
- 실제 소켓 연결, 실기기 화면 이동, 파일 전송, 서버 저장은 이번 검사 범위에 포함되지 않습니다.

## 통합 전 검증 범위

- 배포 서버에서 인증 없는 GET /v1/sports, /v1/regions, /v1/posts는 HTTP 200, /v1/terms는 HTTP 401을 반환했습니다.
- npx tsc --noEmit, npx expo lint, git diff --check 통과
- node --test scripts/api-contract.test.cjs 오프라인 5건 통과. 네이티브 파일 전송 및 화면 이동은 실기기 검증이 필요합니다.
- 참가 응답과 상세 응답의 chatRoomId는 Spring에서 항상 null입니다. Nest 연동 계약이 필요합니다.
- 사용자가 작업 전에 변경한 .env.example은 수정하지 않았습니다. 기존 변경이 있던 client.ts, home.tsx, meetings/[id].tsx, create/sport.tsx는 기존 작업을 바탕으로 수정했습니다.

## 실기기 테스트 전 점검

이번 점검에서는 앱 코드를 변경하지 않았고 실제 계정이나 서버 쓰기 요청을 사용하지 않았습니다. 아래 화면 검사는 기존 5개 계약 테스트와 별도로 진행했습니다. 일회성 Node 실행에서 실제 TSX의 버튼 처리 함수와 반환된 React 요소를 확인했습니다. React 상태 훅, 네이티브 UI, 라우터, 파일 선택기, FormData, 네트워크 응답은 대체했습니다. 실제 터치, 화면 배치, 네이티브 파일 바이트 전송과 서버 저장은 검증하지 않았습니다.

### 참가와 완료 화면

- 일반 상세에서 POST /v1/posts/{postId}/participations 응답이 CONFIRMED이고 응답의 post.postId가 요청 ID와 같으면 확인창을 닫고 같은 화면에서 ‘참가가 확정되었어요!’를 표시합니다. 관리 상세 경로는 joined=yes로 이동한 뒤 상세의 myParticipation이 CONFIRMED여야 완료 화면이 표시됩니다. 두 조건을 오프라인에서 확인했습니다.
- 제목, 날짜, 시간, 장소는 GET /v1/posts/{postId}의 title, startAt, endAt, place입니다. 일반 상세는 참가 직후 기존 상세 데이터를 먼저 보여 주고 다시 조회합니다. 재조회 실패 시 기존 정보가 남을 수 있습니다. 관리 경로는 상세 조회가 실패하면 완료 화면을 확인할 수 없습니다.
- 참가와 상세의 chatRoomId가 모두 null이면 ‘내 모임 보기’를 눌러 /meetings/manage로 이동합니다. 자동 이동은 없습니다. 오프라인에서 이동 요청을 확인했습니다. 목록의 초기 탭은 ‘참가한 모임’이며 GET /v1/me/participations에 scope=UPCOMING을 전달합니다. 실제 목록 반영은 미검증입니다.

### 사진 선택과 등록

- 상세 정보 화면에서 사진 URI와 MIME 형식을 장소 화면에 전달합니다. 장소 화면에서도 교체하거나 제거할 수 있습니다. JPG와 PNG를 허용하고 파일 크기가 제공되면 5 MiB 초과를 차단합니다.
- 오프라인 PNG 예시로 POST /v1/posts/images의 multipart 필드 file에 선택한 URI가 전달되고, 응답 imageUrl이 POST /v1/posts의 imageUrls 배열에 들어간 뒤 등록 완료 경로를 요청하는 것을 확인했습니다. 업로드 실패를 모의했을 때 오류를 알리고 생성 요청을 보내지 않았습니다.
- 사진이 없으면 코드상 업로드를 건너뛰고 빈 배열을 보냅니다. 업로드 성공 후 생성만 실패하면 재시도 시 사진이 다시 업로드될 수 있습니다. 업로드 성공 응답에 유효한 imageUrl이 있는지 별도 검사하지 않습니다.

### 직접 확인할 순서

1. 쓰기 테스트가 허용된 환경에서 로그인한 뒤 다른 사람이 만든 신청 가능한 미래 모임을 엽니다. 제목, 날짜, 시간, 장소를 기록합니다.
2. ‘모임 참여하기’를 누르고 확인합니다. 완료 문구와 네 가지 정보가 일치하는지 확인합니다. 같은 계정으로 같은 모임에 다시 신청하지 않습니다.
3. 방 ID가 없는 경우 ‘내 모임 보기’를 누릅니다. ‘참가한 모임’에 해당 모임이 표시되고 상세가 열리는지 확인합니다.
4. 생성 권한이 있는 테스트 환경에서만 모임 생성 화면을 엽니다. 5 MiB 이하 JPG 또는 PNG를 선택하고 장소 화면에서 미리보기를 확인합니다. 한 번 등록한 뒤 ‘내 모임 → 만든 모임’에서 다시 열어 사진이 유지되는지 확인합니다.

## 변경 및 추가 파일

- package-lock.json
- package.json
- src/api/auth.ts
- src/api/client.ts
- src/api/meetings.ts
- src/api/mockProfile.ts
- src/api/profile.ts
- src/app/(mate)/profile/edit.tsx
- src/app/(mate)/profile/index.tsx
- src/app/(start)/index.tsx
- src/app/(start)/login.tsx
- src/app/(start)/onboarding/sports.tsx
- src/app/(start)/signup/confirm.tsx
- src/app/(start)/signup/terms.tsx
- src/app/explore.tsx
- src/app/following.tsx
- src/app/home.tsx
- src/app/map.tsx
- src/app/meetings/[id].tsx
- src/app/meetings/create/basic.tsx
- src/app/meetings/create/complete.tsx
- src/app/meetings/create/detail.tsx
- src/app/meetings/create/location.tsx
- src/app/meetings/create/sport.tsx
- src/app/meetings/manage/cancel-complete.tsx
- src/app/meetings/manage/detail.tsx
- src/app/meetings/manage/edit.tsx
- src/app/meetings/manage/index.tsx
- src/app/meetings/manage/my-detail.tsx
- src/app/meetings/manage/participants.tsx
- src/app/meetings/manage/participation-cancel-complete.tsx
- src/app/meetings/manage/participation-check.tsx
- src/app/notifications.tsx
- src/app/report.tsx
- src/app/searchDetailFilter.tsx
- src/app/searchFilter.tsx
- src/app/unUser/home.tsx
- src/app/unUser/meetings/[id].tsx
- src/components/ProfileView.tsx
- src/stores/session.ts
- src/types/meeting.ts
- src/types/user.ts
- src/utils/validation.ts
- eslint.config.js
- scripts/api-contract.test.cjs
- src/api/useClock.ts
- src/api/usePosts.ts
