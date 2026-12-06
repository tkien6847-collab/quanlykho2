# Quản lý kho

Ứng dụng web quản lý kho gồm giao diện React/TypeScript và REST API Spring Boot. Hệ thống hỗ trợ đăng nhập theo vai trò, quản lý hàng hóa và danh mục, lập và duyệt phiếu nhập/xuất, quản lý đối tác/nhân viên/tài khoản và xem báo cáo tồn kho.

## Công nghệ

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS và CSS tùy chỉnh. Dự án không dùng Bootstrap.
- **Backend:** Java 21, Spring Boot 3, Spring MVC, Spring Security, Spring Data JPA, JWT.
- **Cơ sở dữ liệu:** MySQL.
- **API client:** Postman collection trong `postman/`.

## Cấu trúc thư mục

```text
.
├── backend/
│   ├── src/main/java/com/qlykho/
│   │   ├── controller/   # REST endpoints và xử lý ngoại lệ
│   │   ├── dto/          # Request/response API
│   │   ├── entity/       # Mô hình JPA
│   │   ├── repository/   # Truy vấn dữ liệu
│   │   ├── security/     # JWT filter và cấu hình quyền
│   │   └── service/      # Nghiệp vụ và dữ liệu khởi tạo
│   ├── src/main/resources/application.properties
│   ├── .env.example
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── components/   # Trang đăng nhập và workspace nghiệp vụ
│   │   ├── layout/       # Header, sidebar, footer
│   │   ├── services/     # Gọi API
│   │   ├── App.tsx       # Khung ứng dụng và trạng thái đăng nhập
│   │   ├── types.ts      # Kiểu dữ liệu giao diện/API
│   │   └── styles.css
│   ├── .env.example
│   └── package.json
└── postman/              # Collection và biến Postman
```
sau này bổ sung thêm chức năng khác thì update 

## Yêu cầu

- JDK 21.
- Node.js phiên bản LTS và npm.
- MySQL đang chạy, tài khoản có quyền tạo/truy cập database `qlykho`.
- Maven (hoặc Maven Wrapper nếu được bổ sung trong môi trường triển khai).

## Cấu hình backend

Trong terminal PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Backend đọc `backend/.env` khi khởi động từ thư mục gốc dự án hoặc thư mục `backend`. Bạn cũng có thể đặt biến môi trường trong IDE hoặc trên máy chủ.

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `JWT_SECRET` | Không có | Khóa ký JWT, tối thiểu 32 byte/ký tự ASCII an toàn. |
| `DB_URL` | `jdbc:mysql://localhost:3306/qlykho?...` | JDBC URL MySQL. |
| `DB_USERNAME` | `root` | Tên đăng nhập MySQL. |
| `DB_PASSWORD` | `123456` | Mật khẩu MySQL; cần đổi theo máy chạy. |
| `FRONTEND_URL` | `http://localhost:5173` | Đích chuyển hướng từ backend `/`. |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Origin được phép gọi API qua CORS. |
| `APP_BOOTSTRAP_ADMIN_*` | Xem `backend/.env.example` | Thông tin quản trị khởi tạo nếu chưa có tài khoản. |
| `cloudinary.cloud-name` | Trống | Cloud name của môi trường Cloudinary lưu ảnh hàng hóa. |
| `cloudinary.api-key` | Trống | API key của môi trường đó. |
| `cloudinary.api-secret` | Trống | API secret dùng để backend ký yêu cầu upload và xóa ảnh. |

Để bật upload, điền trực tiếp ba thuộc tính `cloudinary.cloud-name`, `cloudinary.api-key`, `cloudinary.api-secret` trong `backend/src/main/resources/application.properties` và khởi động lại backend. Khi thêm hoặc sửa hàng hóa, chọn ảnh JPG, PNG hoặc GIF tối đa 5 MB rồi bấm lưu. Ảnh được lưu trên Cloudinary, còn MySQL lưu URL HTTPS và public ID. Có thể tạo hàng hóa không có ảnh khi cấu hình Cloudinary còn trống. [Hướng dẫn lấy thông tin Cloudinary](https://cloudinary.com/documentation/how_to_integrate_cloudinary#find_your_api_credentials)

`backend/src/main/resources/application.properties` cấu hình Hibernate `ddl-auto=update`, vì vậy schema được đồng bộ khi ứng dụng khởi động. Kiểm tra và sao lưu database trước khi dùng dữ liệu thật.

Chạy backend:

```powershell
$env:JWT_SECRET = "thay-bang-khoa-bi-mat-it-nhat-32-ky-tu"
$env:DB_URL = "jdbc:mysql://localhost:3306/qlykho?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=Asia/Ho_Chi_Minh&characterEncoding=UTF-8"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "mat-khau-mysql"
cd backend
mvn spring-boot:run
```

API mặc định chạy tại `http://localhost:8081`. Ứng dụng tạo tài khoản bootstrap theo `APP_BOOTSTRAP_ADMIN_*` khi khởi động nếu tài khoản đó chưa tồn tại.

Trong lúc phát triển, giữ lệnh `mvn spring-boot:run` chạy liên tục. Spring Boot DevTools tự khởi động lại ứng dụng khi bạn lưu `application.properties` hoặc khi các file Java đã được biên dịch lại. Nếu IDE chưa tự biên dịch khi lưu, chạy `mvn compile` ở terminal khác sau khi sửa Java. Thay đổi `pom.xml` cần chạy lại lệnh backend một lần để Maven nạp dependency mới. Bản JAR đóng gói không bật DevTools.

## Cấu hình và chạy frontend

```powershell
Copy-Item frontend/.env.example frontend/.env
cd frontend
npm install
npm run dev
```

Trong phát triển, Vite phục vụ ứng dụng tại `http://localhost:5173`. Frontend gọi API cùng origin theo mặc định; đặt `VITE_API_BASE_URL` trong `frontend/.env` chỉ khi API nằm ở origin khác.

### Chia sẻ bản phát triển qua ngrok

Khởi động backend trên cổng `8081` và Vite trên cổng `5173`. Vite tự chuyển tiếp các request `/api` sang backend, vì vậy ngrok cần trỏ tới Vite:

```powershell
ngrok http 5173 --url=https://numeral-tricolor-batch.ngrok-free.dev
```

Mở `https://numeral-tricolor-batch.ngrok-free.dev` để dùng ứng dụng. Vite cần được khởi động lại sau khi sửa `vite.config.ts`. Backend cho phép CORS từ domain ngrok này theo cấu hình mặc định.

Các lệnh frontend:

- `npm run dev`: chạy môi trường phát triển.
- `npm run build`: kiểm tra TypeScript và tạo bản production trong `frontend/dist/`.
- `npm run preview`: xem thử bản build production.

## Chức năng và quyền

Giao diện lấy vai trò từ danh tính trả về bởi backend; token JWT được giữ trong `sessionStorage` và gửi trong header Bearer khi gọi API. Backend kiểm tra xác thực và quyền truy cập, do đó việc ẩn chức năng trên giao diện không thay thế kiểm tra quyền ở API.

- **Nhân viên:** tra cứu và quản lý hàng hóa theo quyền API, lập phiếu nhập/xuất, xem tồn kho.
- **Quản lý:** quản lý nhân viên, tạo tài khoản nhân viên, quản lý đối tác, hàng hóa, duyệt phiếu và xem báo cáo.
- **Quản trị viên:** quản lý tài khoản, xem báo cáo và theo dõi nhật ký thao tác.

Nhân viên lập phiếu nhập tạm hoặc phiếu xuất ở trạng thái đang lấy hàng, sau đó gửi duyệt. Phiếu xuất cần ghi số lượng thực lấy theo lô và vị trí. Hệ thống cập nhật tồn kho và báo cáo khi duyệt phiếu.

## Kiểm thử tích hợp

Khởi động backend với `DB_URL` trỏ tới database MySQL riêng cho kiểm thử. Các bài test tạo tài khoản, hàng hóa và phiếu kho trong database này. Khai báo `WMS_TEST_URL` (ví dụ `http://127.0.0.1:8081`), `WMS_TEST_ADMIN` và `WMS_TEST_PASSWORD` theo instance đó, rồi chạy ở thư mục gốc với Node.js 22 trở lên.

```powershell
node --test --test-concurrency=1 backend/src/test/integration/*.test.mjs
```

Mặc định bài test ảnh kiểm tra trường hợp bỏ trống ba biến Cloudinary. Để kiểm tra upload thành công, thay ảnh và dọn ảnh cũ, khởi động lại backend với các tham số `--cloudinary.cloud-name=wms-test`, `--cloudinary.api-key=test-key`, `--cloudinary.api-secret=test-secret` và tham số `--cloudinary.upload-prefix=http://127.0.0.1:18326`. Đặt `WMS_TEST_CLOUDINARY_PORT=18326` trong terminal chạy test. Bài test tự mở máy chủ Cloudinary giả lập trên cổng đó.

## API và Postman

Các endpoint được triển khai trong `backend/src/main/java/com/qlykho/controller/`; đăng nhập dùng `POST /api/auth/login`, thông tin phiên hiện tại dùng `GET /api/auth/me`. Các API nghiệp vụ nằm dưới `/api`. Có thể nhập collection và globals trong `postman/` vào Postman; collection hiện có thể còn là bộ khung, hãy bổ sung request cụ thể theo nhu cầu kiểm thử.

## Ghi chú repository

`frontend/node_modules/`, `frontend/dist/` và `backend/target/` là thư mục sinh ra khi cài/build, đã được thêm vào `.gitignore`. Không cần commit các thư mục này. Source frontend hiện được chia thành `components/`, `layout/`, `services/`; mã backend vẫn theo package Spring (`controller`, `dto`, `entity`, `repository`, `security`, `service`) để component scan và JPA hoạt động như hiện tại.
