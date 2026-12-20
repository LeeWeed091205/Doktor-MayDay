-- Fictional notifications for local development (inbox of the doctor, nurse and patient apps, `GET /notifications`).
-- Run after dev-seed.sql:  npm run backend:seed:notifications   (safe to run again: an account that already has a seeded title is skipped).
-- The backend allows three types only (appointment | lab_result | general) and has no urgency level, so every row is a plain inbox row.
-- Accounts are looked up by user name: bacsi@mayday.example (doctor) and dieuduong@mayday.example (nurse); the patient
-- 0912345678 by user name or by the phone of the person.

DO $$
DECLARE
  acc RECORD;
BEGIN
  FOR acc IN SELECT ma_tai_khoan, ten_dang_nhap FROM taikhoan WHERE ten_dang_nhap IN ('bacsi@mayday.example', 'dieuduong@mayday.example') LOOP
    IF EXISTS (SELECT 1 FROM thongbao WHERE ma_tai_khoan = acc.ma_tai_khoan AND tieu_de = 'Lịch khám sáng nay') THEN
      RAISE NOTICE 'notifications of % already seeded, skipped', acc.ten_dang_nhap;
      CONTINUE;
    END IF;

    -- Unread, newest first.
    INSERT INTO thongbao (ma_tai_khoan, tieu_de, noi_dung, loai, ma_tham_chieu, da_doc, thoi_diem_doc, thoi_diem_tao) VALUES
      (acc.ma_tai_khoan, 'Lịch khám sáng nay', 'Bạn có 3 lượt khám hôm nay, lượt đầu lúc 08:30.', 'appointment', NULL, false, NULL, now() - interval '20 minutes'),
      (acc.ma_tai_khoan, 'Có kết quả xét nghiệm mới', 'Kết quả IgE toàn phần của hồ sơ HS-3 đã được cập nhật.', 'lab_result', '3', false, NULL, now() - interval '2 hours'),
      (acc.ma_tai_khoan, 'Bệnh nhân gửi ảnh tổn thương', 'Hồ sơ HS-5 có 2 ảnh mới, đang chờ bạn xem.', 'general', '5', false, NULL, now() - interval '5 hours'),
      (acc.ma_tai_khoan, 'Nhắc cập nhật UAS7', 'Hồ sơ HS-4 còn 2 ngày chưa có điểm UAS7 trong tuần này.', 'general', '4', false, NULL, now() - interval '1 day 3 hours');

    -- Already read, older.
    INSERT INTO thongbao (ma_tai_khoan, tieu_de, noi_dung, loai, ma_tham_chieu, da_doc, thoi_diem_doc, thoi_diem_tao) VALUES
      (acc.ma_tai_khoan, 'Lịch tái khám đã đổi', 'Lịch tái khám của hồ sơ HS-3 dời sang thứ Sáu, 14:00.', 'appointment', '3', true, now() - interval '1 day', now() - interval '2 days'),
      (acc.ma_tai_khoan, 'Kết quả xét nghiệm đã duyệt', 'Kết quả công thức máu của hồ sơ HS-4 đã được duyệt.', 'lab_result', '4', true, now() - interval '3 days', now() - interval '4 days'),
      (acc.ma_tai_khoan, 'Cập nhật hệ thống', 'Ứng dụng có biểu mẫu động mới trong tab hồ sơ.', 'general', NULL, true, now() - interval '6 days', now() - interval '7 days');
  END LOOP;
END $$;

-- Patient 0912345678 (BN-65 inbox and the badge on the "Thông báo" tab).
DO $$
DECLARE
  acc RECORD;
BEGIN
  FOR acc IN
    SELECT t.ma_tai_khoan, t.ten_dang_nhap FROM taikhoan t JOIN nguoi n ON n.ma_nguoi = t.ma_nguoi
    WHERE t.ten_dang_nhap = '0912345678' OR n.so_dien_thoai = '0912345678'
  LOOP
    IF EXISTS (SELECT 1 FROM thongbao WHERE ma_tai_khoan = acc.ma_tai_khoan AND tieu_de = 'Sắp đến lịch tái khám') THEN
      RAISE NOTICE 'notifications of % already seeded, skipped', acc.ten_dang_nhap;
      CONTINUE;
    END IF;

    INSERT INTO thongbao (ma_tai_khoan, tieu_de, noi_dung, loai, ma_tham_chieu, da_doc, thoi_diem_doc, thoi_diem_tao) VALUES
      (acc.ma_tai_khoan, 'Đến giờ điền nhật ký UAS7', 'Hôm nay bạn chưa điền nhật ký. Mất khoảng 1 phút.', 'general', NULL, false, NULL, now() - interval '30 minutes'),
      (acc.ma_tai_khoan, 'Có kết quả xét nghiệm mới', 'Bác sĩ đã cập nhật kết quả xét nghiệm của bạn. Mở hồ sơ để xem.', 'lab_result', NULL, false, NULL, now() - interval '3 hours'),
      (acc.ma_tai_khoan, 'Sắp đến lịch tái khám', 'Lịch tái khám của bạn vào thứ Sáu, 14:00.', 'appointment', NULL, false, NULL, now() - interval '1 day 2 hours'),
      (acc.ma_tai_khoan, 'Đã nhận hồ sơ', 'Bác sĩ đã nhận hồ sơ của bạn.', 'general', NULL, true, now() - interval '3 days', now() - interval '4 days');
  END LOOP;
END $$;
