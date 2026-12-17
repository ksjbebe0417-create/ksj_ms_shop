# 바람상점

## 소개

바람상점은 상품 목록, 상품 검색, 장바구니를 연습하는 교육용 쇼핑몰입니다. 실제 결제 기능은 없고, 개인정보를 저장하지 않습니다.

## 파일 역할

| 파일 | 역할 |
|---|---|
| `README.md` | 프로젝트 소개와 실행 방법을 안내합니다. |
| `.env.example` | 비어 있는 예시용 환경 변수 항목을 보여 줍니다. |
| `.github/copilot-instructions.md` | Copilot 작업 시 참고할 프로젝트 규칙입니다. |
| `.github/workflows/ci.yml` | 테스트를 실행하고, 통과하면 GitHub Pages에 배포합니다. |
| `.gitignore` | Git에서 `node_modules/`와 `.env`를 제외합니다. |
| `app.js` | 상품과 장바구니 화면, 검색 등 페이지 동작을 처리합니다. |
| `app.test.js` | 앱 화면 동작을 테스트합니다. |
| `cart.js` | 장바구니 항목, 수량 검사, 합계와 배송비를 계산합니다. |
| `docs/비밀값_점검표.md` | 저장소의 비밀값 점검 내용을 기록합니다. |
| `docs/장애보고서_v2.md` | v2 수량 입력 장애와 되돌림 내용을 기록합니다. |
| `images/desk_scene.png` | 화면에서 사용하는 노트 이미지입니다. |
| `images/eco_bag.svg` | 화면에서 사용하는 에코백 이미지입니다. |
| `images/mug_photo.png` | 화면에서 사용하는 머그컵 이미지입니다. |
| `images/pouch_photo.png` | 저장소에 포함된 파우치 사진입니다. 현재 화면에서 사용하는지는 확인 필요합니다. |
| `index.html` | 쇼핑몰 페이지의 HTML 구조입니다. |
| `package.json` | 프로젝트 정보와 `start`, `test` 명령을 담습니다. |
| `products.json` | 상품 이름과 가격을 담습니다. |
| `search.js` | 상품 이름 검색을 처리합니다. |
| `storage.js` | 브라우저 저장소에서 장바구니를 읽고 저장합니다. |
| `style.css` | 쇼핑몰 화면의 모양을 지정합니다. |
| `tests/cart.test.mjs` | 장바구니 계산과 수량 규칙을 테스트합니다. |
| `tests/search.test.mjs` | 상품 검색을 테스트합니다. |
| `tests/storage.test.mjs` | 장바구니 저장과 복원을 테스트합니다. |

## 준비

- Windows
- Visual Studio Code
- Node.js 22 이상
- Git

## 실행

VS Code Copilot에게 다음과 같이 요청할 수 있습니다.

> 이 쇼핑몰을 내 컴퓨터에서 볼 수 있게 띄워 줘

또는 저장소 폴더에서 터미널을 열고 다음 명령을 실행합니다.

```powershell
npm start
```

터미널에 표시되는 로컬 서버 주소를 브라우저에서 엽니다. `index.html` 파일을 더블클릭해 열지는 마세요.

## 테스트

```powershell
npm test
```

PowerShell에서 `npm` 실행이 막히면 다음 명령을 사용합니다.

```powershell
npm.cmd test
```

현재 확인된 테스트는 28개입니다. 요청에 기재된 20개와 달라 개수는 확인 필요입니다.

## 배포

현재 저장소의 `.github/workflows/ci.yml`은 GitHub Pages에 배포합니다. Azure Static Web Apps 배포 파일은 현재 저장소에서 확인되지 않았습니다.

- Azure `app_location`: 확인 필요
- Azure `output_location`: 확인 필요
- Azure `skip_app_build`: 확인 필요
- Azure 배포 주소: 확인 필요
- 현재 GitHub Pages 주소(Azure 주소가 아님): <https://ksjbebe0417-create.github.io/ksj_ms_shop/>

## 장애 사례

[장애 보고서 v2](docs/장애보고서_v2.md)

## 한계

실제 결제, 회원 기능, 주문 접수 기능은 없습니다. 브라우저에 표시되는 합계는 보여 주기용입니다. 실제 서비스에서는 서버에서 가격과 합계를 다시 계산해야 합니다.
