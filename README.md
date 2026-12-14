# KhoFlow — quản lý kho

Ứng dụng gồm giao diện React/TypeScript, API Spring Boot và MySQL. Người dùng đăng nhập theo vai trò để quản lý hàng hóa, danh mục, vị trí kho, phiếu nhập/xuất, đối tác, hồ sơ cá nhân, tài khoản, báo cáo và nhật ký thao tác.

## Bắt đầu từ đâu?

- Muốn sửa **một màn hình**: xem bảng `frontend/src/pages/` bên dưới. Mỗi file TSX có comment đầu file giải thích chức năng và file liên quan.
- Muốn sửa **cách tải dữ liệu hoặc xử lý thao tác**: xem hook tương ứng trong `frontend/src/hooks/`. Một số trang nhỏ vẫn xử lý trực tiếp trong file trang.
- Muốn sửa **popup hoặc một bước trong form**: xem thư mục con của `frontend/src/components/`, chia theo chức năng.
- Muốn sửa **giao diện bằng CSS**: xem `frontend/src/styles.css` và tìm tên class trong component cần sửa.
- Muốn sửa **menu, header hoặc footer**: xem `frontend/src/layout/`.
- Muốn sửa **API**: tìm đường dẫn trong `backend/src/main/java/com/qlykho/controller/`, rồi theo service, repository và entity tương ứng.
- Muốn sửa **kiểu dữ liệu trả về frontend**: xem `frontend/src/types.ts` và các DTO trong backend.
- Muốn sửa **build/deploy Render**: xem `Dockerfile`, `.dockerignore`, `frontend/package.json`, `backend/pom.xml` và cấu hình trong `backend/src/main/resources/application.properties`.

## Cấu trúc dự án

```text
.
├── .dockerignore                  # Loại cache, dependency và file môi trường khỏi Docker build context
├── .gitignore                     # Bỏ qua file sinh ra và cấu hình cục bộ khi dùng Git
├── Dockerfile                     # Build frontend + backend, chạy JAR trên Render
├── README.md                      # Hướng dẫn và bản đồ mã nguồn
├── backend/
│   ├── .env.example               # Mẫu biến môi trường backend (không phải file chạy thật)
│   ├── pom.xml                    # Dependency và build Maven / Spring Boot
│   └── src/
│       ├── main/
│       │   ├── java/com/qlykho/   # Mã Java, chia theo lớp ở bảng bên dưới
│       │   └── resources/application.properties # Cổng, DB, JWT, CORS, mail, ảnh
│       └── test/integration/      # Kiểm thử API bằng Node.js
├── database/
│   ├── setup.sql                  # Dữ liệu khởi tạo thủ công cho MySQL
│   └── plan-product-sku-migration.sql # Tạo kế hoạch chuyển mã hàng hóa ở DB cũ
└── frontend/
    ├── .env.example               # Mẫu VITE_API_BASE_URL
    ├── index.html                 # HTML gốc chứa phần tử #root
    ├── package.json / package-lock.json # Lệnh npm và phiên bản dependency
    ├── vite.config.ts             # Vite dev server và proxy /api
    ├── tailwind.config.js / postcss.config.js # Công cụ xử lý CSS
    ├── tsconfig.json / tsconfig.node.json # Cấu hình TypeScript
    ├── public/images/             # Ảnh tĩnh dùng trực tiếp bằng URL /images/...
    └── src/
        ├── main.tsx               # Mount React vào #root
        ├── App.tsx                # Phiên đăng nhập, vai trò, khung ứng dụng, điều hướng
        ├── types.ts               # Interface API và ID các trang
        ├── styles.css             # CSS chung và CSS theo tên lớp của từng trang
        ├── vite-env.d.ts          # Kiểu cho biến môi trường Vite
        ├── pages/                 # Mỗi màn hình một file; Workspace chỉ chọn trang cần hiển thị
        ├── hooks/                 # State, lời gọi API và xử lý thao tác của các màn hình lớn
        ├── components/
        │   ├── accounts/          # Popup tạo tài khoản và nhập Excel
        │   ├── document-form/     # Các bước lập phiếu, xác nhận QR, thêm khách và kiểu dữ liệu form
        │   ├── documents/         # Popup chi tiết và nội dung in chứng từ
        │   ├── inventory/         # Popup thông tin và biểu mẫu hàng hóa
        │   ├── reports/           # Các biểu đồ báo cáo
        │   ├── storage/           # Popup tạo/sửa kệ và chi tiết ô lưu trữ
        │   └── *.tsx              # Form điều phối, bảng dùng chung, máy quét QR, đổi mật khẩu…
        ├── layout/                # Khung giao diện chung
        ├── services/api.ts        # fetch kèm cookie và xử lý lỗi API
        └── utils/                 # Chuẩn hóa tìm kiếm, cảnh báo tồn kho, đọc QR và tạo dòng hàng
```

### Trang giao diện trong `frontend/src/pages/`

| File | Chức năng | Xử lý dữ liệu/thao tác |
|---|---|---|
| [Workspace.tsx](frontend/src/pages/Workspace.tsx) | Chọn component trang theo `PageId` và vai trò. | Nhận `page`, `role`, `employeeId`, `onNavigate` từ `App`. |
| [LoginPage.tsx](frontend/src/pages/LoginPage.tsx) | Đăng nhập và yêu cầu khôi phục mật khẩu. | Gọi API xác thực trực tiếp trong trang. |
| [DashboardPage.tsx](frontend/src/pages/DashboardPage.tsx) | Tổng quan, các lối tắt theo vai trò và cảnh báo tồn kho. | Tải thống kê, hàng hóa và tồn lô trực tiếp trong trang. |
| [AccountsPage.tsx](frontend/src/pages/AccountsPage.tsx) | Bảng tài khoản, bộ lọc, phân trang và nút thao tác. | `useAccountsPage.ts`. |
| [AuditLogsPage.tsx](frontend/src/pages/AuditLogsPage.tsx) | Tìm, lọc, phân trang nhật ký và xem chi tiết thay đổi. | Gọi API nhật ký trực tiếp; chờ người dùng ngừng nhập trước khi tìm. |
| [CategoryPage.tsx](frontend/src/pages/CategoryPage.tsx) | Xem, tìm, thêm danh mục và đổi trạng thái. | Gọi API danh mục trực tiếp trong trang. |
| [InventoryPage.tsx](frontend/src/pages/InventoryPage.tsx) | Danh sách hàng hóa, bộ lọc tồn kho và mở popup sản phẩm. | `useInventoryPage.ts`. |
| [StoragePage.tsx](frontend/src/pages/StoragePage.tsx) | Sơ đồ kệ/tầng/ô, bộ lọc và thao tác quản lý vị trí. | `useStoragePage.ts`. |
| [PartnersPage.tsx](frontend/src/pages/PartnersPage.tsx) | Chuyển tab nhà cung cấp/khách hàng và cấu hình bảng, form. | Dùng `DirectoryList.tsx` để tải và lưu dữ liệu. |
| [ManageInboundOutboundPage.tsx](frontend/src/pages/ManageInboundOutboundPage.tsx) | Chuyển tab **Duyệt nhập / Duyệt xuất** cho quản lý. | Hiển thị `DocumentPage` với `approval` và `kind` phù hợp. |
| [DocumentPage.tsx](frontend/src/pages/DocumentPage.tsx) | Danh sách phiếu, mở form và chi tiết nhập/xuất. | `useDocumentPage.tsx`; `kind` chọn nhập/xuất, `approval` chọn chế độ duyệt. |
| [ReportsPage.tsx](frontend/src/pages/ReportsPage.tsx) | Thống kê, lọc báo cáo, hàng xuất nhiều và giá trị tồn kho. | Tải báo cáo trực tiếp trong trang; biểu đồ nằm trong `ReportCharts.tsx`. |
| [ProfilePage.tsx](frontend/src/pages/ProfilePage.tsx) | Xem và cập nhật hồ sơ của người đang đăng nhập. | Gọi `/api/auth/me/profile` trực tiếp trong trang. |

### Hook trong `frontend/src/hooks/`

Hook gom state và các hàm xử lý của một màn hình. Trang gọi hook một lần rồi truyền state/handler xuống component con; các popup và các bước form dùng chung dữ liệu với trang cha.

| File | Chức năng |
|---|---|
| [useAccountsPage.ts](frontend/src/hooks/useAccountsPage.ts) | Tải tài khoản/vai trò, tìm kiếm, lọc, phân trang, tạo tài khoản, nhập Excel, đổi vai trò và trạng thái. |
| [useInventoryPage.ts](frontend/src/hooks/useInventoryPage.ts) | Tải hàng hóa/danh mục/vị trí/tồn lô; xử lý bộ lọc, ảnh xem trước, tạo/sửa hàng và đổi trạng thái. |
| [useStoragePage.ts](frontend/src/hooks/useStoragePage.ts) | Tải sơ đồ kho, tính mức sử dụng ô, lọc kệ, tạo/sửa/xóa kệ và yêu cầu chuyển vị trí hàng. |
| [useDocumentPage.tsx](frontend/src/hooks/useDocumentPage.tsx) | Tải phiếu/chi tiết, xác định thao tác theo người lập và trạng thái, lưu/gửi duyệt/duyệt/hủy, số thực lấy và in. Dùng đuôi `.tsx` vì có JSX bảng dòng hàng dùng cả khi xem và in. |
| [useDocumentForm.ts](frontend/src/hooks/useDocumentForm.ts) | State form nhập/xuất, xác nhận và điền QR, thêm khách, gợi ý/kiểm tra phân bổ vị trí, chuyển bước và tạo request gửi API. |

### Thành phần và khung chung của frontend

| File | Vai trò |
|---|---|
| `main.tsx` | Điểm vào frontend: gắn `App` vào phần tử `#root` và nạp CSS chung. |
| `App.tsx` | Kiểm tra phiên đăng nhập, chuẩn hóa vai trò, bắt buộc đổi mật khẩu khi cần và dựng khung ứng dụng. |
| `components/DocumentForm.tsx` | Điều phối form nhập/xuất và các bước; state/handler lấy từ `useDocumentForm`. |
| `components/DirectoryList.tsx` | Bảng, tìm kiếm, phân trang, form tạo và đổi trạng thái dùng chung; hiện được trang đối tác cấu hình cho nhà cung cấp/khách hàng. |
| `components/ChangePasswordDialog.tsx` | Màn hình bắt buộc đổi mật khẩu sau khi đăng nhập lần đầu. |
| `components/EmptyState.tsx` | Thông báo khi chưa có dữ liệu hoặc chưa chọn mục để xem. |
| `components/QRScanner.tsx` | Popup quét QR bằng camera hoặc ảnh; quản lý mở/dừng camera và trả mã về component cha. |
| `components/accounts/AccountExcelDialog.tsx` | Chọn file Excel, hiển thị mẫu cột và gửi yêu cầu nhập tài khoản. |
| `components/accounts/CreateAccountDialog.tsx` | Popup nhập thông tin và chọn vai trò để tạo tài khoản. |
| `components/document-form/DocumentDetailsStep.tsx` | Bước nhập đối tác, ngày, ghi chú và dòng hàng, gồm mã/tên hàng, danh mục, số lượng, giá, NSX/HSD. |
| `components/document-form/DocumentLocationsStep.tsx` | Bước chọn ô cất cho từng dòng nhập; hiển thị sức chứa, vị trí gợi ý và lượng phân bổ. |
| `components/document-form/DocumentReviewStep.tsx` | Bước xem lại thông tin phiếu nhập và các vị trí đã phân bổ. |
| `components/document-form/ScannedProductDialog.tsx` | Xem thông tin/cảnh báo từ QR và xác nhận điền vào dòng hàng. |
| `components/document-form/CreateCustomerDialog.tsx` | Popup tạo khách hàng ngay trong quá trình lập phiếu. |
| `components/document-form/types.ts` | Kiểu dữ liệu riêng của form: catalog, dòng nhập liệu, thông tin quét QR, vị trí gợi ý và props. |
| `components/documents/DocumentDetailDialog.tsx` | Chi tiết phiếu, dòng hàng, vị trí cất/lấy, số thực lấy và các nút gửi duyệt/duyệt/hủy. |
| `components/documents/DocumentPrint.tsx` | Nội dung in phiếu xuất hoặc tem vận chuyển, đưa ra `document.body` bằng portal. |
| `components/inventory/ProductDetailDialog.tsx` | Popup chi tiết hàng hóa, hình ảnh và mã QR đã lưu. |
| `components/inventory/ProductFormDialog.tsx` | Popup tạo/sửa hàng hóa, chọn ảnh, danh mục và nội dung QR. |
| `components/reports/ReportCharts.tsx` | Biểu đồ nhập/xuất/tồn lũy kế, hàng xuất nhiều và cơ cấu giá trị tồn kho. |
| `components/storage/RackFormDialog.tsx` | Popup tạo/sửa cấu hình kệ: số tầng, số ô, sức chứa và danh mục cho phép. |
| `components/storage/StorageSlotDialog.tsx` | Popup hàng hóa tại ô đã chọn và thao tác chuyển vị trí. |
| `layout/Header.tsx` | Thanh trên: tài khoản, hồ sơ, đăng xuất và nút mở menu trên mobile. |
| `layout/Sidebar.tsx` | Menu theo vai trò và liên kết hỗ trợ kỹ thuật. |
| `layout/Footer.tsx` | Chân trang ứng dụng. |

Các trang được hiển thị qua `App.tsx` → `Workspace.tsx`; ứng dụng không dùng URL route riêng cho từng màn hình. CSS hiện nằm chung trong `styles.css`, hãy tìm theo tiền tố như `.login-`, `.audit-`, `.category-`, `.account-` khi chỉnh giao diện.

### Hàm tiện ích và kiểu dữ liệu

| File | Chức năng |
|---|---|
| `services/api.ts` | Hàm `apiRequest`: ghép URL, gửi cookie, xử lý HTTP lỗi và đọc JSON. Với `FormData`, trình duyệt tự đặt multipart boundary. |
| `utils/search.ts` | Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không phân biệt dấu và chữ hoa/thường. |
| `utils/inventoryAlerts.ts` | Tính ngày tại Việt Nam, mốc cảnh báo HSD, nhóm hàng sắp hết hạn và vượt sức chứa. |
| `utils/documentForm.ts` | Các loại phiếu, giá trị dòng hàng mặc định, số lô tiếp theo và phân tích/kiểm tra nội dung QR. |
| `types.ts` | Kiểu dùng chung cho tài khoản, hàng hóa, phiếu kho, đối tác, báo cáo và các trang. |

### Ví dụ lần theo luồng lấy danh sách tài khoản

```text
App.tsx
  → Workspace.tsx chọn AccountsPage
  → AccountsPage.tsx gọi useAccountsPage()
  → useAccountsPage.ts: useEffect gọi load()
  → apiRequest("/api/tai-khoan") và apiRequest("/api/tai-khoan/vai-tro")
  → services/api.ts gửi GET kèm cookie
  → TaiKhoanController.java nhận request
  → TaiKhoanService.java / repository lấy dữ liệu và tạo response
  → hook lưu kết quả, lọc và phân trang
  → AccountsPage.tsx hiển thị bảng
```

Muốn sửa cột hoặc cách hiển thị bảng thì mở `AccountsPage.tsx`. Muốn sửa cách lấy danh sách, điều kiện lọc hoặc xử lý nút thao tác thì mở `useAccountsPage.ts`. Hai popup tạo tài khoản/nhập Excel nằm trong `components/accounts/`.

### Backend trong `backend/src/main/java/com/qlykho/`

| Vị trí | Vai trò |
|---|---|
| `Application.java` | Điểm chạy Spring Boot. |
| `controller/` | Nhận request HTTP và định nghĩa endpoint. `DangNhapController` xử lý `/api/auth`; `TaiKhoanController` xử lý tài khoản; `NhatKyThaoTacController` xử lý nhật ký; `ThongKeController` xử lý báo cáo. Các controller `HangHoa`, `DanhMuc`, `ViTriKho`, `PhieuNhap`, `PhieuXuat`, `ChiTietPhieuNhap`, `ChiTietPhieuXuat`, `NhanVien`, `NhaCungCap`, `KhachHang` tương ứng từng phân hệ. `HomeController` phục vụ frontend đã build tại `/`; `ApiExceptionHandler` trả lỗi API. |
| `dto/` | Kiểu dữ liệu request/response. Tên `*Request` là dữ liệu gửi lên, `*Response` là dữ liệu trả về. |
| `entity/` | Entity JPA ánh xạ bảng MySQL; ví dụ `TaiKhoan`, `HangHoa`, `PhieuNhap`, `PhieuXuat`, `TonLo`. |
| `repository/` | Truy vấn và lưu dữ liệu bằng Spring Data JPA; thường cùng tên với entity. |
| `service/` | Quy tắc nghiệp vụ. `DangNhapService`/`TaiKhoanService` cho xác thực và tài khoản; `PhieuNhapService`/`PhieuXuatService`/`QuyTrinhKho` cho phiếu kho; `HangHoaService`/`SoKho` cho hàng hóa và tồn kho; `ThongKeService` cho báo cáo; `NhatKyThaoTacService` ghi/tìm nhật ký; `AdminBootstrapRunner` tạo admin ban đầu nếu chưa có. Các lớp `*Schema` hỗ trợ tương thích schema dữ liệu. |
| `security/` | `SecurityConfig` khai báo quyền API và CORS, `JwtAuthenticationFilter` xác thực JWT, `AccountRole` chuẩn hóa tên vai trò. |

Không di chuyển package Java khi chưa cập nhật `package`, `import` và cấu hình component scan của Spring. Backend và Dockerfile đang dùng đường dẫn chuẩn `backend/src/main/...`.

## Chạy trên máy cá nhân

Yêu cầu: JDK 21, Maven, MySQL, Node.js 22 và npm. Lần đầu cần cài dependency frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Vite chạy ở `http://localhost:5173` và proxy `/api` đến backend `http://127.0.0.1:8081`. Nếu API ở origin khác, sao chép `frontend/.env.example` thành `frontend/.env` và đặt `VITE_API_BASE_URL`.

Cấu hình backend bằng biến môi trường hoặc sao chép `backend/.env.example` thành `backend/.env`. Cần có `JWT_SECRET` (ít nhất 32 byte UTF-8) cùng `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` phù hợp MySQL. Chạy từ thư mục `backend`:

```powershell
cd backend
mvn spring-boot:run
```

Backend mặc định chạy cổng `8081`. Đặt cấu hình DB và bootstrap admin phù hợp môi trường trong các biến tương ứng của `application.properties`. Spring Boot tự cập nhật schema theo `spring.jpa.hibernate.ddl-auto=update`, sau đó nạp `database/setup.sql` khi khởi động từ thư mục gốc hoặc thư mục `backend`. Script có thể chạy lại và bỏ qua danh mục/sản phẩm đã có. Docker image không đóng gói script này nên không tự nạp dữ liệu mẫu. File migration SKU chỉ dành cho database cũ và phải xem hướng dẫn ngay trong file trước khi chạy.

## Build và triển khai Render

Render dùng **Dockerfile ở thư mục gốc**. Stage đầu chạy `npm ci` và `npm run build`, stage tiếp theo đóng gói frontend vào `backend/src/main/resources/static` rồi chạy Maven package, stage cuối chỉ chạy JAR. Render cấp `PORT`; ứng dụng đọc cổng này qua `server.port=${PORT:8081}`. Dockerfile không đọc `frontend/dist/`, `frontend/node_modules/` hay `backend/target/` từ máy cá nhân; các thư mục này được tạo lại trong quá trình build.

Trên Render cần cấu hình ít nhất `JWT_SECRET`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` cho môi trường thực tế. Khi tách frontend/backend ra hai domain, kiểm tra thêm `FRONTEND_ORIGIN`, `FRONTEND_URL` và `VITE_API_BASE_URL`. Các cấu hình Cloudinary, SMTP và bootstrap admin hiện được khai báo trong `backend/src/main/resources/application.properties`; kiểm tra chúng trước khi triển khai. `.dockerignore` loại file môi trường cục bộ ra khỏi image.

Kiểm tra build thủ công:

```powershell
cd frontend
npm run build
cd ../backend
mvn -DskipTests package
```

## Quyền và luồng chính

- **Nhân viên:** lập phiếu nhập/xuất, tra cứu hàng hóa và tồn kho.
- **Quản lý:** quản lý đối tác, danh mục, hàng hóa, vị trí kho, duyệt phiếu và xem báo cáo.
- **Admin:** quản lý tài khoản, xem báo cáo và nhật ký thao tác. Tài khoản đang mang vai trò admin phải đổi vai trò trước khi ngừng hoạt động; tài khoản đang đăng nhập không thể tự ngừng hoạt động.

Backend đặt JWT vào cookie `HttpOnly`, `SameSite=Lax` khi đăng nhập và xóa cookie khi đăng xuất. Frontend gửi cookie cùng các yêu cầu API; các yêu cầu thay đổi dữ liệu dùng header `X-Requested-With` để chống CSRF. Nếu frontend và backend nằm ở hai site khác nhau, đặt `JWT_COOKIE_SAME_SITE=None` và phục vụ API qua HTTPS để cookie có thuộc tính `Secure`. Backend kiểm tra quyền ở `security/SecurityConfig.java`; menu ẩn theo vai trò chỉ là phần giao diện.

## Kiểm thử tích hợp

Các file trong `backend/src/test/integration/` là bài test Node.js gọi API đang chạy: `application-flows.test.mjs` kiểm tra luồng chung, `warehouse-workflow.test.mjs` kiểm tra phiếu kho, `concurrency.test.mjs` kiểm tra đồng thời, `product-sku.test.mjs` kiểm tra mã hàng, `product-image.test.mjs` kiểm tra ảnh; `test-client.mjs` là mã dùng chung. Dùng **database riêng cho test** vì các bài test tạo/sửa dữ liệu. Đặt `WMS_TEST_URL`, `WMS_TEST_ADMIN`, `WMS_TEST_PASSWORD`, sau đó chạy từ thư mục gốc:

```powershell
node --test --test-concurrency=1 backend/src/test/integration/*.test.mjs
```

## File sinh ra và file cục bộ

`frontend/node_modules/`, `frontend/dist/` và `backend/target/` là sản phẩm cài/build. Chúng được bỏ khỏi Git nhưng có thể vẫn tồn tại trên máy đang phát triển; `npm ci`, `npm run build` và Maven sẽ tạo lại. `.idea/`, `.postman/` và `.m2/` là thiết lập/cache cục bộ, cũng không cần commit. Không xóa `package-lock.json`, `pom.xml`, `Dockerfile`, `.dockerignore` hoặc các file `.env.example`: chúng cần cho cài đặt, build hay hướng dẫn cấu hình.
