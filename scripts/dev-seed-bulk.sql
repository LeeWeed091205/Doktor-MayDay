-- Bulk fictional sample data for local development: many patients with records, visits, pre-visit reports, UAS7/AAS7
-- diaries, prescriptions and notifications. Unlike dev-seed-clinical.sql it looks up every id itself, so it works on a fresh DB.
--
-- Run it with: npm run backend:seed:bulk   (after the backend has started once and npm run backend:seed)
-- Safe to run again: it skips itself when patient 0911000001 already exists. Dates are relative to CURRENT_DATE.
-- Logins created here (all fictional):
--   doctors   bacsi2@mayday.example, bacsi3@mayday.example   / Demo@2026   (bacsi@mayday.example comes from dev-seed.sql)
--   nurse     dieuduong@mayday.example                        / Demo@2026
--   patients  0911000001 .. 0911000030                        / Patient@123
-- Never run this on a shared or production database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_branch      BIGINT;
  v_doctors     BIGINT[];
  v_ndoc        INT;
  v_person      BIGINT;
  v_account     BIGINT;
  v_role_doctor BIGINT;
  v_role_nurse  BIGINT;
  v_role_pat    BIGINT;
  v_patients    BIGINT[] := ARRAY[]::BIGINT[];
  v_pid         BIGINT;
  v_rec         BIGINT;
  v_visit       BIGINT;
  v_rx          BIGINT;
  v_doc         BIGINT;
  v_kind        INT;
  v_nvisits     INT;
  v_day         DATE;
  v_start       DATE;
  v_cycle       BIGINT;
  v_base        INT;
  v_hss         INT;
  v_iss         INT;
  v_flare       BOOLEAN;
  v_phone       TEXT;
  v_male        BOOLEAN;
  i             INT;
  k             INT;
  w             INT;
  d             INT;
  ho            TEXT[] := ARRAY['Nguyễn','Trần','Lê','Phạm','Hoàng','Phan','Vũ','Đặng','Bùi','Đỗ'];
  ten_nam       TEXT[] := ARRAY['Văn Hùng','Minh Quân','Đức Anh','Quang Huy','Gia Bảo','Thành Long','Hữu Phước','Anh Tuấn','Việt Dũng','Khánh Nam'];
  ten_nu        TEXT[] := ARRAY['Thị Lan','Thu Hà','Ngọc Anh','Phương Linh','Thanh Mai','Hồng Nhung','Bích Ngọc','Khánh Vy','Diệu Hương','Mai Chi'];
  nghe          TEXT[] := ARRAY['Cong nhan','Nong dan','Hoc sinh - Sinh vien','Can bo cong chuc','Khac'];
  tinh          TEXT[] := ARRAY['Hà Nội','TP. Hồ Chí Minh','Đà Nẵng','Hải Phòng','Cần Thơ','Nghệ An'];
  chan_doan     TEXT[] := ARRAY['CSU','CSU','CSU','CIndU','CSU + CIndU','Phu mach don thuan'];
  nhom_csu      TEXT[] := ARRAY['CSU Type I','CSU Type IIb','Chong lap Type I + Type IIb','Khong xac dinh'];
  bieu_hien     TEXT[] := ARRAY['Chi san phu','Chi phu mach','San phu + phu mach'];
  yeu_to_cap    TEXT[] := ARRAY['Hải sản (tôm)','Thuốc kháng sinh nhóm beta-lactam','Thuốc giảm đau NSAID','Thức ăn lạ','Côn trùng đốt','Chưa rõ'];
  tom_tat       TEXT[] := ARRAY['Bệnh nhân ổn định, sẩn phù giảm so với lần khám trước.','Còn nổi sẩn phù về đêm, ngứa vừa.','Đáp ứng tốt với kháng histamine, tiếp tục duy trì.','Tăng liều kháng histamine do còn triệu chứng.','Cân nhắc điều trị sinh học nếu không cải thiện.'];
  v_thuoc       TEXT[][] := ARRAY[
    ARRAY['CETIRIZINE','Cetirizine 10mg','Cetirizine','Khang histamine H1 TH2'],
    ARRAY['LORATADINE','Loratadine 10mg','Loratadine','Khang histamine H1 TH2'],
    ARRAY['FEXOFENADINE','Fexofenadine 180mg','Fexofenadine','Khang histamine H1 TH2'],
    ARRAY['DESLORATADINE','Desloratadine 5mg','Desloratadine','Khang histamine H1 TH2'],
    ARRAY['LEVOCETIRIZINE','Levocetirizine 5mg','Levocetirizine','Khang histamine H1 TH2'],
    ARRAY['OMALIZUMAB','Omalizumab 150mg','Omalizumab','Sinh hoc/dich'],
    ARRAY['CICLOSPORIN','Ciclosporin 50mg','Ciclosporin','Uc che mien dich'],
    ARRAY['PREDNISOLON','Prednisolon 5mg','Prednisolon','Corticosteroid toan than']
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM public.nguoi WHERE so_dien_thoai = '0911000001') THEN
    RAISE NOTICE 'bulk seed already applied, skipped';
    RETURN;
  END IF;

  SELECT min(ma_chi_nhanh) INTO v_branch FROM public.chinhanh;
  IF v_branch IS NULL THEN
    RAISE EXCEPTION 'No branch yet: start the backend once so its seeder runs, then run this again.';
  END IF;
  SELECT ma_vai_tro INTO v_role_doctor FROM public.vaitro WHERE ten_vai_tro = 'bac_si';
  SELECT ma_vai_tro INTO v_role_nurse  FROM public.vaitro WHERE ten_vai_tro = 'dieu_duong';
  SELECT ma_vai_tro INTO v_role_pat    FROM public.vaitro WHERE ten_vai_tro = 'benh_nhan';

  PERFORM setseed(0.42);

  -- Extra staff: two doctors and a nurse.
  FOR i IN 1..3 LOOP
    INSERT INTO public.nguoi (ho_ten, gioi_tinh, so_dien_thoai, ngay_sinh)
    VALUES (
      (ARRAY['Lê Hoàng Nam','Phạm Thu Trang','Vũ Thị Hạnh'])[i],
      (ARRAY['Nam','Nu','Nu'])[i],
      '090000010' || (2 + i),
      DATE '1985-03-10' + i * 400
    ) RETURNING ma_nguoi INTO v_person;
    INSERT INTO public.nhanvien (ma_nhan_vien, ma_chi_nhanh) VALUES (v_person, v_branch);
    INSERT INTO public.taikhoan (ma_nguoi, ma_vai_tro, ten_dang_nhap, mat_khau_ma_hoa)
    VALUES (
      v_person,
      CASE WHEN i < 3 THEN v_role_doctor ELSE v_role_nurse END,
      (ARRAY['bacsi2@mayday.example','bacsi3@mayday.example','dieuduong@mayday.example'])[i],
      crypt('Demo@2026', gen_salt('bf', 10))
    );
  END LOOP;

  SELECT array_agg(t.ma_nguoi ORDER BY t.ma_nguoi) INTO v_doctors
  FROM public.taikhoan t WHERE t.ma_vai_tro = v_role_doctor;
  v_ndoc := array_length(v_doctors, 1);

  -- Drug catalogue.
  FOR i IN 1..array_length(v_thuoc, 1) LOOP
    INSERT INTO public.thuoc (ma_thuoc, ten_thuoc, hoat_chat, nhom_dieu_tri)
    VALUES (v_thuoc[i][1], v_thuoc[i][2], v_thuoc[i][3], v_thuoc[i][4])
    ON CONFLICT (ma_thuoc) DO NOTHING;
  END LOOP;

  -- Wheal feature catalogue (the backend seeder fills it too; this only covers an empty table).
  IF NOT EXISTS (SELECT 1 FROM public.dacdiemsanphu) THEN
    INSERT INTO public.dacdiemsanphu (ten_dac_diem, mo_ta) VALUES
      ('Hinh dang tron / bau duc', 'San phu tron hoac bau duc'),
      ('Hinh dang dia ly', 'San phu da cung, vien nham nho'),
      ('Mau do hong', 'San phu mau do hong');
  END IF;

  -- The default patient from the backend seeder (0912345678) gets records too.
  SELECT ma_benh_nhan INTO v_pid FROM public.benhnhan b JOIN public.nguoi n ON n.ma_nguoi = b.ma_benh_nhan
  WHERE n.so_dien_thoai = '0912345678';
  IF v_pid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.hosobenhan WHERE ma_benh_nhan = v_pid) THEN
    v_patients := v_patients || v_pid;
  END IF;

  -- 30 patients, each with a patient login (user name = phone number).
  FOR i IN 1..30 LOOP
    v_male  := (i % 2 = 1);
    v_phone := '0911' || lpad(i::TEXT, 6, '0');
    INSERT INTO public.nguoi (ho_ten, gioi_tinh, so_dien_thoai, ngay_sinh, dia_chi_tinh_tp, dia_chi_xa_phuong, dia_chi_so_nha_thon_pho)
    VALUES (
      ho[1 + i % 10] || ' ' || CASE WHEN v_male THEN ten_nam[1 + (i / 2) % 10] ELSE ten_nu[1 + (i / 2) % 10] END,
      CASE WHEN v_male THEN 'Nam' ELSE 'Nu' END,
      v_phone,
      DATE '1960-01-01' + ((i * 613) % 17000),
      tinh[1 + i % 6],
      'Phường ' || (1 + i % 12),
      'Số ' || (10 + i * 3) || ' đường ' || (ARRAY['Láng','Giải Phóng','Trần Duy Hưng','Lê Lợi','Nguyễn Trãi'])[1 + i % 5]
    ) RETURNING ma_nguoi INTO v_pid;

    INSERT INTO public.benhnhan (ma_benh_nhan, ma_his, nghe_nghiep, dan_toc, bhyt_so_the, bhyt_gia_tri_den, nguoi_nha_ho_ten_dia_chi, nguoi_nha_so_dien_thoai)
    VALUES (
      v_pid, 'HIS' || lpad(i::TEXT, 6, '0'), nghe[1 + i % 5], 'Kinh',
      'HS4' || lpad((7000000 + i * 137)::TEXT, 10, '0'), CURRENT_DATE + 200 + i * 5,
      'Người nhà của bệnh nhân ' || i, '0988' || lpad(i::TEXT, 6, '0')
    );

    INSERT INTO public.taikhoan (ma_nguoi, ma_vai_tro, ten_dang_nhap, mat_khau_ma_hoa)
    VALUES (v_pid, v_role_pat, v_phone, crypt('Patient@123', gen_salt('bf', 10)));

    v_patients := v_patients || v_pid;
  END LOOP;

  -- Records, visits, diaries and prescriptions per patient.
  FOR i IN 1..array_length(v_patients, 1) LOOP
    v_pid  := v_patients[i];
    v_doc  := v_doctors[1 + i % v_ndoc];
    v_kind := i % 5;                       -- 0,1,2 chronic only, 3 acute only, 4 both

    IF v_kind IN (0, 1, 2, 4) THEN
      -- Chronic record with 2-5 visits about four weeks apart.
      v_nvisits := 2 + i % 4;
      INSERT INTO public.hosobenhan (
        ma_benh_nhan, loai_benh_an, thoi_diem_kham_lan_dau, chan_doan_ban_dau_phong_kham, trang_thai,
        tien_su_gia_dinh, tien_su_gia_dinh_ghi_ro, da_dieu_tri_truoc_kham, thoi_gian_khoi_phat_tuan
      ) VALUES (
        v_pid, 'MAN', (CURRENT_DATE - (v_nvisits * 28 + i % 9))::TIMESTAMPTZ, 'Mày đay mạn tính',
        CASE WHEN i % 7 = 0 THEN 'completed' ELSE 'in_progress' END,
        (ARRAY['Co','Khong','Khong ro'])[1 + i % 3],
        CASE WHEN i % 3 = 0 THEN 'Mẹ bị viêm mũi dị ứng và mày đay' END,
        (i % 2 = 0), 6 + (i * 3) % 40
      ) RETURNING ma_ho_so INTO v_rec;

      INSERT INTO public.benhanmaydayman (ma_ho_so, chan_doan_chinh, phan_nhom_csu, bieu_hien_qua_trinh_benh, may_day_cholinergic, may_day_do_lanh)
      VALUES (v_rec, chan_doan[1 + i % 6], nhom_csu[1 + i % 4], bieu_hien[1 + i % 3], (i % 4 = 0), (i % 5 = 0));

      FOR k IN 1..v_nvisits LOOP
        v_day := CURRENT_DATE - (v_nvisits - k) * 28 - (i % 9);
        IF k = v_nvisits AND i % 3 = 0 THEN
          v_day := CURRENT_DATE;           -- on today's worklist
        END IF;
        INSERT INTO public.phienkham (
          ma_ho_so, ma_bac_si, loai_benh_an, ngay_kham, lan_kham_thu, sot, ngay_hen_tai_kham, tom_tat_buoi_kham, dan_do, trang_thai
        ) VALUES (
          v_rec, v_doc, 'MAN', v_day, k, false, v_day + 28,
          tom_tat[1 + (i + k) % 5], 'Tránh rượu bia, stress; ghi nhật ký UAS7 mỗi ngày.',
          -- Today's visits are still open; the others are finished, so their patients can send the pre-visit report.
          CASE WHEN k = v_nvisits AND i % 3 = 0 AND i % 7 <> 0 THEN 'draft' ELSE 'completed' END
        ) RETURNING ma_phien_kham INTO v_visit;
        INSERT INTO public.phienkhamman (
          ma_phien_kham, hien_tai_co_san_phu, hien_tai_co_phu_mach, so_lan_phu_mach_dot_nay, diem_aas7, vi_tri_san_phu
        ) VALUES (
          v_visit, true, (i % 3 = 0), (i + k) % 4, GREATEST(0, 24 - k * 4 + (i % 6)),
          (ARRAY['Thân mình','Tay chân','Toàn thân','Mặt và cổ'])[1 + (i + k) % 4]
        );
        -- Every other patient reported before the last visit; the doctor reads it when opening that visit.
        IF k = v_nvisits - 1 AND i % 2 = 0 THEN
          INSERT INTO public.baocaotruoctaikham (
            ma_phien_kham, tinh_trang_dung_thuoc, ly_do_khong_tuan_thu, co_tac_dung_phu, tac_dung_phu_ghi_ro,
            muc_do_dap_ung, cau_hoi_cho_bac_si, ma_tai_khoan_cap_nhat
          )
          SELECT v_visit,
            CASE WHEN i % 4 = 0 THEN 'dung_khong_deu' ELSE 'dung_deu' END,
            CASE WHEN i % 4 = 0 THEN '["quen_uong", "tac_dung_phu"]'::JSONB END,
            i % 4 = 0, CASE WHEN i % 4 = 0 THEN 'Buồn ngủ vào buổi sáng' END,
            (ARRAY['do_nhieu','do_mot_phan','khong_do'])[1 + i % 3],
            'Tôi có cần kiêng hải sản không?', t.ma_tai_khoan
          FROM public.taikhoan t WHERE t.ma_nguoi = v_pid;
        END IF;
      END LOOP;

      -- Prescription for the last visit: antihistamine, plus a second drug for every third patient.
      INSERT INTO public.donthuoc (ma_ho_so, ma_phien_kham, ngay_ke_don, trang_thai_don, ghi_chu_dieu_tri)
      VALUES (v_rec, v_visit, v_day, CASE WHEN i % 7 = 0 THEN 'HOAN_THANH' ELSE 'DANG_DIEU_TRI' END, 'Uống sau ăn sáng, tái khám sau 4 tuần.')
      RETURNING ma_don_thuoc INTO v_rx;
      INSERT INTO public.chitietdonthuoc (ma_don_thuoc, ma_thuoc, lieu_dung, thoi_gian_dung)
      VALUES (v_rx, v_thuoc[1 + i % 5][1], '1 viên x 1 lần/ngày', '28 ngày');
      IF i % 3 = 0 THEN
        INSERT INTO public.chitietdonthuoc (ma_don_thuoc, ma_thuoc, lieu_dung, thoi_gian_dung)
        VALUES (v_rx, v_thuoc[6 + i % 3][1], 'Theo chỉ định', '12 tuần');
      END IF;

      -- UAS7: four weekly cycles; the last one is running. Severity falls over the weeks.
      v_base := 1 + i % 3;
      FOR w IN 0..3 LOOP
        v_start := CURRENT_DATE - 24 + 7 * w + 0;
        INSERT INTO public.chukytheodoiuas7 (ma_benh_nhan, ngay_bat_dau, ngay_ket_thuc, trang_thai_chu_ky)
        VALUES (v_pid, v_start, v_start + 6, CASE WHEN w < 3 THEN 'HOAN_THANH' ELSE 'DANG_THEO_DOI' END)
        RETURNING ma_chu_ky INTO v_cycle;
        FOR d IN 1..7 LOOP
          v_day := v_start + d - 1;
          CONTINUE WHEN v_day > CURRENT_DATE;      -- no scores in the future
          CONTINUE WHEN random() < 0.07;           -- a missed day now and then
          v_hss := LEAST(3, GREATEST(0, round(v_base - w * 0.5 + random() * 2 - 0.8)::INT));
          v_iss := LEAST(3, GREATEST(0, round(v_base - w * 0.5 + random() * 2 - 0.8)::INT));
          INSERT INTO public.nhatkyuashangngay (ma_chu_ky, ma_ho_so_man, ma_benh_nhan, ngay_cham_diem, ngay_thu_may_trong_chu_ky, diem_san_phu_hss, diem_ngua_iss, trang_thai_ngay)
          VALUES (v_cycle, v_rec, v_pid, v_day, d, v_hss, v_iss, 'HOP_LE');
        END LOOP;
      END LOOP;

      -- AAS7 diary for the last 14 days (swelling episodes on about 40% of the days).
      FOR d IN 0..13 LOOP
        v_flare := random() < 0.4;
        INSERT INTO public.nhatkyaashangngay (ma_benh_nhan, ma_ho_so_man, ngay_theo_doi, co_dot_sung_phu, muc_kho_chiu, han_che_hoat_dong, anh_huong_ngoai_hinh, do_nang_tong_the)
        VALUES (
          v_pid, v_rec, CURRENT_DATE - d, v_flare,
          CASE WHEN v_flare THEN (random() * 3)::INT END,
          CASE WHEN v_flare THEN (random() * 3)::INT END,
          CASE WHEN v_flare THEN (random() * 3)::INT END,
          CASE WHEN v_flare THEN (random() * 3)::INT END
        );
      END LOOP;
    END IF;

    IF v_kind IN (3, 4) THEN
      -- Acute record with one visit (today for every other patient, otherwise within the last three weeks).
      INSERT INTO public.hosobenhan (
        ma_benh_nhan, loai_benh_an, thoi_diem_kham_lan_dau, chan_doan_ban_dau_phong_kham, trang_thai, tien_su_gia_dinh, da_dieu_tri_truoc_kham
      ) VALUES (
        v_pid, 'CAP', (CURRENT_DATE - i % 21)::TIMESTAMPTZ, 'Mày đay cấp',
        CASE WHEN i % 4 = 0 THEN 'completed' ELSE 'in_progress' END, 'Khong', false
      ) RETURNING ma_ho_so INTO v_rec;

      INSERT INTO public.benhanmaydaycap (
        ma_ho_so, nhap_vien, cd_may_day_cap_thong_thuong, cd_may_day_cap_nang, co_nghi_ngo_dot_nay, ten_yeu_to_nghi_ngo, da_dieu_tri_benh_dot_nay, tuoi_lan_dau_bi_benh, so_lan_may_day_cap_truoc
      ) VALUES (v_rec, (i % 8 = 3), (i % 8 <> 3), (i % 8 = 3), true, yeu_to_cap[1 + i % 6], true, 20 + i % 30, i % 3);

      v_day := CASE WHEN i % 2 = 0 THEN CURRENT_DATE ELSE CURRENT_DATE - i % 21 END;
      INSERT INTO public.phienkham (ma_ho_so, ma_bac_si, loai_benh_an, ngay_kham, lan_kham_thu, sot, ngay_hen_tai_kham, tom_tat_buoi_kham, trang_thai)
      VALUES (v_rec, v_doc, 'CAP', v_day, 1, false, v_day + 7, 'Nổi sẩn phù cấp sau tiếp xúc nghi ngờ, theo dõi 1 tuần.', 'completed')
      RETURNING ma_phien_kham INTO v_visit;
      INSERT INTO public.phienkhamcap (ma_phien_kham, co_san_phu, co_anh_san_phu, so_lan_non)
      VALUES (v_visit, true, (i % 3 = 0), i % 3);

      INSERT INTO public.donthuoc (ma_ho_so, ma_phien_kham, ngay_ke_don, trang_thai_don, ghi_chu_dieu_tri)
      VALUES (v_rec, v_visit, v_day, CASE WHEN i % 4 = 0 THEN 'HOAN_THANH' ELSE 'DANG_DIEU_TRI' END, 'Dùng 7 ngày rồi tái khám.')
      RETURNING ma_don_thuoc INTO v_rx;
      INSERT INTO public.chitietdonthuoc (ma_don_thuoc, ma_thuoc, lieu_dung, thoi_gian_dung)
      VALUES (v_rx, v_thuoc[1 + (i + 2) % 5][1], '1 viên x 1 lần/ngày', '7 ngày');
    END IF;

    -- Notifications for the patient's account.
    SELECT ma_tai_khoan INTO v_account FROM public.taikhoan WHERE ma_nguoi = v_pid;
    IF v_account IS NOT NULL THEN
      INSERT INTO public.thongbao (ma_tai_khoan, tieu_de, noi_dung, loai, da_doc, thoi_diem_doc, thoi_diem_tao)
      VALUES
        (v_account, 'Lịch tái khám sắp tới', 'Bạn có lịch tái khám vào ' || to_char(CURRENT_DATE + 3 + i % 10, 'DD/MM/YYYY') || '. Vui lòng đến đúng giờ.', 'appointment', false, NULL, now() - interval '3 hours'),
        (v_account, 'Kết quả xét nghiệm đã có', 'Kết quả xét nghiệm của bạn đã được cập nhật, hãy xem trong hồ sơ.', 'lab_result', (i % 2 = 0), CASE WHEN i % 2 = 0 THEN now() - interval '1 day' END, now() - interval '2 days'),
        (v_account, 'Nhắc ghi nhật ký UAS7', 'Đừng quên chấm điểm ngứa và sẩn phù hôm nay.', 'general', true, now() - interval '5 days', now() - interval '6 days');
    END IF;
  END LOOP;

  -- Notifications for the doctors' accounts.
  FOR v_account IN SELECT ma_tai_khoan FROM public.taikhoan WHERE ma_vai_tro = v_role_doctor LOOP
    INSERT INTO public.thongbao (ma_tai_khoan, tieu_de, noi_dung, loai, da_doc, thoi_diem_doc, thoi_diem_tao)
    VALUES
      (v_account, 'Ca khám hôm nay', 'Bạn có bệnh nhân hẹn khám trong ngày, xem danh sách ở tab Trang chủ.', 'appointment', false, NULL, now() - interval '1 hour'),
      (v_account, 'Bệnh nhân vừa nộp nhật ký UAS7', 'Có chu kỳ UAS7 mới hoàn thành cần xem lại.', 'general', false, NULL, now() - interval '4 hours'),
      (v_account, 'Kết quả cận lâm sàng mới', 'Có kết quả xét nghiệm mới của bệnh nhân bạn phụ trách.', 'lab_result', true, now() - interval '1 day', now() - interval '2 days');
  END LOOP;

  RAISE NOTICE 'bulk seed applied: % patients, % doctors', array_length(v_patients, 1), v_ndoc;
END;
$$;

SELECT
  (SELECT count(*) FROM public.benhnhan)          AS patients,
  (SELECT count(*) FROM public.hosobenhan)        AS records,
  (SELECT count(*) FROM public.phienkham)         AS visits,
  (SELECT count(*) FROM public.chukytheodoiuas7)  AS uas7_cycles,
  (SELECT count(*) FROM public.nhatkyuashangngay) AS uas7_days,
  (SELECT count(*) FROM public.nhatkyaashangngay) AS aas7_days,
  (SELECT count(*) FROM public.donthuoc)          AS prescriptions,
  (SELECT count(*) FROM public.baocaotruoctaikham) AS pre_visit_reports,
  (SELECT count(*) FROM public.thongbao)          AS notifications;
