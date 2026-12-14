# Lumise Studio Style Guide

Quy chuẩn cho website giới thiệu và trải nghiệm Lumise Product Personalizer trên Shopify. Giao diện lấy cảm hứng từ nền xanh đêm, ánh sáng dịu, chuyển sắc mint–lam và nút dạng viên của [Lumise Affiliates](https://lumise.com/affiliates/). Hình ảnh sản phẩm và khung thiết kế tương tác là trọng tâm của trang chủ.

Mở [Style Guide tương tác](http://127.0.0.1:4173/) để thử các bảng màu, cỡ chữ theo thiết bị, trạng thái nút và trường nhập.

## Thử nghiệm Extrême trên homepage local

Bản homepage ở [preview local](http://127.0.0.1:4174/#top) dùng bộ token Extrême trong worktree `codex/lumise-static`. Các quy chuẩn Shopify bên dưới mô tả theme hiện hành.

| Thành phần | Quy chuẩn của bản thử |
|---|---|
| Kiểu chữ | Instrument Sans cho nội dung và điều khiển. Archivo cho tiêu đề. Cỡ H1 lần lượt 80, 62 và 44 px trên desktop, tablet và mobile. Cỡ H2 tương ứng 66, 52 và 38 px. |
| Tiêu đề section | Phần đầu dùng chữ đặc màu mực. `.lm-title-outline` dùng viền 1 px cùng màu với tiêu đề và ruột trong suốt. |
| Bề mặt | Cloud cho nền trắng và header, footer Cloud `#F3F8F7`, thanh thông báo `#16171A`. Studio và Night dùng cho vùng tối. Mint dùng cho bề mặt phụ. |
| Accent và nút | Bản thử dùng tím `#3B198D` lấy từ nút mẫu, CTA chữ trắng và hover `#4C28A6`. Nút phụ dùng viền trên bề mặt đặc. Chữ nhấn và viền focus dùng tím chủ đạo trên nền sáng, tím nhạt `#C7B5FF` trên nền tối. Hero dùng gradient lavender nhạt ở cột chữ và tím đậm ở cột ảnh. |
| Bo góc và vùng bấm | Field 8 px, ảnh 20 px, panel 28 px, nút dạng viên. Nút 46 px, trường nhập và vùng bấm 44 px. |
| Bố cục | Container rộng 1.820 px, container hẹp 1.440 px. Gutter 24 px và 14 px khi màn hình không quá 640 px. |
| Focus và chuyển động | Viền focus 2 px, cách 3 px. Focus input/select bám trong viền. Chuyển động điều khiển 210 ms, trượt thông báo 620 ms và menu khu vực 200 ms. |

## Bảng màu

| Scheme | Nền | Chữ | Chữ phụ | Viền | Màu nhấn | Mặc định áp dụng |
|---|---|---|---|---|---|---|
| Night | `#0B1018` | `#EDF5F2` | `#B8C8CC` | `#718A96` | `#9CE5D6` | Bề mặt tối thay thế |
| Studio | `#172C36` | `#F3FAF9` | `#BCD6DA` | `#79939D` | `#9CE5D6` | Khung thiết kế tối tùy chọn |
| Cloud | `#F3F8F7` | `#152E38` | `#455F66` | `#637C81` | `#235C66` | Nền trang, header, hero, khung thiết kế, sản phẩm và footer |
| Mint | `#E9F3F0` | `#152E38` | `#415E62` | `#5E7979` | `#235C66` | Khung dịch vụ và nội dung nhấn |

| Scheme | Nền trường nhập | Nút chính đầu → cuối gradient | Chữ nút chính | Báo lỗi |
|---|---|---|---|---|
| Night | `#142630` | `#A4EDDA` → `#A2B6FF` | `#102831` | `#FFA99F` |
| Studio | `#10232D` | `#A4EDDA` → `#A2B6FF` | `#102831` | `#FFA99F` |
| Cloud | `#FFFFFF` | `#18343E` → `#315C70` | `#F4FBFA` | `#9C342F` |
| Mint | `#F8FCFA` | `#18343E` → `#315C70` | `#F4FBFA` | `#9C342F` |

Dùng màu nhấn cho focus, liên kết và dòng nhấn của hero. Dùng viền nhẹ cho các đường phân cách và viền đủ tương phản cho điều khiển. Khi sửa bảng màu, kiểm tra lại chữ, viền trường nhập và focus trên nền của bảng màu tương ứng.

## Kiểu chữ

Inter được lưu cùng theme, hỗ trợ bộ ký tự Latin và tiếng Việt. Cỡ chữ tính theo vùng hiển thị. Nhãn điều khiển dùng Inter 600 ở 14 px, nội dung trường nhập dùng Inter 400 ở 16 px.

| Vai trò | Desktop ≥ 1024 px | Tablet 641–1023 px | Mobile ≤ 640 px | Trọng lượng | Line-height |
|---|---:|---:|---:|---:|---:|
| H1 | 80 px | 56 px | 38 px | 600 | 1.04 |
| H2 | 64 px | 46 px | 34 px | 600 | 1.08 |
| H3 | 38 px | 32 px | 26 px | 600 | 1.12 |
| H4 | 28 px | 24 px | 22 px | 600 | 1.12 |
| H5 | 20 px | 19 px | 18 px | 600 | 1.12 |
| H6 | 16 px | 16 px | 15 px | 600 | 1.35 |
| Paragraph | 18 px | 17 px | 16 px | 400 | 1.60 |
| Eyebrow | 12 px | 12 px | 11 px | 600 | 1.40 |

Dùng H1 cho tiêu đề trang, H2 cho các phần chính và H3–H6 tùy cấp nội dung. Chọn thẻ heading theo cấu trúc nội dung. Các lớp `lm-type-*` điều khiển kiểu hiển thị. Eyebrow viết hoa, giãn chữ `.12em`, dùng làm nhãn ngắn cho nội dung ngay bên dưới.

## Nội dung hiển thị

- Chỉ thêm chữ, nhãn và nút khi chúng giúp người xem hiểu nội dung, điều hướng hoặc hoàn thành thao tác.
- Ghi chú về dữ liệu mẫu và asset tạm nằm trong tài liệu hoặc mã nguồn. Với lưới Clients, giữ tiêu đề, chỉ số và logo. Bỏ các nhãn như `Placeholder logos` và các nút chỉ phục vụ hiệu ứng trang trí như `Pause logo animation`.
- Hiệu ứng trang trí tôn trọng cài đặt giảm chuyển động của thiết bị và dừng khi rời màn hình.

## Nút

| Biến thể | Vai trò | Hover | Active |
|---|---|---|---|
| Primary | Hành động chính của vùng nội dung | Nâng 3 px, gradient dịch chuyển, hiện bóng | Hạ 1 px, co về 98%, đổi vị trí gradient |
| Secondary | Hành động phụ cạnh nút chính | Nâng 2 px, đổi màu viền và nền | Hạ 1 px, co về 98%, tăng màu nền |
| Tertiary | Hành động trong danh sách hoặc dẫn sang nội dung khác | Gạch chân mở rộng, mũi tên dịch 3 px sang phải và 2 px lên | Gạch chân dày hơn, nút co nhẹ |

Focus có viền 2 px, cách nút 4 px. Disabled giảm độ đậm và bỏ thao tác. Thời lượng mặc định 200 ms. Chế độ giảm chuyển động giữ phản hồi màu và focus, tắt dịch chuyển.

## Trường nhập

- Dùng `lm-control` cho input, select và textarea. Gắn nhãn bằng `for` và đặt lời nhắc dưới trường.
- Chiều cao tối thiểu của input và select là 46 px. Textarea cao tối thiểu 100 px, cho phép kéo dọc.
- Hiển thị viền màu lỗi cùng thông báo cụ thể. Gắn `aria-invalid` và liên kết thông báo với trường qua `aria-describedby`. Điều khiển bị vô hiệu dùng thuộc tính `disabled`.

## Bố cục và bo góc

Bản homepage HTML có hai container. Mặc định dùng tối đa 1.820 px cho header, footer, hero và danh mục. Các section hẹp như Brand Proof dùng tối đa 1.440 px. Cả hai giữ gutter khi màn hình nhỏ hơn chiều rộng tối đa.

Khung mặc định rộng tối đa 1.560 px, gồm lề 18 px mỗi bên từ 810 px trở lên. Dưới 810 px, lề giảm còn 10 px mỗi bên. Thang khoảng cách dùng chung là 4, 8, 12, 16, 24, 32, 48, 64, 96 px. Giữ vùng bấm tối thiểu 44 px. Nút Primary và Secondary cao 48 px, nút chính ở header và Tertiary cao 44 px.

| Thành phần | Tỷ lệ | Mặc định |
|---|---:|---:|
| Trường nhập | 0,5 × cơ sở | 8 px |
| Khung bên trong | 1 × cơ sở | 16 px |
| Ảnh và khung studio | 1,5 × cơ sở | 24 px |
| Mảng nội dung | 2 × cơ sở | 32 px |
| Nút dạng viên | Cố định | 999 px |

## Thiết lập trong Shopify

- **Theme Settings → Colors** quản lý bốn bảng màu Lumise. Nhận diện theo nền và bảng thông số ở trên. Header, hero, studio, sản phẩm và dịch vụ có bộ chọn palette trong cài đặt section.
- **Lumise · Chữ Desktop / Tablet / Mobile** điều chỉnh riêng H1–H6, Paragraph và Eyebrow.
- **Lumise · Giao diện** điều chỉnh bo góc cơ sở, bề rộng khung, thời lượng hiệu ứng nút và độ nâng khi hover.
- `assets/lumise-system.css` là nguồn CSS dùng chung cho Style Guide và bố cục Shopify `layout/lumise.liquid`. `snippets/lumise-theme-tokens.liquid` ánh xạ các thiết lập trong Theme Editor thành CSS custom properties. Style Guide hiển thị bộ mặc định của theme.

## Header, footer và nhận diện

Các trang dùng layout Lumise lấy header và footer từ hai Shopify section group dùng chung. Header, hero và footer mặc định dùng Cloud. Nền trang dùng cùng bảng màu để header trong suốt hòa vào hero. Logo, menu và nút cài đặt nằm trong ba cụm bo tròn trên một thanh trong suốt ghim ở đầu màn hình. Bố cục lấy cảm hứng từ [Threshold](https://thresholdtemplate.framer.website/). Màn hình nhỏ chuyển menu vào khung mở rộng. Header và footer có bảng màu riêng và dùng chung hai logo tương ứng nền sáng và nền tối trong **Theme Settings → Lumise · Nhận diện**. Mascot là favicon mặc định.

Footer gồm logo, các nhóm Product, Resources, Services và Company, chữ LUMISE vector dùng màu chủ đạo `#1E262C` của chữ trong logo gốc và hàng cuối có copyright, Powered by Shopify, Terms of Service và Privacy Policy. Các menu có thể chỉnh riêng trong **Lumise · Footer**.

## Lumise Studio

Hero đặt trình thử thiết kế trên nền xanh đêm có lưới, quỹ đạo và các ảnh sản phẩm nổi. Studio có thanh công cụ, bảng chỉnh sản phẩm và vùng thiết kế riêng. Các nút công cụ đưa con trỏ đến mục chỉnh tương ứng. Trên mobile, thanh công cụ nằm ngang phía trên vùng thiết kế và bảng chỉnh nằm bên dưới. Trình thử cho đổi áo thun hoặc cốc, sửa chữ, đổi mẫu và màu mực. Chế độ Design mode hiện khung vùng in, còn Mockup view hiển thị sản phẩm với thiết kế đã áp dụng. Màn hình điện thoại trên desktop phản chiếu sản phẩm đang chọn. Chuyển động trang trí chạy một lượt và tôn trọng tùy chọn giảm chuyển động.
