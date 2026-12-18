# KhoFlow · 20 câu tự luận về dự án quản lý kho

**Hình thức luyện tập** · 1 câu trên giấy trong 20 phút · [Mở bản PDF để in](on-tap-khoflow.pdf)

Bộ 20 câu tự luận dựa trên mã nguồn KhoFlow hiện tại. Thứ tự ưu tiên dựa vào mức độ bao quát kiến thức và nghiệp vụ kho. Đây là đề luyện tập, không phải đề thi chính thức.

## Nên học gì trước?

| Mức ưu tiên | Câu | Mục tiêu |
|---|---|---|
| Học trước | [01](#cau-01), [03](#cau-03), [04](#cau-04), [05](#cau-05), [06](#cau-06), [07](#cau-07) | Kể được cách web chạy, nhận diện người dùng, cấp quyền, nhập hàng, xuất hàng và chọn lô. |
| Học tiếp | [02](#cau-02), [08](#cau-08), [09](#cau-09), [10](#cau-10), [13](#cau-13), [19](#cau-19) | Giải thích vai trò từng tầng, giao dịch, quan hệ dữ liệu, trạng thái phiếu, vị trí và giá trị tồn. |
| Ôn tình huống | [11](#cau-11), [12](#cau-12), [14](#cau-14), [15](#cau-15), [16](#cau-16), [17](#cau-17), [18](#cau-18), [20](#cau-20) | Chú ý trùng tên, ngừng hàng, chuyển ô, mã nhà cung cấp, Excel, mật khẩu, cảnh báo và nhật ký. |

## Phân bổ 20 phút

| Thời gian | Việc cần làm | Cách làm |
|---|---|---|
| 0–2 phút | Đọc đề | Gạch chân động từ như trình bày, so sánh, giải thích. Xác định đối tượng cô hỏi. |
| 2–5 phút | Lập dàn ý | Ghi mục đích, người tham gia, trình tự, điều kiện và kết quả. |
| 5–17 phút | Viết bài | Trả lời trực tiếp, giải thích theo thứ tự xử lý và dẫn một ví dụ trong KhoFlow. |
| 17–20 phút | Soát bài | Kiểm tra vai trò, thời điểm đổi tồn, số liệu và trường hợp bị từ chối. |

## Bốn ý cần nhớ

- **Dòng dữ liệu** · Trình duyệt → API → kiểm tra quyền → xử lý nghiệp vụ → MySQL → phản hồi → cập nhật giao diện.
- **Phiếu nhập** · Tạm → Chờ duyệt → Đã duyệt → tăng tồn. Giao diện tạo mới thực hiện lưu và gửi liên tiếp.
- **Phiếu xuất** · Đang lấy hàng → Chờ duyệt → Đã duyệt → giảm tồn. Lập danh sách lấy hàng chưa trừ tồn.
- **Ví dụ xuyên suốt** · Tồn đầu 0. Nhập 4 cuộn giá 10.000 đ và 8 cuộn giá 12.000 đ. Xuất lô đầu 4, lô sau 2. Kho còn 6 cuộn trị giá 72.000 đ.

## Đề tự luyện

Để tự luyện, hãy chọn một câu ở trang đề, che đáp án và viết trong 20 phút. Đối chiếu xem bài đã giải thích được vì sao, điều gì thay đổi và có ví dụ đúng hay chưa. Tên lớp và tên hàm chỉ để liên hệ với dự án, không cần chép mã nguồn.

01. [Câu 01](#cau-01) · Em hãy trình bày mục đích và nguyên lý hoạt động của website quản lý kho KhoFlow từ khi khởi động đến khi người dùng xem được tồn kho.
02. [Câu 02](#cau-02) · Tại sao dự án chia backend thành nhiều tầng? Hãy giải thích trách nhiệm của từng tầng qua một yêu cầu thêm hàng hóa.
03. [Câu 03](#cau-03) · Hãy giải thích quá trình đăng nhập, duy trì đăng nhập khi tải lại trang và đăng xuất. JWT có vai trò gì?
04. [Câu 04](#cau-04) · Phân biệt xác thực và phân quyền. Ba vai trò trong KhoFlow được làm gì? Vì sao chỉ ẩn menu là chưa đủ?
05. [Câu 05](#cau-05) · Hãy trình bày quy trình lập và duyệt phiếu nhập. Khi nào số lượng tồn kho tăng?
06. [Câu 06](#cau-06) · Hãy trình bày quy trình xuất kho và giải thích tại sao phải kiểm tra tồn cả lúc lập phiếu lẫn lúc duyệt.
07. [Câu 07](#cau-07) · FIFO và FEFO khác nhau thế nào? Hãy nêu cách chương trình chọn lô và giải thích vì sao còn hàng vẫn có thể không xuất được.
08. [Câu 08](#cau-08) · Nếu hai người cùng duyệt một phiếu hoặc hai phiếu cùng xuất một mặt hàng, chương trình bảo vệ tồn kho như thế nào?
09. [Câu 09](#cau-09) · Trình bày các quan hệ dữ liệu chính của hệ thống. Vì sao phải tách phiếu, dòng chi tiết và tồn lô?
10. [Câu 10](#cau-10) · So sánh trạng thái phiếu nhập và phiếu xuất. Phân biệt trả lại, hủy và duyệt. Ai được sửa phiếu?
11. [Câu 11](#cau-11) · Mã hàng và tên hàng có vai trò gì? Hai sản phẩm “Băng dán A4” và “Băng dán A5” có thể cùng tồn tại không?
12. [Câu 12](#cau-12) · Danh mục có tác dụng gì? Tại sao kho đã hết một mặt hàng nhưng vẫn có thể không xóa được mặt hàng đó?
13. [Câu 13](#cau-13) · Hệ thống tổ chức kệ, tầng, ô như thế nào? Điều gì xảy ra nếu hàng nhập chưa được phân bổ đủ vị trí?
14. [Câu 14](#cau-14) · Khi chuyển một phần hàng giữa hai ô trong cùng kho, chương trình xử lý lô và tổng tồn như thế nào?
15. [Câu 15](#cau-15) · Nếu hai nhà cung cấp dùng các mã khác nhau cho cùng một sản phẩm, hệ thống nhận diện hàng và xử lý khi quét QR ra sao?
16. [Câu 16](#cau-16) · Vì sao hệ thống cần nhập Excel? Hãy trình bày các bước xử lý và kết quả khi một dòng bị sai.
17. [Câu 17](#cau-17) · Trình bày cách cấp tài khoản, bắt buộc đổi mật khẩu lần đầu và khôi phục mật khẩu trong KhoFlow.
18. [Câu 18](#cau-18) · Giao diện tìm kiếm, lọc và cảnh báo tồn kho như thế nào? Vì sao số cảnh báo có thể khác tổng số trong từng bộ lọc?
19. [Câu 19](#cau-19) · Hệ thống tính nhập, xuất, tồn và giá trị tồn kho như thế nào? Minh họa bằng một mặt hàng có hai giá nhập khác nhau.
20. [Câu 20](#cau-20) · Khi có sai lệch tồn kho, làm thế nào biết ai đã thay đổi dữ liệu và thay đổi vào lúc nào?

## Đáp án tự luận

<a id="cau-01"></a>

### Câu 01 · Tổng quan hệ thống

**Em hãy trình bày mục đích và nguyên lý hoạt động của website quản lý kho KhoFlow từ khi khởi động đến khi người dùng xem được tồn kho.**

*Dàn ý* · React → API → Spring Boot → MySQL → giao diện

**Bài làm mẫu**

KhoFlow giúp doanh nghiệp biết mặt hàng nào còn bao nhiêu, thuộc lô nào, đang ở vị trí nào và đã thay đổi qua những phiếu nào. Hệ thống tách người lập phiếu và người duyệt để kiểm soát việc thay đổi tồn kho.

Mô hình gồm máy khách, máy chủ và cơ sở dữ liệu. Ở máy chủ, Spring Boot khởi động từ lớp `Application`, kết nối MySQL và dùng Hibernate để ánh xạ các lớp Java với bảng dữ liệu. Ở phía trình duyệt, React và TypeScript dựng giao diện. Khi phát triển, Vite phục vụ giao diện ở cổng 5173 và chuyển tiếp yêu cầu `/api` đến backend mặc định ở cổng 8081.

Khi mở web, ứng dụng hỏi máy chủ về người dùng hiện tại qua `/api/auth/me`. Nếu chưa có phiên hợp lệ, người dùng đăng nhập. Sau đó hệ thống hiện menu theo vai trò. Khi mở danh sách hàng hóa, giao diện yêu cầu dữ liệu hàng, danh mục, vị trí và tồn lô. Máy chủ kiểm tra quyền, truy vấn dữ liệu rồi trả JSON. React cập nhật trạng thái và hiển thị bảng.

> **Lưu ý** · Bản Docker đóng gói giao diện đã build vào ứng dụng Spring Boot. Hai cổng trên là cách chạy khi phát triển.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[Application.java](../backend/src/main/java/com/qlykho/Application.java) · [main.tsx](../frontend/src/main.tsx) · [App.tsx](../frontend/src/App.tsx) · [useInventoryPage.ts](../frontend/src/hooks/useInventoryPage.ts) · [vite.config.ts](../frontend/vite.config.ts) · [Dockerfile](../Dockerfile)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-02"></a>

### Câu 02 · Kiến trúc phân lớp

**Tại sao dự án chia backend thành nhiều tầng? Hãy giải thích trách nhiệm của từng tầng qua một yêu cầu thêm hàng hóa.**

*Dàn ý* · Nhận yêu cầu → kiểm tra nghiệp vụ → lưu → trả kết quả

**Bài làm mẫu**

Phân lớp giúp tách cách giao tiếp với trình duyệt khỏi quy tắc kho và cách lưu dữ liệu. API là giao diện trao đổi dữ liệu giữa các phần mềm. Controller tiếp nhận yêu cầu HTTP. Service xử lý nghiệp vụ và giao dịch. Repository cung cấp thao tác đọc, ghi. Entity ánh xạ với bảng trong MySQL. DTO mô tả dữ liệu cần trao đổi, chẳng hạn thông tin của một phiếu nhập.

Khi quản lý thêm hàng, giao diện gửi `POST /api/hang-hoa`. Sau khi Spring Security kiểm tra quyền, controller nhận thông tin hàng và có thể nhận thêm ảnh. Service xác định danh mục, kiểm tra dữ liệu, tên và mã hàng, đặt tồn ban đầu bằng 0, đặt trạng thái Hoạt động. Service dùng repository để tra cứu và `EntityManager.persist` để lưu hàng mới, rồi ghi nhật ký.

Thành công, máy chủ trả mã 201 kèm sản phẩm và giao diện tải lại danh sách. Nếu tên đã tồn tại, service báo lỗi nghiệp vụ. Bộ xử lý ngoại lệ chung đổi lỗi này thành phản hồi 400 để giao diện hiện thông báo. Việc tập trung quy tắc tại service giúp luồng nhập Excel dùng lại cùng cách kiểm tra.

> **Lưu ý** · Đừng khẳng định mọi API đều nhận DTO hoặc mọi thao tác lưu đều gọi `repository.save`. API thêm hàng là một ví dụ cụ thể.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[HangHoaController.java](../backend/src/main/java/com/qlykho/controller/HangHoaController.java) · [HangHoaService.java](../backend/src/main/java/com/qlykho/service/HangHoaService.java) · [HangHoaRepository.java](../backend/src/main/java/com/qlykho/repository/HangHoaRepository.java) · [HangHoa.java](../backend/src/main/java/com/qlykho/entity/HangHoa.java) · [ApiExceptionHandler.java](../backend/src/main/java/com/qlykho/controller/ApiExceptionHandler.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-03"></a>

### Câu 03 · Xác thực và JWT

**Hãy giải thích quá trình đăng nhập, duy trì đăng nhập khi tải lại trang và đăng xuất. JWT có vai trò gì?**

*Dàn ý* · BCrypt → JWT → cookie → bộ lọc → phiên bản token

**Bài làm mẫu**

Xác thực là xác định người đang gửi yêu cầu. Khi đăng nhập, máy chủ tìm tài khoản theo tên, dùng BCrypt đối chiếu mật khẩu với bản băm đã lưu, kiểm tra tài khoản đang hoạt động và tra vai trò. Nếu hợp lệ, `JwtService` đóng vai trò bộ cấp JWT (JSON Web Token), tạo token có chữ ký, chứa tên đăng nhập, thời điểm cấp, hạn dùng 8 giờ và phiên bản token.

Máy chủ đặt JWT vào cookie `accessToken` có thuộc tính HttpOnly. Trình duyệt tự gửi cookie trong các yêu cầu phù hợp. Khi tải lại trang, React gọi `/api/auth/me`. Bộ lọc xác thực kiểm tra chữ ký, hạn, trạng thái tài khoản và phiên bản token, rồi lấy vai trò hiện tại từ cơ sở dữ liệu để thiết lập quyền cho yêu cầu.

Khi đăng xuất, hệ thống tăng `tokenVersion` của tài khoản và xóa cookie. Vì phiên bản không còn khớp, các token cũ của tài khoản đó bị từ chối dù chưa hết 8 giờ. Do đó, dự án dùng JWT với chế độ không lưu phiên HTTP ở máy chủ nhưng vẫn kiểm tra cơ sở dữ liệu.

> **Lưu ý** · BCrypt dùng để băm mật khẩu. Chữ ký JWT giúp phát hiện token bị sửa. Token được đặt trong cookie và được loại khỏi phần JSON trả về.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[DangNhapController.java](../backend/src/main/java/com/qlykho/controller/DangNhapController.java) · [DangNhapService.java](../backend/src/main/java/com/qlykho/service/DangNhapService.java) · [JwtService.java](../backend/src/main/java/com/qlykho/service/JwtService.java) · [AuthCookie.java](../backend/src/main/java/com/qlykho/security/AuthCookie.java) · [JwtAuthenticationFilter.java](../backend/src/main/java/com/qlykho/security/JwtAuthenticationFilter.java) · [DangNhapResponse.java](../backend/src/main/java/com/qlykho/dto/DangNhapResponse.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-04"></a>

### Câu 04 · Phân quyền

**Phân biệt xác thực và phân quyền. Ba vai trò trong KhoFlow được làm gì? Vì sao chỉ ẩn menu là chưa đủ?**

*Dàn ý* · Danh tính → vai trò → quyền API → điều kiện nghiệp vụ

**Bài làm mẫu**

Xác thực trả lời người dùng là ai. Phân quyền xác định người đó được thực hiện thao tác nào. KhoFlow chuẩn hóa tên vai trò thành `ADMIN`, `MANAGER` và `EMPLOYEE`. Giao diện chọn menu theo vai trò, còn Spring Security xét phương thức HTTP và đường dẫn theo quy tắc khớp đầu tiên.

Admin quản lý tài khoản, nhân viên và xem nhật ký. Quản lý phụ trách hàng hóa, đối tác, kệ và di chuyển hàng. Nhân viên lập, sửa và gửi duyệt phiếu. Cả ba có quyền đọc hàng hóa, vị trí và thống kê tổng quan. Admin và Quản lý có quyền API quản lý danh mục, xem báo cáo chi tiết và xét duyệt phiếu.

Ẩn nút chỉ ảnh hưởng cách hiển thị. Một yêu cầu vẫn có thể tới máy chủ từ ứng dụng khác. Vì thế các API trực tiếp thêm, sửa, xóa hàng hóa và kệ chỉ cho Quản lý. Ngoài vai trò, service còn kiểm tra người lập và trạng thái phiếu trước khi cho sửa. Thông thường, thiếu xác thực nhận 401, có danh tính nhưng thiếu quyền nhận 403.

> **Lưu ý** · Menu duyệt chỉ hiện cho Quản lý. API duyệt cho cả Admin và Quản lý. Riêng luồng nhập, backend còn có nhánh tạo hàng khi gặp mã mới đủ dữ liệu, dù form thường chỉ cho chọn hàng đã có.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[AccountRole.java](../backend/src/main/java/com/qlykho/security/AccountRole.java) · [SecurityConfig.java](../backend/src/main/java/com/qlykho/security/SecurityConfig.java) · [Sidebar.tsx](../frontend/src/layout/Sidebar.tsx) · [Workspace.tsx](../frontend/src/pages/Workspace.tsx) · [PhieuNhapService.java](../backend/src/main/java/com/qlykho/service/PhieuNhapService.java) · [PhieuXuatService.java](../backend/src/main/java/com/qlykho/service/PhieuXuatService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-05"></a>

### Câu 05 · Quy trình nhập kho

**Hãy trình bày quy trình lập và duyệt phiếu nhập. Khi nào số lượng tồn kho tăng?**

*Dàn ý* · Người lập → dòng nhập → phân bổ → duyệt → tăng tồn

**Bài làm mẫu**

Nhân viên chọn nghiệp vụ nhập từ nhà cung cấp, khách trả hàng hoặc nhận chuyển kho. Tùy nghiệp vụ, phiếu cần nhà cung cấp đang hoạt động, khách hàng đang hoạt động hoặc tên kho đối ứng. Mỗi dòng ghi mã hàng, số lượng, đơn giá, mã lô, tình trạng và các ngày sản xuất, hạn dùng nếu có.

Hệ thống kiểm tra số lượng nguyên dương, đơn giá nguyên không âm, mã lô và ngày sản xuất nếu có. Ngày sản xuất không được sau ngày nhập hoặc sau hạn dùng. Nhân viên chọn vị trí, xem lại và gửi duyệt. Máy chủ lấy người lập theo tài khoản đăng nhập và tính tổng tiền bằng tổng số lượng nhân đơn giá từng dòng. Luồng tạo mới trên web lưu phiếu Tạm rồi chuyển ngay sang Chờ duyệt trong một yêu cầu.

Khi người có quyền duyệt, hệ thống kiểm tra phiếu còn chờ, hàng còn hoạt động, ô còn đủ chỗ và phù hợp. `SoKho.receive` ghi tồn theo lô, tăng tồn từng mặt hàng và phiếu chuyển sang Đã duyệt. Ví dụ, tồn đầu 0, nhập 4 cuộn giá 10.000 đồng và 8 cuộn giá 12.000 đồng. Phiếu trị giá 136.000 đồng, trước duyệt tồn 0, sau duyệt tồn 12.

> **Lưu ý** · Phiếu chờ duyệt đã có dữ liệu chi tiết và tổng tiền. Chỉ quyết định duyệt thành công mới cộng hàng vào kho.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[DocumentPage.tsx](../frontend/src/pages/DocumentPage.tsx) · [useDocumentForm.ts](../frontend/src/hooks/useDocumentForm.ts) · [PhieuNhapController.java](../backend/src/main/java/com/qlykho/controller/PhieuNhapController.java) · [PhieuNhapService.java](../backend/src/main/java/com/qlykho/service/PhieuNhapService.java) · [QuyTrinhKho.java](../backend/src/main/java/com/qlykho/service/QuyTrinhKho.java) · [SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-06"></a>

### Câu 06 · Quy trình xuất kho

**Hãy trình bày quy trình xuất kho và giải thích tại sao phải kiểm tra tồn cả lúc lập phiếu lẫn lúc duyệt.**

*Dàn ý* · Yêu cầu xuất → danh sách lấy → gửi → kiểm tra lại → trừ tồn

**Bài làm mẫu**

Nhân viên chọn xuất bán, trả nhà cung cấp, chuyển kho hoặc xuất hủy và nhập thông tin tương ứng. Phiếu phải có ít nhất một dòng hàng. Mã hàng phải tồn tại và không lặp trong cùng phiếu. Máy chủ kiểm tra số lượng, đơn giá, tính tổng tiền và tạo phiếu ở trạng thái Đang lấy hàng.

`SoKho.plan` tìm các lô đủ điều kiện và có vị trí hợp lệ. Hệ thống tạo danh sách lấy hàng ghi rõ mã hàng, lô, ô và lượng cần lấy. Nếu không đủ thì việc lập phiếu thất bại. Khi đã có danh sách, người lập gửi phiếu sang Chờ duyệt. Lúc này chưa trừ tồn.

Khi duyệt, hệ thống đối chiếu tổng cần lấy theo từng mã với yêu cầu xuất, kiểm tra lại vị trí, điều kiện lô, tồn lô và tồn tổng. Nếu còn phù hợp, `SoKho.issue` trừ cả hai mức tồn và phiếu chuyển sang Đã duyệt. Ví dụ, kho có 12 cuộn, xuất 6 cuộn giá 15.000 đồng thì phiếu trị giá 90.000 đồng và tồn sau duyệt là 6.

> **Lưu ý** · Danh sách lấy hàng chưa giữ chỗ. Trong thời gian chờ, một phiếu khác có thể đã xuất hàng hoặc lô có thể đã bị chuyển sang ô khác.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[PhieuXuatService.java](../backend/src/main/java/com/qlykho/service/PhieuXuatService.java) · [SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java) · [DongLayHang.java](../backend/src/main/java/com/qlykho/entity/DongLayHang.java) · [ChiTietPhieuXuatService.java](../backend/src/main/java/com/qlykho/service/ChiTietPhieuXuatService.java) · [DocumentDetailDialog.tsx](../frontend/src/components/documents/DocumentDetailDialog.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-07"></a>

### Câu 07 · Chọn lô xuất kho

**FIFO và FEFO khác nhau thế nào? Hãy nêu cách chương trình chọn lô và giải thích vì sao còn hàng vẫn có thể không xuất được.**

*Dàn ý* · Lọc lô hợp lệ → hạn dùng → ngày nhập → ID → lấy đủ

**Bài làm mẫu**

FIFO ưu tiên lô nhập trước. FEFO ưu tiên lô hết hạn trước để giảm nguy cơ hàng quá hạn. Với xuất bán và chuyển kho, KhoFlow ưu tiên FEFO. Nếu cùng hạn, hệ thống xét ngày nhập sớm hơn, sau đó xét ID lô. Lô không có hạn dùng xếp sau các lô có hạn.

Lô phải còn hàng, có vị trí lấy hợp lệ và nếu có ngày nhập thì ngày đó không được sau ngày xuất. Với xuất bán hoặc chuyển kho, lô phải Đạt và chưa quá hạn tại ngày muộn hơn giữa hôm nay và ngày xuất. Trả nhà cung cấp hoặc xuất hủy cho phép cả lô lỗi, hỏng, quá hạn và ưu tiên lô không Đạt.

Ví dụ, lô A nhập sau, có 4 cuộn và còn 3 ngày sử dụng. Lô B nhập trước, có 8 cuộn và còn 30 ngày. Nếu bán 6 cuộn hôm nay và cả hai lô đủ điều kiện, hệ thống chọn 4 từ A và 2 từ B. Nếu A đã quá hạn thì tổng tồn vẫn có thể là 12 nhưng chỉ bán được tối đa 8 cuộn từ B.

> **Lưu ý** · Thứ tự chọn lô căn cứ hạn dùng và ngày nhập. Danh sách đưa cho người đi lấy hàng lại được xếp theo khu vực, kệ, tầng và ô.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java) · [TonLo.java](../backend/src/main/java/com/qlykho/entity/TonLo.java) · [DongLayHangRepository.java](../backend/src/main/java/com/qlykho/repository/DongLayHangRepository.java) · [useDocumentPage.tsx](../frontend/src/hooks/useDocumentPage.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-08"></a>

### Câu 08 · Giao dịch và xử lý đồng thời

**Nếu hai người cùng duyệt một phiếu hoặc hai phiếu cùng xuất một mặt hàng, chương trình bảo vệ tồn kho như thế nào?**

*Dàn ý* · Giao dịch → khóa phiếu → khóa mã hàng → đọc lại → ghi hoặc hoàn tác

**Bài làm mẫu**

Giao dịch gom nhiều thay đổi liên quan thành một đơn vị xử lý. Các service phiếu dùng `@Transactional` với mức cô lập `READ_COMMITTED`, tránh đọc dữ liệu chưa được giao dịch khác xác nhận. Khi xét duyệt, hệ thống dùng khóa ghi `PESSIMISTIC_WRITE` trên phiếu, rồi mới kiểm tra trạng thái. Nếu hai người cùng duyệt một phiếu, người sau phải chờ. Khi người trước đã duyệt thành công, phiếu không còn ở trạng thái Chờ duyệt nên không được ghi lần nữa.

Nếu hai phiếu khác nhau cùng dùng một mặt hàng, chỉ khóa phiếu là chưa đủ. `SoKho` còn khóa các mặt hàng theo thứ tự mã thống nhất để giảm nguy cơ hai giao dịch giữ khóa và chờ lẫn nhau. Sau khi có khóa, hệ thống kiểm tra lại lô và số lượng khả dụng trước khi trừ.

Ví dụ, có 12 sản phẩm và hai phiếu đều muốn xuất 8. Sau khi một phiếu thành công, chỉ còn 4. Phiếu sau không đủ hàng nên bị từ chối. Nếu lỗi nghiệp vụ phát sinh giữa chừng và được ném ra khỏi giao dịch, các thay đổi dở dang trong cơ sở dữ liệu được hoàn tác.

> **Lưu ý** · Chỉ kiểm tra số lượng trên giao diện hoặc chỉ dùng `@Transactional` chưa giải thích được cách tránh trừ trùng. Cần nêu cả đối tượng bị khóa và điều kiện được kiểm tra lại.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[PhieuNhapRepository.java](../backend/src/main/java/com/qlykho/repository/PhieuNhapRepository.java) · [PhieuXuatRepository.java](../backend/src/main/java/com/qlykho/repository/PhieuXuatRepository.java) · [HangHoaRepository.java](../backend/src/main/java/com/qlykho/repository/HangHoaRepository.java) · [SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java) · [PhieuXuatService.java](../backend/src/main/java/com/qlykho/service/PhieuXuatService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-09"></a>

### Câu 09 · Thiết kế cơ sở dữ liệu

**Trình bày các quan hệ dữ liệu chính của hệ thống. Vì sao phải tách phiếu, dòng chi tiết và tồn lô?**

*Dàn ý* · Danh mục → hàng hóa · Phiếu → dòng hàng → lô và vị trí

**Bài làm mẫu**

Một vai trò có thể được gán cho nhiều tài khoản. Một tài khoản gắn với một hồ sơ nhân viên, mã nhân viên trong bảng tài khoản là duy nhất. Một nhân viên có thể lập nhiều phiếu. Một danh mục chứa nhiều hàng hóa. Nhà cung cấp và hàng hóa có quan hệ nhiều–nhiều thông qua bảng liên kết.

Phần đầu phiếu chứa dữ liệu chung như ngày, người lập, đối tác, tổng tiền và trạng thái. Mỗi dòng chi tiết chứa mã hàng, số lượng và đơn giá. Dòng nhập hiện dùng `DongNhapKho` với mã dòng riêng, nên cùng một mã hàng có thể xuất hiện ở nhiều lô trên một phiếu. Chi tiết xuất dùng khóa ghép gồm mã phiếu xuất và mã hàng. Một yêu cầu xuất có thể tạo nhiều dòng lấy hàng từ các lô khác nhau.

`HangHoa` lưu tổng tồn theo mã, còn `TonLo` lưu số còn lại, hạn dùng, tình trạng và vị trí cụ thể. Ví dụ, một sản phẩm có tổng 12 cuộn nhưng 4 ở ô A và 8 ở ô B. Chỉ biết tổng 12 sẽ không đủ thông tin để chọn đúng lô sắp hết hạn.

> **Lưu ý** · Phân bổ vị trí nhập là kế hoạch cất hàng. Tồn lô phản ánh lượng đã ghi nhận. Hai loại dữ liệu này phục vụ hai thời điểm khác nhau.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[TaiKhoan.java](../backend/src/main/java/com/qlykho/entity/TaiKhoan.java) · [NhaCungCap.java](../backend/src/main/java/com/qlykho/entity/NhaCungCap.java) · [DongNhapKho.java](../backend/src/main/java/com/qlykho/entity/DongNhapKho.java) · [PhanBoViTriNhap.java](../backend/src/main/java/com/qlykho/entity/PhanBoViTriNhap.java) · [TonLo.java](../backend/src/main/java/com/qlykho/entity/TonLo.java) · [ChiTietPhieuXuatId.java](../backend/src/main/java/com/qlykho/entity/ChiTietPhieuXuatId.java) · [DongLayHang.java](../backend/src/main/java/com/qlykho/entity/DongLayHang.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-10"></a>

### Câu 10 · Vòng đời phiếu

**So sánh trạng thái phiếu nhập và phiếu xuất. Phân biệt trả lại, hủy và duyệt. Ai được sửa phiếu?**

*Dàn ý* · Nhập bắt đầu Tạm · Xuất bắt đầu Đang lấy hàng · Cùng qua Chờ duyệt

**Bài làm mẫu**

Phiếu nhập bắt đầu ở trạng thái Tạm. Khi tạo mới trên giao diện, hệ thống thực hiện lưu và gửi duyệt liên tiếp. Phiếu xuất bắt đầu ở trạng thái Đang lấy hàng và phải có danh sách lấy hàng trước khi gửi. Cả hai loại sau khi gửi đều chuyển sang Chờ duyệt. Người lập không được sửa phiếu đang chờ.

Người xét duyệt có thể chấp nhận để ghi nhận tăng hoặc giảm tồn. Nếu cần điều chỉnh, backend có trạng thái Trả lại. Chỉ người lập được sửa phiếu nhập Tạm hoặc Trả lại, hay phiếu xuất Đang lấy hàng hoặc Trả lại. Lưu lại phiếu đưa nó về trạng thái ban đầu của loại tương ứng.

Hủy kết thúc phiếu mà không làm thay đổi tồn và không thuộc các trạng thái được sửa. Trong phiên bản hiện tại, nút Từ chối / Hủy phiếu trên giao diện gửi giá trị Đã hủy. Vì vậy, nếu nhân viên bị hủy phiếu và vẫn cần giao dịch đó, họ phải lập phiếu mới. Khi xét duyệt, hệ thống lưu người xét và thời điểm xử lý.

> **Lưu ý** · Trả lại và Đã hủy có hệ quả khác nhau. Backend hỗ trợ cả hai, nhưng nút từ chối đang hiển thị chọn nhánh hủy.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[QuyTrinhKho.java](../backend/src/main/java/com/qlykho/service/QuyTrinhKho.java) · [PhieuNhapService.java](../backend/src/main/java/com/qlykho/service/PhieuNhapService.java) · [PhieuXuatService.java](../backend/src/main/java/com/qlykho/service/PhieuXuatService.java) · [DocumentPage.tsx](../frontend/src/pages/DocumentPage.tsx) · [DocumentDetailDialog.tsx](../frontend/src/components/documents/DocumentDetailDialog.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-11"></a>

### Câu 11 · Mã hàng và tên hàng

**Mã hàng và tên hàng có vai trò gì? Hai sản phẩm “Băng dán A4” và “Băng dán A5” có thể cùng tồn tại không?**

*Dàn ý* · Mã định danh → kiểm tra tên → sinh mã → kiểm tra mã

**Bài làm mẫu**

Mã hàng là khóa chính để phân biệt sản phẩm và liên kết dữ liệu nhập, xuất, tồn. Tên giúp người dùng nhận biết và tìm kiếm. Trong phiên bản hiện tại, hệ thống còn kiểm tra trùng tên dù mã khác nhau. Khi so sánh, chương trình bỏ khoảng trắng đầu cuối thông thường và không phân biệt chữ hoa, chữ thường. Khi sửa, chương trình loại chính mã đang sửa khỏi phép kiểm tra.

Băng dán A4 và Băng dán A5 là hai tên khác nhau nên có thể lưu nếu mã của chúng khác nhau. Tuy nhiên, nếu để trống mã khi thêm trực tiếp, hệ thống lấy chữ cái đầu của các nhóm chữ trong tên danh mục và tên sản phẩm. Phần số 4 và 5 không tham gia. Với danh mục Văn phòng phẩm, cả hai đều có thể sinh ra `VPP-BDA`.

Vì vậy có thể đặt mã riêng `BD-A4` và `BD-A5`. Nếu nhập thêm mã `BD-03` nhưng tên vẫn là băng dán A4, hệ thống từ chối vì trùng tên. Mỗi mã hợp lệ được theo dõi tồn độc lập.

> **Lưu ý** · Mã hàng là khóa chính. Trong mã nguồn hiện tại, tên hàng được kiểm tra ở tầng nghiệp vụ, chưa thấy ràng buộc duy nhất cho tên như ở danh mục. Hai yêu cầu đồng thời vẫn là trường hợp cần lưu ý.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[HangHoa.java](../backend/src/main/java/com/qlykho/entity/HangHoa.java) · [HangHoaRepository.java](../backend/src/main/java/com/qlykho/repository/HangHoaRepository.java) · [MaHangHoa.java](../backend/src/main/java/com/qlykho/service/MaHangHoa.java) · [HangHoaService.java](../backend/src/main/java/com/qlykho/service/HangHoaService.java) · [PhieuNhapService.java](../backend/src/main/java/com/qlykho/service/PhieuNhapService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-12"></a>

### Câu 12 · Danh mục và vòng đời hàng hóa

**Danh mục có tác dụng gì? Tại sao kho đã hết một mặt hàng nhưng vẫn có thể không xóa được mặt hàng đó?**

*Dàn ý* · Phân nhóm → quản lý trạng thái → giữ lịch sử chứng từ

**Bài làm mẫu**

Danh mục giúp nhóm các sản phẩm để tìm kiếm, lập báo cáo và giới hạn những mặt hàng có thể cất trên từng kệ. Mỗi hàng hóa tham chiếu một danh mục bằng mã danh mục. Tên danh mục được kiểm tra trùng. Danh sách dùng để chọn khi thêm mới chỉ lấy danh mục đang hoạt động.

Ngừng hoạt động là thay đổi trạng thái và giữ lại dữ liệu. Khi ngừng một danh mục, hệ thống hạn chế gán mới vào danh mục đó. Hàng hóa cũ có thể giữ nguyên danh mục khi chỉnh sửa. Ngừng một mặt hàng là thao tác riêng. Hệ thống kiểm tra trạng thái hàng khi nhập và xuất để chặn hàng đã ngừng.

Xóa hàng là loại bỏ bản ghi. Trước khi xóa, service kiểm tra sự tồn tại của lô, dòng nhập và chi tiết xuất liên quan. Một mặt hàng đã xuất hết có số tồn bằng 0 nhưng vẫn có lịch sử phiếu, nên yêu cầu xóa vẫn bị từ chối. Ngừng hoạt động giúp bảo toàn khả năng tra cứu các giao dịch cũ.

> **Lưu ý** · Trạng thái Hoạt động và số lượng tồn là hai thuộc tính độc lập. Mặt hàng vừa tạo có thể hoạt động dù tồn bằng 0. Màn hình danh sách hiện dùng nút ngừng hoặc kích hoạt.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[DanhMuc.java](../backend/src/main/java/com/qlykho/entity/DanhMuc.java) · [DanhMucService.java](../backend/src/main/java/com/qlykho/service/DanhMucService.java) · [HangHoaService.java](../backend/src/main/java/com/qlykho/service/HangHoaService.java) · [SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java) · [InventoryPage.tsx](../frontend/src/pages/InventoryPage.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-13"></a>

### Câu 13 · Kệ và phân bổ vị trí

**Hệ thống tổ chức kệ, tầng, ô như thế nào? Điều gì xảy ra nếu hàng nhập chưa được phân bổ đủ vị trí?**

*Dàn ý* · Kệ → tầng → ô → sức chứa → kiểm tra lại khi duyệt

**Bài làm mẫu**

Mỗi kệ có mã, số tầng, số ô mỗi tầng, sức chứa mỗi ô và danh mục được phép lưu. Khi tạo kệ, hệ thống sinh các ô theo từng tầng. Ví dụ, kệ K1 gồm 4 tầng và 5 ô mỗi tầng có 20 ô. Nếu mỗi ô chứa 50 đơn vị, sức chứa lý thuyết là 1.000. Mã `K1-T2-03` chỉ ô thứ 3, tầng 2, kệ K1.

Khi nhập, giao diện gợi ý ô dựa vào danh mục, mã hàng, tình trạng lô và chỗ còn trống. Khi duyệt, máy chủ kiểm tra lại để tránh dùng ô đã đầy hoặc đã dành cho mặt hàng khác. Không trộn hàng khác mã hoặc khác tình trạng trong cùng ô. Kệ có danh sách danh mục rỗng thì không giới hạn theo danh mục.

Nếu nhập 12 nhưng chỉ phân bổ 10, phiên bản hiện tại vẫn cho phép duyệt khi các điều kiện khác đều hợp lệ. Hệ thống ghi 10 ở ô đã chọn, 2 vào bản ghi tồn lô chưa có vị trí và cộng tổng 12. Hai đơn vị chưa có ô sẽ bị bỏ qua khi lập danh sách lấy hàng.

> **Lưu ý** · Tổng phân bổ được phép nhỏ hơn hoặc bằng lượng nhập. Khi sửa hoặc xóa kệ, hệ thống còn kiểm tra ô đang sử dụng và sức chứa mới.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[ViTriKhoService.java](../backend/src/main/java/com/qlykho/service/ViTriKhoService.java) · [useDocumentForm.ts](../frontend/src/hooks/useDocumentForm.ts) · [PhieuNhapService.java](../backend/src/main/java/com/qlykho/service/PhieuNhapService.java) · [SoKho.java](../backend/src/main/java/com/qlykho/service/SoKho.java) · [DocumentReviewStep.tsx](../frontend/src/components/document-form/DocumentReviewStep.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-14"></a>

### Câu 14 · Chuyển vị trí

**Khi chuyển một phần hàng giữa hai ô trong cùng kho, chương trình xử lý lô và tổng tồn như thế nào?**

*Dàn ý* · Kiểm tra nguồn → kiểm tra đích → đổi vị trí hoặc tách lô → bảo toàn tổng

**Bài làm mẫu**

Chuyển vị trí là sắp xếp lại hàng đang có trong kho. Quản lý chọn sản phẩm, ô nguồn, ô đích và số lượng. Máy chủ khóa mặt hàng và danh sách vị trí kho, kiểm tra hai ô khác nhau, số lượng chuyển dương và không vượt số còn tại ô nguồn.

Ô đích phải tồn tại, cho phép danh mục của sản phẩm, đủ sức chứa và không xung đột với hàng hoặc tình trạng lô đang có. Nếu chuyển hết một bản ghi tồn lô, hệ thống cập nhật vị trí của bản ghi đó. Nếu chuyển một phần, hệ thống tách phần chuyển thành bản ghi mới, giữ thông tin nguồn nhập, mã lô, hạn dùng và tình trạng, rồi giảm lượng tương ứng ở bản ghi cũ.

Ví dụ, ô A có một lô 12 cuộn và ô B trống. Chuyển 5 cuộn sang B thì A còn 7, B có 5 và tổng sản phẩm vẫn bằng 12. Nếu B chỉ còn chỗ cho 3 cuộn, yêu cầu bị từ chối. Khi chuyển hết hàng khỏi ô chính, trường vị trí chính được cập nhật sang ô đích.

> **Lưu ý** · Chuyển giữa hai ô trong kho khác với nghiệp vụ Chuyển kho trên phiếu nhập hoặc xuất. Việc đổi ô không làm tăng hay giảm tổng tồn.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[StorageSlotDialog.tsx](../frontend/src/components/storage/StorageSlotDialog.tsx) · [useStoragePage.ts](../frontend/src/hooks/useStoragePage.ts) · [ViTriKhoController.java](../backend/src/main/java/com/qlykho/controller/ViTriKhoController.java) · [ViTriKhoService.java](../backend/src/main/java/com/qlykho/service/ViTriKhoService.java) · [TonLo.java](../backend/src/main/java/com/qlykho/entity/TonLo.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-15"></a>

### Câu 15 · Đối tác, SKU và QR

**Nếu hai nhà cung cấp dùng các mã khác nhau cho cùng một sản phẩm, hệ thống nhận diện hàng và xử lý khi quét QR ra sao?**

*Dàn ý* · Mã nhà cung cấp → ánh xạ mã nội bộ → xác nhận → dòng phiếu

**Bài làm mẫu**

KhoFlow dùng mã hàng nội bộ để quản lý tồn và cho phép lưu mã riêng của từng nhà cung cấp. Một nhà cung cấp có thể cung cấp nhiều mặt hàng, một mặt hàng có thể có nhiều nhà cung cấp. Trước khi gán SKU, sản phẩm phải được liên kết với nhà cung cấp đó. Trong cùng một nhà cung cấp, một SKU không được gắn với hai mặt hàng khác nhau.

Khi quét QR bằng camera hoặc ảnh, giao diện đọc chuỗi mã hoặc dữ liệu JSON. Ở luồng nhập từ nhà cung cấp, hệ thống tra SKU, xét nhà cung cấp đang hoạt động và lọc theo nhà cung cấp đã chọn. Nếu còn nhiều kết quả không thể xác định duy nhất thì yêu cầu người dùng chọn lại. Khi tìm được hàng, hệ thống hiển thị thông tin để xác nhận.

Ví dụ, nhà cung cấp A dùng `A-01`, nhà cung cấp B dùng `B-90`. Nếu cả hai cùng ánh xạ tới `BD-A4`, nhập từ bên nào cũng theo dõi trên cùng mã kho. Từng lần nhập vẫn có thể có mã lô, đơn giá và hạn dùng riêng.

> **Lưu ý** · Quét QR hỗ trợ điền phiếu. Tồn chỉ đổi khi duyệt. SKU của nhà cung cấp dùng để tra mã kho, còn mã lô phân biệt những đợt hàng của cùng sản phẩm.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[NhaCungCap.java](../backend/src/main/java/com/qlykho/entity/NhaCungCap.java) · [MaHangNhaCungCap.java](../backend/src/main/java/com/qlykho/entity/MaHangNhaCungCap.java) · [NhaCungCapService.java](../backend/src/main/java/com/qlykho/service/NhaCungCapService.java) · [QRScanner.tsx](../frontend/src/components/QRScanner.tsx) · [documentForm.ts](../frontend/src/utils/documentForm.ts) · [useDocumentForm.ts](../frontend/src/hooks/useDocumentForm.ts)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-16"></a>

### Câu 16 · Nhập dữ liệu Excel

**Vì sao hệ thống cần nhập Excel? Hãy trình bày các bước xử lý và kết quả khi một dòng bị sai.**

*Dàn ý* · Đọc tệp → kiểm tra cấu trúc → kiểm tra nghiệp vụ → lưu trong giao dịch

**Bài làm mẫu**

Nhập Excel giúp thêm nhiều bản ghi cùng lúc và giảm thao tác lặp. Quản lý nhập hàng hóa, Admin nhập tài khoản. Backend dùng Apache POI để đọc tệp `.xlsx` tối đa 50 MB, yêu cầu đúng một trang tính, đúng năm tiêu đề theo thứ tự, bỏ qua dòng trống và từ chối ô công thức trong dữ liệu được đọc.

Với hàng hóa, năm cột là mã hàng hóa, tên hàng hóa, đơn vị tính, đơn giá, danh mục. Mỗi tệp tối đa 1.000 sản phẩm. Sau khi chuyển từng dòng thành đối tượng, service dùng lại quy tắc thêm hàng, gồm kiểm tra danh mục, trùng tên và trùng mã. Với tài khoản, năm cột là họ tên, tên đăng nhập, email, số điện thoại và vai trò. Số điện thoại cần để dạng văn bản để giữ số 0 đầu.

Ví dụ, dòng 2 là mặt hàng hợp lệ nhưng dòng 3 trùng tên. Service báo lỗi kèm số dòng. Do cả đợt nhập hàng chạy trong một giao dịch, thay đổi cơ sở dữ liệu của dòng 2 cũng được hoàn tác. Người dùng sửa tệp rồi nhập lại.

> **Lưu ý** · Nhập danh sách hàng hóa từ Excel tạo mặt hàng với tồn ban đầu 0. Nghiệp vụ nhập kho bằng phiếu mới làm tăng tồn khi duyệt.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[ExcelHangHoa.java](../backend/src/main/java/com/qlykho/service/ExcelHangHoa.java) · [HangHoaService.java](../backend/src/main/java/com/qlykho/service/HangHoaService.java) · [ExcelTaiKhoan.java](../backend/src/main/java/com/qlykho/service/ExcelTaiKhoan.java) · [TaiKhoanService.java](../backend/src/main/java/com/qlykho/service/TaiKhoanService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-17"></a>

### Câu 17 · Tài khoản và mật khẩu

**Trình bày cách cấp tài khoản, bắt buộc đổi mật khẩu lần đầu và khôi phục mật khẩu trong KhoFlow.**

*Dàn ý* · Admin tạo → mật khẩu tạm → đổi bắt buộc → sử dụng theo quyền

**Bài làm mẫu**

Trong luồng tạo tài khoản trên web, Admin nhập thông tin người dùng và chọn vai trò Nhân viên hoặc Quản lý. Máy chủ kiểm tra thông tin bắt buộc, tên đăng nhập, email và số điện thoại. Hệ thống liên kết tài khoản với hồ sơ nhân viên, sinh mật khẩu ngẫu nhiên, lưu bản băm BCrypt, bật cờ yêu cầu đổi mật khẩu và gửi thông tin đăng nhập qua email.

Sau khi đăng nhập bằng mật khẩu tạm, giao diện hiển thị màn hình đổi mật khẩu. Bộ lọc ở máy chủ chỉ cho tài khoản đang bị yêu cầu đổi mật khẩu truy cập các đường dẫn lấy danh tính, đổi mật khẩu và đăng xuất. Mật khẩu mới phải có ít nhất 8 ký tự, trùng với lần xác nhận và khác mật khẩu được cấp. Hệ thống băm mật khẩu mới rồi tắt cờ bắt buộc đổi.

Khi quên mật khẩu, người dùng cung cấp tên đăng nhập và email. Nếu tài khoản hoạt động và email khớp với hồ sơ, hệ thống cấp mật khẩu tạm mới qua email rồi yêu cầu đổi lại. Thông báo chung giúp hạn chế tiết lộ tài khoản nào tồn tại.

> **Lưu ý** · Màn hình hồ sơ cá nhân dùng danh tính đang đăng nhập để tìm nhân viên. Việc cập nhật hồ sơ và việc Admin thay đổi vai trò là hai quyền riêng.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[TaiKhoanService.java](../backend/src/main/java/com/qlykho/service/TaiKhoanService.java) · [DangNhapService.java](../backend/src/main/java/com/qlykho/service/DangNhapService.java) · [JwtAuthenticationFilter.java](../backend/src/main/java/com/qlykho/security/JwtAuthenticationFilter.java) · [ChangePasswordDialog.tsx](../frontend/src/components/ChangePasswordDialog.tsx) · [NhanVienService.java](../backend/src/main/java/com/qlykho/service/NhanVienService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-18"></a>

### Câu 18 · Tìm kiếm và cảnh báo

**Giao diện tìm kiếm, lọc và cảnh báo tồn kho như thế nào? Vì sao số cảnh báo có thể khác tổng số trong từng bộ lọc?**

*Dàn ý* · Tải dữ liệu → chuẩn hóa → lọc theo mã → đếm và phân trang

**Bài làm mẫu**

Trang hàng hóa lấy danh sách sản phẩm và tồn lô từ máy chủ. React lưu dữ liệu và điều kiện tìm kiếm trong trạng thái của giao diện. Khi tìm, hệ thống bỏ khoảng trắng đầu cuối, chuyển chữ thường, bỏ dấu tiếng Việt và đổi đ thành d. Vì vậy, người dùng có thể gõ “bang dan” để tìm “Băng dán”. Giao diện lọc thêm theo mã, danh mục và trạng thái rồi hiển thị 10 sản phẩm mỗi trang.

Trên giao diện, hết hàng là tồn 0, sắp hết là còn từ 1 đến 5. Bộ lọc Còn hàng lấy mọi sản phẩm có tồn dương, nên có thể bao gồm cả hàng sắp hết. Cảnh báo hạn dùng xét những lô còn hàng, có hạn sử dụng không muộn hơn 7 ngày kể từ hôm nay theo ngày Việt Nam, kể cả lô đã quá hạn.

Trang Tổng quan đếm mỗi mặt hàng một lần nếu tồn tối đa 5 hoặc có lô thuộc diện cảnh báo hạn. Ví dụ, một mã còn 3 sản phẩm và có hai lô gần hết hạn vẫn chỉ đóng góp một vào tổng cảnh báo. Cộng các nhóm riêng sẽ dễ đếm trùng.

> **Lưu ý** · Ở API tra cứu tồn riêng, nhãn Còn hàng dùng điều kiện lớn hơn 5. Cần nói rõ đang giải thích bộ lọc trên màn hình hay API tra cứu.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[InventoryPage.tsx](../frontend/src/pages/InventoryPage.tsx) · [useInventoryPage.ts](../frontend/src/hooks/useInventoryPage.ts) · [search.ts](../frontend/src/utils/search.ts) · [inventoryAlerts.ts](../frontend/src/utils/inventoryAlerts.ts) · [DashboardPage.tsx](../frontend/src/pages/DashboardPage.tsx) · [HangHoaService.java](../backend/src/main/java/com/qlykho/service/HangHoaService.java)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-19"></a>

### Câu 19 · Thống kê và giá trị tồn

**Hệ thống tính nhập, xuất, tồn và giá trị tồn kho như thế nào? Minh họa bằng một mặt hàng có hai giá nhập khác nhau.**

*Dàn ý* · Phiếu đã duyệt → cộng số lượng → tồn cuối kỳ → giá vốn từng lô

**Bài làm mẫu**

Báo cáo cộng số lượng từ các dòng phiếu đã duyệt theo ngày chứng từ, có thể lọc khoảng ngày và danh mục. Tổng số phiếu đếm các mã phiếu khác nhau. Một phiếu có hai dòng vẫn chỉ là một phiếu. Biểu đồ tính tồn lũy kế theo nguyên tắc tồn cuối kỳ bằng tồn đầu kỳ cộng nhập trong kỳ trừ xuất trong kỳ.

Giá trị tồn hiện tại được tính riêng theo lô. Hệ thống lấy số còn lại của từng lô nhân với đơn giá nhập của dòng nhập gốc, rồi cộng theo danh mục. Phần hàng không xác định được giá vốn được thống kê riêng. Báo cáo xếp hạng 5 sản phẩm xuất nhiều nhất dựa trên số lượng xuất.

Ví dụ, tồn đầu bằng 0. Nhập 4 cuộn giá 10.000 đồng và 8 cuộn giá 12.000 đồng. Sau đó xuất hết 4 cuộn của lô đầu và 2 cuộn của lô sau. Tồn cuối là 0 + 12 − 6 = 6 cuộn. Sáu cuộn đều thuộc lô sau nên giá trị còn lại là 6 × 12.000 = 72.000 đồng.

> **Lưu ý** · Nếu giá bán là 15.000 đồng thì phiếu xuất trị giá 90.000 đồng. Giá bán này không dùng để định giá sáu cuộn còn lại. Báo cáo giá trị tồn phản ánh hiện tại.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[ThongKeService.java](../backend/src/main/java/com/qlykho/service/ThongKeService.java) · [DongNhapKhoRepository.java](../backend/src/main/java/com/qlykho/repository/DongNhapKhoRepository.java) · [ChiTietPhieuXuatRepository.java](../backend/src/main/java/com/qlykho/repository/ChiTietPhieuXuatRepository.java) · [PhieuNhapRepository.java](../backend/src/main/java/com/qlykho/repository/PhieuNhapRepository.java) · [ReportsPage.tsx](../frontend/src/pages/ReportsPage.tsx)

</details>

[Về trang đề](#đề-tự-luyện)

<a id="cau-20"></a>

### Câu 20 · Nhật ký và truy vết

**Khi có sai lệch tồn kho, làm thế nào biết ai đã thay đổi dữ liệu và thay đổi vào lúc nào?**

*Dàn ý* · Người thực hiện → hành động → dữ liệu trước và sau → đối chiếu chứng từ

**Bài làm mẫu**

Nhật ký thao tác giúp truy vết các thay đổi quan trọng. Khi xử lý những nghiệp vụ có ghi nhật ký, service lấy danh tính đang được xác thực trong Spring Security, tra tài khoản, hồ sơ và vai trò. Hệ thống lưu thời gian, người thực hiện, phân hệ, hành động, bản ghi bị tác động, mô tả và dữ liệu trước hoặc sau dưới dạng JSON tùy thao tác.

Ví dụ, khi quản lý duyệt một phiếu xuất, nhật ký đổi trạng thái ghi nhận phiếu đã chuyển từ Chờ duyệt sang Đã duyệt. Admin có thể lọc phân hệ Phiếu xuất, hành động, người thực hiện và khoảng thời gian. Máy chủ sắp bản ghi mới trước và trả kết quả theo trang. Giao diện mặc định yêu cầu 20 bản ghi mỗi trang.

Để kiểm tra vì sao tồn giảm 6 cuộn, cần tìm phiếu đã duyệt, đối chiếu dòng yêu cầu xuất, danh sách lấy hàng, mã lô và số còn lại. Nhật ký cho biết ai duyệt và thời điểm duyệt. Chi tiết phiếu mới cho biết mã hàng nào và số lượng bao nhiêu.

> **Lưu ý** · Nhật ký do các service gọi ghi ở từng nghiệp vụ. Một bản ghi đổi trạng thái không nhất thiết chứa toàn bộ số tồn trước và sau của từng lô.

<details>
<summary>Đối chiếu với mã nguồn dự án</summary>

[NhatKyThaoTacService.java](../backend/src/main/java/com/qlykho/service/NhatKyThaoTacService.java) · [NhatKyThaoTacRepository.java](../backend/src/main/java/com/qlykho/repository/NhatKyThaoTacRepository.java) · [AuditLogsPage.tsx](../frontend/src/pages/AuditLogsPage.tsx) · [PhieuXuatService.java](../backend/src/main/java/com/qlykho/service/PhieuXuatService.java) · [ChiTietPhieuXuatService.java](../backend/src/main/java/com/qlykho/service/ChiTietPhieuXuatService.java)

</details>

[Về trang đề](#đề-tự-luyện)
