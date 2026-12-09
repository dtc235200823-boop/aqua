# Cấu hình Supabase cho AquaSmart

Chế độ **Mở demo có dữ liệu mẫu** chạy cục bộ. Dùng hướng dẫn này khi cần đăng nhập và lưu dữ liệu trên Supabase.

1. Tạo hoặc chọn dự án Supabase của bạn. Mở phần cấu hình API, sao chép **Project URL** và **publishable key** hoặc **anon key**, rồi điền vào `supabase-config.js`. Dùng khóa dành cho trình duyệt. Giữ các khóa bí mật của máy chủ ngoài mã giao diện.
2. Trong **SQL Editor**, chạy toàn bộ `supabase/schema.sql`. Tệp tạo bảng hoặc cập nhật ràng buộc cho bản cũ, bổ sung khóa dữ liệu `aquasmart-production`, `aquasmart-tasks` và `aquasmart-incidents`, rồi thiết lập các chính sách RLS. Các bản ghi cũ vẫn nằm trong bảng của tài khoản tương ứng.
3. Trong **Authentication → URL Configuration**, đặt **Site URL** theo địa chỉ website và thêm đường dẫn đầy đủ đến `auth.html` trong **Redirect URLs**. Khi chạy qua launcher cục bộ, URL chuyển hướng dùng `http://127.0.0.1:4173/auth.html`.
4. Tạo tài khoản. Nếu đã bật xác thực email, người dùng cần xác nhận email để đăng nhập. Tài khoản mới được xem dữ liệu của mình. Chủ dự án Supabase cấp quyền ghi cho tài khoản tin cậy bằng trường `role: "admin"` trong **app metadata** qua thao tác quản trị. Đăng xuất rồi đăng nhập lại để nhận quyền mới. Chính sách RLS kiểm tra app metadata và ID người dùng ở phía máy chủ.
5. Khi cập nhật bản đã triển khai, tải bộ tệp giao diện mới lên host tĩnh và kiểm tra với tài khoản Viewer và Admin. Mục AI qua Ollama chỉ hiện khi chạy `server.mjs` đã cấu hình mô hình trên máy cục bộ.

Mỗi tài khoản có vùng dữ liệu riêng. Trình duyệt hiện tại thực hiện các thao tác ghi theo thứ tự. Nhật ký sản xuất và lịch công việc phát hiện phiên chỉnh sửa dựa trên dữ liệu cũ và yêu cầu tải lại trước khi thử lại.

