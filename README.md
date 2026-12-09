# AquaSmart v5.2 — Quản lý nuôi trồng thủy sản

AquaSmart gom hồ sơ ao, số đo chất lượng nước, nhật ký chăm sóc và nhật ký sản xuất vào một website. Người vận hành có thể theo dõi một vụ từ ngày thả giống đến lúc thu hoạch, đối chiếu lượng thức ăn đã dùng với tồn kho, dự báo số ngày dùng thức ăn còn lại, xem hồ sơ vận hành theo từng ao, sao lưu dữ liệu demo và xuất báo cáo CSV.

## Điểm mới trong v5.2

- **Dự báo tồn kho theo mức cho ăn.** Trong **Sản xuất → Dự báo tồn kho theo mức cho ăn**, hệ thống tính mức tiêu thụ trung bình mỗi ngày theo chu kỳ 7, 14 hoặc 30 ngày gần nhất, ước tính số ngày dùng còn lại, ngày dự kiến hết kho và cảnh báo khi tồn kho còn từ 7 ngày trở xuống. Có ô thử nghiệm mức cho ăn dự kiến (kg/ngày) để kiểm tra nhanh kịch bản trước khi nhập thêm cám.
- **Hồ sơ vận hành theo từng ao.** Từ **Tổng quan** hoặc **Quản lý ao**, chọn tên ao hoặc nút **Hồ sơ** để mở toàn bộ lịch sử vận hành của ao đó: thông số nước hiện tại, vụ đang nuôi và mật độ thả, các vụ đã thu hoạch kèm mã QR, dòng thời gian hợp nhất (sản xuất, đo nước, sự cố, công việc, nhật ký) và nút **Xuất CSV hồ sơ ao**.
- **Sao lưu dữ liệu demo và mốc trình diễn.** Trong **Cài đặt**, người trình bày có thể tải toàn bộ dữ liệu demo thành tệp `.json` để chuyển sang máy khác, xem trước và khôi phục từ tệp sao lưu, lưu nhanh **Mốc trình diễn** trên trình duyệt để quay lại trạng thái chuẩn trước buổi thuyết trình, hoặc đặt lại dữ liệu demo mặc định.

Bản 4.1 thêm chuyển động ngắn trên bảng tổng quan, hội thoại, hộp QR và thông báo. Khi chạy mô phỏng DO, từng cột mới tăng từ chân cột và cảnh báo đổi màu theo mức. Website tự tắt hiệu ứng khi thiết bị bật giảm chuyển động.

## Đọc biểu đồ và tương tác

- Ở **Tổng quan → Diễn biến môi trường nước**, chọn DO, pH hoặc nhiệt độ, rồi chọn ao và khoảng 7, 14 hoặc 30 ngày. Mỗi điểm dùng lần đo cuối của từng ao trong ngày. Nếu chọn tất cả ao, ứng dụng tính trung bình các ao có dữ liệu. Khoảng thiếu số đo được để trống. Số đo mô phỏng chỉ được gộp khi bật ô tương ứng.
- Rê chuột, chạm hoặc dùng phím mũi tên trên biểu đồ để đọc từng ngày. Có thể mở **Xem bảng số liệu theo ngày** để đối chiếu số đọc và số ao có dữ liệu.
- Ở **Báo cáo**, chọn một cột tháng để mở đúng tháng trong biểu mẫu cập nhật. Các nhóm sản lượng, sinh trưởng và chi phí dùng thang riêng. Chuyển động của cột tôn trọng cài đặt **Giảm chuyển động** của thiết bị.

## Quét QR để mở hồ sơ trên điện thoại

1. Cho máy tính và điện thoại vào **cùng Wi‑Fi**, rồi mở `MO-DEMO.cmd` trên máy tính. Máy chủ phát địa chỉ hồ sơ qua mạng cục bộ. Nếu Windows hỏi quyền, chỉ cho phép Node.js trên **mạng riêng** mà bạn tin cậy.
2. Vào **Sản xuất → Vụ nuôi → Mã QR**. Chọn **Mở trang hồ sơ** và địa chỉ **Cùng Wi‑Fi**. Quét bằng ứng dụng camera hoặc trình quét QR. Giữ máy chủ mở trong lúc quét.
3. Nếu thấy nhiều địa chỉ, chọn IP của Wi‑Fi đang dùng. Một số mạng khách chặn các thiết bị truy cập lẫn nhau. Có thể lấy địa chỉ từ nút **Sao chép liên kết** để kiểm tra hoặc chuyển sang **Tóm tắt ngoại tuyến**. Mặc định trang quản lý dùng cổng 4173, trang hồ sơ dùng 4174.

**Mở ngoài cùng Wi‑Fi.** Đưa bốn tệp `trace.html`, `harvest.js`, `styles.css` và `theme.css` lên một host tĩnh HTTPS, ví dụ GitHub Pages. Trong PowerShell đặt `$env:AQUASMART_TRACE_URL = "https://ten-mien-cua-ban/trace.html"` trước khi chạy `node server.mjs`, rồi mở lại hộp QR để chọn **Trang web HTTPS**. Mã chứa tóm tắt ở phần sau dấu `#`; trình duyệt đọc phần đó để dựng hồ sơ. Máy chủ chia sẻ cục bộ chỉ phục vụ trang hồ sơ và các tệp cần để hiển thị. Đặt `AQUASMART_LAN_QR=0` nếu chỉ muốn dùng URL HTTPS hoặc quét ngoại tuyến. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [MDN về phần fragment trong URL](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment)

## Hỏi về khái niệm trong dự án

Mở **Trợ lý ao nuôi** và hỏi bằng tiếng Việt có dấu hoặc không dấu. Các chủ đề gồm DO, pH, nhiệt độ, FCR, tỷ lệ sống, sinh khối, thả giống, mật độ thả, vụ nuôi, thu hoạch, tồn kho, FIFO, chi phí thức ăn, cảnh báo, đo lại và truy xuất QR. Câu trả lời có ví dụ khi cần và dẫn tới màn hình liên quan. Chức năng này có sẵn khi chạy cục bộ.

- **“DO và pH là gì?”** giải thích cả hai khái niệm.
- **“Tinh FCR nhu the nao?”** cho công thức đang dùng trong báo cáo và một ví dụ.
- **“Ao nào có DO thấp nhất?”** tra cứu số đo đã lưu của các ao.
- **“DO trung bình 7 ngày của Ao Tôm 03?”** tính từ các lần đo trong khoảng chọn và ghi số bản ghi được dùng. Trợ lý bỏ mẫu cảm biến mô phỏng khỏi thống kê, trừ khi câu hỏi có cụm **“mô phỏng”**.
- Hỏi tiếp **“Còn pH thì sao?”** trong cùng cuộc hỏi để lấy số đo pH mới nhất của ao vừa nêu. Nút **Cuộc hỏi mới** xóa ngữ cảnh.

Các câu trả lời khái niệm có thể mở tài liệu FAO có liên quan. Nội dung tham khảo đã được chọn sẵn trong ứng dụng. Tra cứu số đo dùng nhật ký trong AquaSmart, có liên kết tới bản ghi khi xác định được bản ghi nguồn.

Tham khảo khái niệm và cách tính trong tài liệu [FAO về quản lý thức ăn và FCR](https://www.fao.org/fishery/docs/CDrom/T583/root/19.pdf#page=4) và [FAO về chất lượng nước](https://www.fao.org/fishery/docs/CDrom/aquaculture/a0844t/docrep/009/T1623E/T1623E03.htm).

## Chạy demo trong một phút

1. Giải nén toàn bộ ZIP. Máy cần [Node.js 22 trở lên](https://nodejs.org/).
2. Trên Windows, mở `MO-DEMO.cmd`. Hoặc mở terminal trong thư mục đã giải nén và chạy `node server.mjs`.
3. Mở [bản demo có dữ liệu mẫu](http://127.0.0.1:4173/index.html?demo=1). Nếu đang ở màn hình đăng nhập, chọn **Mở demo có dữ liệu mẫu**.
4. Giữ cửa sổ terminal mở trong lúc trình diễn. Bấm **Ctrl+C** để dừng máy chủ.

Demo có sẵn ba ao, một tuần số đo mẫu, một vụ đang nuôi, hai vụ đã thu hoạch để so sánh và tồn kho thức ăn. Chế độ này chạy trên máy và lưu dữ liệu theo trình duyệt, địa chỉ và cổng. Tải lại trang để kiểm tra thay đổi. Nếu đang dùng dữ liệu demo cũ và muốn xem đủ vụ mẫu v4, hãy mở một cửa sổ riêng tư mới ở địa chỉ demo.

## Trình diễn năm tính năng mới trong v4

1. Mở **Giám sát môi trường → Cảm biến DO**, chọn **Ao Tôm 03** và bấm **Chạy mô phỏng**. Biểu đồ hiện bảy mẫu, DO giảm từ 7,2 xuống 2,9 mg/L. Kịch bản chỉ xuất hiện trong demo. Bấm **Lưu chuỗi và tạo việc** để ghi các mẫu có nhãn **Mô phỏng** vào lịch sử demo và chuyển sang xử lý.
2. Trong **Xử lý sự cố**, ao và số đo đã điền sẵn. Bấm **Tạo việc**. Có thể mở cùng biểu mẫu từ cảnh báo ở **Tổng quan**. Việc đang xử lý xuất hiện ở **Lịch công việc**. Một ao có tối đa một sự cố đang mở.
3. Trước khi ghi số đo lại, hỏi trợ lý **“Vì sao Ao Tôm 03 bị cảnh báo?”**. Câu trả lời ghi giá trị DO, ngưỡng và thời điểm. Chọn **Xem bản ghi** để mở và làm nổi bật đúng hàng trong lịch sử. Luồng này dùng được ngay trong demo.
4. Quay lại sự cố, bấm **Ghi số đo lại**, nhập DO **6,8 mg/L** theo định dạng trình duyệt và lưu. Bấm **Quay lại sự cố**, chọn lần đo mới, nhập kết quả rồi đóng. Hồ sơ lưu cả số đo ban đầu và lần đo lại. Chỉ dùng bản ghi đo lại sau lúc tạo việc để đóng sự cố.
5. Vào **Báo cáo → So sánh vụ nuôi**. Chọn hai vụ đã thu hoạch và mở từng ô để xem dữ liệu nguồn. Chi phí trên mỗi kg tính theo **chi phí thức ăn ÷ sản lượng thu hoạch**. Thức ăn xuất trước theo lô nhập trước. Ghi giá nhập khi nhập kho để hệ thống tính được chi phí cho các lần cho ăn sau đó.
6. Vào **Sản xuất → Vụ nuôi → Mã QR**. Tải ảnh PNG hoặc mở hồ sơ thu hoạch trong một tab mới. Hồ sơ chia sẻ gồm ao, loài, ngày thả, ngày thu, sản lượng và số bản ghi chăm sóc. Đây là bản tóm tắt tại thời điểm tạo mã, không phải chứng nhận nguồn gốc.

Người xem trang tóm tắt không cần tài khoản. Mã chỉ chứa các trường hiển thị trong hồ sơ chia sẻ. Thư viện mã QR được đóng gói cùng dự án để chạy ngoại tuyến. [qrcode-generator, giấy phép MIT](https://github.com/kazuhikoarase/qrcode-generator)

## Tính năng mới trong v3

- **Lịch công việc.** Tạo việc cho một ao hoặc cả trang trại, đặt ngày đến hạn rồi đánh dấu hoàn tất hoặc mở lại. Tổng quan cho biết số việc đến hạn hôm nay và số việc đã quá hạn. Demo có sẵn ba việc mẫu để thử bộ lọc.
- **Bộ lọc lịch sử kiểm tra.** Trong **Giám sát môi trường**, kết hợp ao, trạng thái và khoảng thời gian. Bộ đếm cho biết số bản ghi đang xem. Nút **Xuất báo cáo CSV** xuất đúng các bản ghi còn lại sau khi lọc.
- **Giao diện mới.** Chữ, bảng và nút điều khiển lớn hơn. Trên điện thoại, mỗi ao hiển thị dạng thẻ với nhãn riêng cho nhiệt độ, pH và DO.

Nếu máy đã có Python 3, có thể chạy `python -m http.server 4173 --bind 127.0.0.1` trong thư mục dự án rồi mở cùng địa chỉ demo. Cách này hỗ trợ tra cứu theo dữ liệu có sẵn. Tích hợp mô hình Ollama sử dụng máy chủ Node.js.

## Kịch bản trình bày trong 4 phút

| Bước | Thao tác | Kết quả để trình bày |
| --- | --- | --- |
| 1 | Mở **Tổng quan** và đổi khoảng biểu đồ sang **14 ngày**. | Biểu đồ lấy lần đo cuối của mỗi ao trong từng ngày rồi tính trung bình giữa các ao có số đo. Nhiệt độ và DO có trục riêng. |
| 2 | Vào **Giám sát môi trường**, chọn **Ao Tôm 03**, nhập DO **3,5 mg/L** theo định dạng trình duyệt và lưu. | Tình trạng chuyển sang **Nguy cấp** theo ngưỡng demo. Bản ghi mới xuất hiện trong lịch sử và cảnh báo xuất hiện ở Tổng quan. |
| 3 | Vào **Sản xuất**, nhập **50 kg** “Cám trình diễn”, rồi ghi **30 kg** cho vụ **Ao Cá 01**. | Dòng tồn kho của “Cám trình diễn” còn **20 kg**. Thử nhập lần cho ăn vượt kho để trình diễn kiểm tra dữ liệu. |
| 4 | Chốt vụ **Ao Cá 01** với **100 kg** và **4.000 con** thu hoạch. | Với dữ liệu mẫu ban đầu, tỷ lệ sống là **80%** và FCR của vụ là **1,32**. Xem tổng sản lượng ở **Báo cáo** và tải **CSV vụ nuôi**. |
| 5 | Mở **Trợ lý ao nuôi** và hỏi “Ao nào có DO thấp nhất?”, “Kho còn bao nhiêu thức ăn?” hoặc “Vụ nào đã thu hoạch?”. | Kết quả đọc số liệu vừa cập nhật. Có thể hỏi bằng tiếng Việt có dấu hoặc không dấu. |

Kịch bản trên dùng dữ liệu demo ban đầu. Nếu muốn trình bày bước thả giống, mở vụ mới ở **Ao Cá 05**, ghi ngày thả, số lượng con và sinh khối ban đầu.

Để trình diễn phần mới, lọc lịch sử theo **Ao Tôm 03 → Nguy cấp → Hôm nay** sau bước 2 và xuất CSV. Sau đó mở **Lịch công việc**, tạo việc “Kiểm tra máy sục khí” cho Ao Tôm 03 và đánh dấu hoàn tất. Mở lại Tổng quan để xem số việc cập nhật.

## Các màn hình

- **Quản lý ao** hỗ trợ thêm, sửa, xóa và tìm ao theo tên, loài hoặc diện tích. Kết thúc vụ đang nuôi trước khi xóa ao để giữ liên kết với lịch sử sản xuất.
- **Giám sát môi trường** ghi nhiệt độ, pH và oxy hòa tan (DO). Cảnh báo sử dụng ngưỡng minh họa chung của demo. Khi áp dụng tại trại, ngưỡng cần được xác định theo loài và giai đoạn nuôi.
- **Nhật ký nuôi** lưu các công việc chăm sóc. Ghi lượng thức ăn ở **Sản xuất** để giao dịch đồng thời cập nhật tồn kho.
- **Sản xuất** cho phép mở một vụ đang nuôi trên mỗi ao. FCR được tính bằng lượng thức ăn đã sử dụng chia cho chênh lệch giữa sinh khối thu hoạch và sinh khối khi thả. FCR chỉ hiện khi có thức ăn đã ghi và sinh khối tăng. Tỷ lệ sống bằng số con thu hoạch chia số con thả.
- **Báo cáo** có số liệu tính từ nhật ký sản xuất và một nhóm chỉ tiêu tháng nhập thủ công kế thừa từ demo gốc.
- **Thiết bị** minh họa cảm biến, camera và công tắc. **Giá tôm cá** là danh mục nhập tay và có ảnh tùy chọn. 

## Trợ lý AI tùy chọn qua Ollama

Tra cứu mặc định chạy theo dữ liệu trong website và trả lời ngay. Khi bật tùy chọn AI, website gửi câu hỏi cùng bản tóm tắt số đo, tồn kho và vụ nuôi tới máy chủ cục bộ để mô hình diễn giải. Số liệu tra cứu vẫn được hiển thị bên dưới để đối chiếu.

1. Cài [Ollama](https://ollama.com/download) và tải một mô hình cục bộ phù hợp với máy.
2. Mở Ollama để dịch vụ cục bộ lắng nghe ở cổng **11434**. Chạy `ollama list` để xem đúng tên mô hình đã tải.
3. Dừng máy chủ AquaSmart nếu đang chạy. Trong PowerShell, thay `TEN_MO_HINH` rồi chạy:

   ```powershell
   $env:OLLAMA_MODEL = "TEN_MO_HINH"
   node server.mjs
   ```

4. Mở lại **Trợ lý ao nuôi**, chọn **Diễn giải bằng AI qua Ollama** và gửi câu hỏi. Nếu mô hình không phản hồi, ứng dụng tự hiển thị kết quả tra cứu dữ liệu. Tích hợp sử dụng [Ollama Chat API](https://docs.ollama.com/api/chat).

## Kết nối Supabase khi cần tài khoản

Xem `SUPABASE_SETUP.md` để cấu hình project, đăng nhập và cập nhật bảng. Nếu đang dùng Supabase với bản cũ, chạy lại `supabase/schema.sql` trước khi lưu ở **Xử lý sự cố**. Bản demo cục bộ có dữ liệu riêng. Các tài khoản Supabase đọc dữ liệu theo từng tài khoản và chỉ Admin có quyền ghi.

## Hướng phát triển để đưa vào slide

1. **Cảm biến IoT và biểu đồ theo ao.** Nạp DO, pH và nhiệt độ kèm thời gian đo, phát hiện cảm biến mất tín hiệu và cho cấu hình ngưỡng theo loài.
2. **Mã QR truy xuất vụ nuôi.** Mỗi lô thu hoạch có QR trỏ đến trang tóm tắt ngày thả, lịch chăm sóc và khối lượng thu hoạch.
3. **Theo dõi chi phí theo vụ.** Ghi thêm giá nhập, bổ sung tồn kho theo lô và tính chi phí thức ăn trên mỗi kg thu hoạch cạnh FCR.

## Cấu trúc mã nguồn

| Tệp | Vai trò |
| --- | --- |
| `index.html`, `app.js`, `styles.css` | Giao diện và các luồng quản lý, giám sát, nhật ký chăm sóc và báo cáo. |
| `production.html`, `assistant.html`, `farm.js` | Sản xuất, kho thức ăn, chỉ số vụ nuôi và trợ lý tiếng Việt. |
| `planner.html`, `planner.js`, `theme.css` | Lịch công việc theo ao và giao diện v3. |
| `incidents.html`, `operations.js` | Xử lý sự cố, liên kết đo lại và mô phỏng cảm biến DO. |
| `harvest.js`, `trace.html`, `vendor/` | So sánh vụ, tạo mã QR và hồ sơ thu hoạch chia sẻ. |
| `auth.js`, `supabase-config.js`, `supabase/schema.sql` | Chế độ demo, đăng nhập, lưu dữ liệu và phân quyền theo tài khoản. |
| `server.mjs`, `MO-DEMO.cmd` | Máy chủ demo cục bộ và điểm chạy nhanh trên Windows. |

