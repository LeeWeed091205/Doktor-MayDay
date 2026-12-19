-- Fictional record templates for local development (dynamic forms of the doctor app, D3 "Biểu mẫu").
-- Run after dev-seed.sql:  npm run backend:seed:forms   (safe to run again: skipped when the template codes exist).
-- Two templates (chronic MAN, acute CAP) cover every question type the form writer accepts, then the sample records
-- 3 and 4 (MAN) and 5 (CAP) are linked to them when they have no template yet.

DO $$
DECLARE
  sid BIGINT;
BEGIN
  IF EXISTS (SELECT 1 FROM mauphieukham WHERE ma_mau_phieu IN ('MAN-KHAM-DAU-V1', 'CAP-KHAM-DAU-V1')) THEN
    RAISE NOTICE 'form templates already exist, skipped';
    RETURN;
  END IF;

  INSERT INTO mauphieukham (ma_mau_phieu, ten_mau_phieu, mo_ta, phien_ban) VALUES
    ('MAN-KHAM-DAU-V1', 'Mày đay mạn tính · Khám lần đầu', 'Biểu mẫu mẫu cho hồ sơ mạn tính (dữ liệu giả)', '1.0'),
    ('CAP-KHAM-DAU-V1', 'Mày đay cấp · Khám lần đầu', 'Biểu mẫu mẫu cho hồ sơ cấp (dữ liệu giả)', '1.0');

  -- Chronic template: history (both), symptoms (doctor), assessment (doctor).
  INSERT INTO phanmauphieu (ma_mau_phieu, tieu_de, thu_tu, bat_buoc, nguoi_dien)
  VALUES ('MAN-KHAM-DAU-V1', 'Tiền sử và khởi phát', 1, true, 'both') RETURNING ma_phan INTO sid;
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, goi_y_nhap, thu_tu, bat_buoc, van_ban_tro_giup) VALUES
    ('MAN-Q-ONSET', sid, 'Ngày bắt đầu có triệu chứng', 'date', NULL, 1, true, 'Ngày đầu tiên bệnh nhân thấy nổi sẩn'),
    ('MAN-Q-FREQ', sid, 'Số ngày nổi sẩn mỗi tuần', 'number', 'Từ 0 đến 7', 2, false, NULL),
    ('MAN-Q-TRIGGER', sid, 'Yếu tố khởi phát nghi ngờ', 'text', 'Ví dụ: thức ăn, thuốc, stress', 3, false, NULL);
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, thu_tu, bat_buoc) VALUES
    ('MAN-Q-ITCH', sid, 'Mức độ ngứa', 'radio', 4, true),
    ('MAN-Q-ASSOC', sid, 'Bệnh đi kèm', 'checkbox', 5, false);
  INSERT INTO luachoncauhoi (ma_cau_hoi, noi_dung_lua_chon, gia_tri_lua_chon, thu_tu, cho_nhap_them) VALUES
    ('MAN-Q-ITCH', 'Không ngứa', 'none', 1, false),
    ('MAN-Q-ITCH', 'Ngứa nhẹ', 'mild', 2, false),
    ('MAN-Q-ITCH', 'Ngứa vừa', 'moderate', 3, false),
    ('MAN-Q-ITCH', 'Ngứa nhiều', 'severe', 4, true),
    ('MAN-Q-ASSOC', 'Viêm mũi dị ứng', 'rhinitis', 1, false),
    ('MAN-Q-ASSOC', 'Hen', 'asthma', 2, false),
    ('MAN-Q-ASSOC', 'Bệnh tuyến giáp', 'thyroid', 3, false),
    ('MAN-Q-ASSOC', 'Khác', 'other', 4, true);

  INSERT INTO phanmauphieu (ma_mau_phieu, tieu_de, thu_tu, bat_buoc, nguoi_dien)
  VALUES ('MAN-KHAM-DAU-V1', 'Khám lâm sàng', 2, false, 'doctor') RETURNING ma_phan INTO sid;
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, goi_y_nhap, thu_tu, bat_buoc, cho_phep_anh) VALUES
    ('MAN-Q-EXAM', sid, 'Mô tả tổn thương', 'mix_text_image', 'Vị trí, kích thước, hình dạng', 1, false, true),
    ('MAN-Q-PHOTO', sid, 'Ảnh tổn thương', 'image_upload', NULL, 2, false, true),
    ('MAN-Q-NOTE', sid, 'Kết luận ban đầu', 'text', 'Chẩn đoán sơ bộ', 3, true, false);

  -- Acute template: one section for both, one for the doctor.
  INSERT INTO phanmauphieu (ma_mau_phieu, tieu_de, thu_tu, bat_buoc, nguoi_dien)
  VALUES ('CAP-KHAM-DAU-V1', 'Diễn biến đợt này', 1, true, 'both') RETURNING ma_phan INTO sid;
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, goi_y_nhap, thu_tu, bat_buoc) VALUES
    ('CAP-Q-START', sid, 'Ngày khởi phát', 'date', NULL, 1, true),
    ('CAP-Q-HOURS', sid, 'Mỗi đợt sẩn kéo dài (giờ)', 'number', NULL, 2, false),
    ('CAP-Q-CAUSE', sid, 'Nghi ngờ nguyên nhân', 'text', 'Thức ăn, thuốc, côn trùng...', 3, false);
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, thu_tu, bat_buoc) VALUES
    ('CAP-Q-SYMPT', sid, 'Triệu chứng kèm theo', 'checkbox', 4, false),
    ('CAP-Q-FEVER', sid, 'Có sốt không', 'radio', 5, true);
  INSERT INTO luachoncauhoi (ma_cau_hoi, noi_dung_lua_chon, gia_tri_lua_chon, thu_tu, cho_nhap_them) VALUES
    ('CAP-Q-SYMPT', 'Phù môi, mí mắt', 'angioedema', 1, false),
    ('CAP-Q-SYMPT', 'Khó thở', 'dyspnea', 2, false),
    ('CAP-Q-SYMPT', 'Đau bụng', 'abdominal', 3, false),
    ('CAP-Q-SYMPT', 'Khác', 'other', 4, true),
    ('CAP-Q-FEVER', 'Không', 'no', 1, false),
    ('CAP-Q-FEVER', 'Có', 'yes', 2, true);

  INSERT INTO phanmauphieu (ma_mau_phieu, tieu_de, thu_tu, bat_buoc, nguoi_dien)
  VALUES ('CAP-KHAM-DAU-V1', 'Đánh giá của bác sĩ', 2, false, 'doctor') RETURNING ma_phan INTO sid;
  INSERT INTO cauhoimauphieu (ma_cau_hoi, ma_phan, noi_dung, loai_cau_hoi, goi_y_nhap, thu_tu, bat_buoc) VALUES
    ('CAP-Q-DX', sid, 'Chẩn đoán', 'text', 'Mày đay cấp...', 1, true),
    ('CAP-Q-PLAN', sid, 'Hướng xử trí', 'text', NULL, 2, false);

  UPDATE hosobenhan SET ma_mau_phieu = 'MAN-KHAM-DAU-V1' WHERE ma_ho_so IN (3, 4) AND ma_mau_phieu IS NULL;
  UPDATE hosobenhan SET ma_mau_phieu = 'CAP-KHAM-DAU-V1' WHERE ma_ho_so = 5 AND ma_mau_phieu IS NULL;
END $$;
