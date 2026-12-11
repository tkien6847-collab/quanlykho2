# KhoFlow — quản lý kho

Ứng dụng gồm giao diện React/TypeScript, API Spring Boot và MySQL. Người dùng đăng nhập theo vai trò để quản lý hàng hóa, danh mục, vị trí kho, phiếu nhập/xuất, đối tác, nhân viên, tài khoản, báo cáo và nhật ký thao tác.

## Bắt đầu từ đâu?

- Muốn sửa **một màn hình**: xem bảng `frontend/src/pages/` bên dưới, rồi xem `frontend/src/styles.css` để tìm lớp CSS tương ứng.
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
        ├── pages/                 # Các màn hình/điều hướng cấp trang
        ├── components/            # Biểu mẫu và thành phần dùng lại
        ├── layout/                # Khung giao diện chung
        ├── services/api.ts        # fetch kèm cookie và xử lý lỗi API
        └── utils/search.ts        # Chuẩn hóa chuỗi tìm kiếm tiếng Việt
```

### Trang giao diện trong `frontend/src/pages/`

| File | Trang/chức năng |
|---|---|
| `LoginPage.tsx` | Trang đăng nhập, hiển thị lỗi xác thực và ảnh `public/images/login-warehouse-shelves.png`. |
| `Workspace.tsx` | Chọn trang theo `PageId`/vai trò. File này còn chứa Tổng quan (`Dashboard`), Quản lý tài khoản (`AccountsPage`), Báo cáo (`ReportsPage`), Quản lý nhập xuất, Vị trí kho, Hàng hóa, Tra cứu tồn kho, Nhân viên và Nhà cung cấp/Khách hàng. Tìm tên hàm trang trong file để sửa đúng phần. |
| `AuditLogsPage.tsx` | Nhật ký thao tác của admin: tìm kiếm, lọc, phân trang và xem chi tiết. |
| `CategoryPage.tsx` | Quản lý danh mục hàng hóa. |
| `DocumentPage.tsx` | Lập, xem, gửi duyệt và duyệt phiếu nhập/xuất; thuộc tính `kind` và `approval` quyết định màn hình. |
| `ProfilePage.tsx` | Xem/cập nhật hồ sơ cá nhân. |

### Thành phần và khung chung của frontend

| File | Vai trò |
|---|---|
| `components/DocumentForm.tsx` | Biểu mẫu thông tin và dòng hàng của phiếu nhập/xuất, dùng bởi `DocumentPage`. |
| `components/DirectoryList.tsx` | Danh sách/biểu mẫu dùng lại cho các sổ danh bạ như nhân viên, nhà cung cấp và khách hàng. |
| `components/ChangePasswordDialog.tsx` | Màn hình bắt buộc đổi mật khẩu sau khi đăng nhập lần đầu. |
| `layout/Header.tsx` | Thanh trên: tài khoản, hồ sơ, đăng xuất và nút mở menu trên mobile. |
| `layout/Sidebar.tsx` | Menu theo vai trò và liên kết hỗ trợ kỹ thuật. |
| `layout/Footer.tsx` | Chân trang ứng dụng. |

Các trang được hiển thị qua `App.tsx` → `Workspace.tsx`; ứng dụng không dùng URL route riêng cho từng màn hình. CSS hiện nằm chung trong `styles.css`, hãy tìm theo tiền tố như `.login-`, `.audit-`, `.category-`, `.account-` khi chỉnh giao diện.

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

Cấu hình backend bằng biến môi trường hoặc sao chép `backend/.env.example` thành `backend/.env`. Cần có `JWT_SECRET` (ít nhất 32 ký tự) cùng `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` phù hợp MySQL. Chạy từ thư mục `backend`:

```powershell
cd backend
mvn spring-boot:run
```

Backend mặc định chạy cổng `8081`. `application.properties` có giá trị mặc định cho DB cục bộ và tùy chọn bootstrap admin; kiểm tra cấu hình trước khi chạy ở môi trường khác. Spring Boot tự cập nhật schema theo `spring.jpa.hibernate.ddl-auto=update`, sau đó nạp `database/setup.sql` khi khởi động từ thư mục gốc hoặc thư mục `backend`. Script có thể chạy lại và bỏ qua danh mục/sản phẩm đã có. Docker image không đóng gói script này nên không tự nạp dữ liệu mẫu. File migration SKU chỉ dành cho database cũ và phải xem hướng dẫn ngay trong file trước khi chạy.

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
- **Quản lý:** quản lý nhân viên, đối tác, hàng hóa, vị trí kho, duyệt phiếu và xem báo cáo.
- **Admin:** quản lý tài khoản, xem báo cáo và nhật ký thao tác. Tài khoản đang mang vai trò admin phải đổi vai trò trước khi ngừng hoạt động; tài khoản đang đăng nhập không thể tự ngừng hoạt động.

Backend đặt JWT vào cookie `HttpOnly`, `SameSite=Lax` khi đăng nhập và xóa cookie khi đăng xuất. Frontend gửi cookie cùng các yêu cầu API; các yêu cầu thay đổi dữ liệu dùng header `X-Requested-With` để chống CSRF. Nếu frontend và backend nằm ở hai site khác nhau, đặt `JWT_COOKIE_SAME_SITE=None` và phục vụ API qua HTTPS để cookie có thuộc tính `Secure`. Backend kiểm tra quyền ở `security/SecurityConfig.java`; menu ẩn theo vai trò chỉ là phần giao diện.

## Kiểm thử tích hợp

Các file trong `backend/src/test/integration/` là bài test Node.js gọi API đang chạy: `application-flows.test.mjs` kiểm tra luồng chung, `warehouse-workflow.test.mjs` kiểm tra phiếu kho, `concurrency.test.mjs` kiểm tra đồng thời, `product-sku.test.mjs` kiểm tra mã hàng, `product-image.test.mjs` kiểm tra ảnh; `test-client.mjs` là mã dùng chung. Dùng **database riêng cho test** vì các bài test tạo/sửa dữ liệu. Đặt `WMS_TEST_URL`, `WMS_TEST_ADMIN`, `WMS_TEST_PASSWORD`, sau đó chạy từ thư mục gốc:

```powershell
node --test --test-concurrency=1 backend/src/test/integration/*.test.mjs
```

## File sinh ra và file cục bộ

`frontend/node_modules/`, `frontend/dist/` và `backend/target/` là sản phẩm cài/build. Chúng được bỏ khỏi Git nhưng có thể vẫn tồn tại trên máy đang phát triển; `npm ci`, `npm run build` và Maven sẽ tạo lại. `.idea/`, `.postman/` và `.m2/` là thiết lập/cache cục bộ, cũng không cần commit. Không xóa `package-lock.json`, `pom.xml`, `Dockerfile`, `.dockerignore` hoặc các file `.env.example`: chúng cần cho cài đặt, build hay hướng dẫn cấu hình.
