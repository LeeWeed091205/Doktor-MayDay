-- Fictional clinical sample data for local development (UAS7, lesions, history, screening, AAS7).
-- Run after dev-seed.sql:  npm run backend:seed:clinical   (safe to run again: each block skips when its table has rows).
-- Patients 2 and 6 have a chronic record (3 and 4); patient 7 has an acute one (5). Dates are fixed around 2026-12-14.

-- UAS7: three finished weekly cycles and a running one per chronic patient, with daily ISS (itch) and HSS (wheals) 0-3.
DO $$
DECLARE
  p RECORD;
  w INT;
  d INT;
  cid BIGINT;
  start_day DATE;
  days_scored INT;
  iss INT;
  hss INT;
BEGIN
  IF EXISTS (SELECT 1 FROM chukytheodoiuas7) THEN
    RAISE NOTICE 'chukytheodoiuas7 already has rows, skipped';
    RETURN;
  END IF;

  FOR p IN SELECT * FROM (VALUES (2, 3), (6, 4)) AS t(patient_id, record_id) LOOP
    FOR w IN 0..3 LOOP
      start_day := DATE '2026-11-23' + 7 * w;
      INSERT INTO chukytheodoiuas7 (ma_benh_nhan, ngay_bat_dau, ngay_ket_thuc, trang_thai_chu_ky)
      VALUES (p.patient_id, start_day, start_day + 6, CASE WHEN w < 3 THEN 'HOAN_THANH' ELSE 'DANG_THEO_DOI' END)
      RETURNING ma_chu_ky INTO cid;

      -- Finished weeks have 7 scored days (one day missing in the third); the running week only up to today.
      days_scored := CASE w WHEN 2 THEN 6 WHEN 3 THEN 1 ELSE 7 END;
      FOR d IN 1..days_scored LOOP
        iss := GREATEST(0, LEAST(3, 3 - w + ((d + p.patient_id) % 2) - (d / 5)));
        hss := GREATEST(0, LEAST(3, 3 - w + ((d + p.patient_id + 1) % 2) - (d / 4)));
        INSERT INTO nhatkyuashangngay (
          ma_chu_ky, ma_ho_so_man, ma_benh_nhan, ngay_cham_diem, ngay_thu_may_trong_chu_ky,
          diem_san_phu_hss, diem_ngua_iss, trang_thai_ngay
        ) VALUES (
          cid, p.record_id, p.patient_id, start_day + d - 1, d, hss, iss, 'HOP_LE'
        );
      END LOOP;
    END LOOP;
  END LOOP;
END $$;

-- Lesion episode of patient 2 (chronic record 3): three body sites, a photo file and a photo at each milestone.
DO $$
DECLARE
  episode BIGINT;
  site BIGINT;
  file BIGINT;
  place TEXT;
  stage TEXT;
  s INT;
  m INT;
  itch INT[] := ARRAY[4, 8, 1];
  stages TEXT[] := ARRAY['Khởi phát', 'Đỉnh', 'Bình thường'];
  places TEXT[] := ARRAY['Cẳng tay trái', 'Lưng', 'Mi mắt'];
BEGIN
  IF EXISTS (SELECT 1 FROM dottonthuongda) THEN
    RAISE NOTICE 'dottonthuongda already has rows, skipped';
    RETURN;
  END IF;

  INSERT INTO dottonthuongda (
    ma_benh_nhan, ma_ho_so_man, ten_dot_ton_thuong_da, thoi_diem_xuat_hien,
    ten_thuoc_dung_gan_thoi_diem_xuat_hien, chi_tiet_dot_ton_thuong
  ) VALUES (
    2, 3, 'Đợt nổi mày đay tháng 9', TIMESTAMPTZ '2026-09-14 08:00+07',
    'Ibuprofen', 'Nổi sẩn phù ngứa nhiều về đêm, giảm khi dùng kháng histamine.'
  ) RETURNING ma_dot_ton_thuong_da INTO episode;

  FOR s IN 1..3 LOOP
    place := places[s];
    INSERT INTO vitritonthuong (ma_dot_ton_thuong_da, vi_tri_co_the, thoi_diem_xuat_hien)
    VALUES (episode, place, TIMESTAMPTZ '2026-09-14 08:00+07' + (s - 1) * INTERVAL '2 days')
    RETURNING ma_vi_tri_ton_thuong INTO site;

    FOR m IN 1..3 LOOP
      stage := stages[m];
      INSERT INTO tepdinhkem (
        ma_ho_so, ma_tai_khoan, ten_tep_goc, duong_dan_luu_tru, duong_dan_url,
        dinh_dang_tep, loai_phuong_tien, dung_luong_byte, phan_loai_muc_dich, mo_ta_tep
      ) VALUES (
        3, 2, format('ton-thuong-%s-%s.jpg', s, m), format('seed/lesions/ton-thuong-%s-%s.jpg', s, m),
        format('https://example.invalid/seed/lesions/ton-thuong-%s-%s.jpg', s, m),
        'jpg', 'image/jpeg', 245000 + s * 1000 + m, 'ANH_TON_THUONG', format('%s - %s', place, stage)
      ) RETURNING ma_tep_dinh_kem INTO file;

      INSERT INTO anhchuptonthuong (
        ma_tep_dinh_kem, ma_dot_ton_thuong_da, ma_vi_tri_ton_thuong, thoi_diem_chup, moc_tien_trien,
        diem_ngua_nrs, diem_dau_nrs, diem_bong_rat_nrs, so_luong_not_san, url_anh
      ) VALUES (
        file, episode, site, TIMESTAMPTZ '2026-09-14 09:00+07' + ((s - 1) * 2 + (m - 1) * 7) * INTERVAL '1 day',
        stage, GREATEST(0, itch[m] - (s - 1)), GREATEST(0, itch[m] / 2 - 1), GREATEST(0, itch[m] - s),
        GREATEST(0, itch[m] - 1), format('https://example.invalid/seed/lesions/ton-thuong-%s-%s.jpg', s, m)
      );
    END LOOP;
  END LOOP;
END $$;

-- Personal history for the three records.
INSERT INTO tiensubanthan (
  ma_ho_so, tien_su_co_dia, co_dia_viem_da_co_dia, co_dia_hen, tien_su_di_ung, di_ung_thuoc, di_ung_thuoc_ghi_ro,
  tien_su_phan_ve, tien_su_tu_mien, tien_su_tuyen_giap, tien_su_viem_nhiem_man, tien_su_benh_khac
)
SELECT h.ma_ho_so, 'CO', true, false, 'CO', true, 'Dị ứng penicillin (nổi mẩn sau tiêm)',
       false, false, false, false, false
FROM hosobenhan h
WHERE h.ma_ho_so IN (3, 4, 5) AND NOT EXISTS (SELECT 1 FROM tiensubanthan);

-- Earlier episodes of the chronic records.
INSERT INTO benhsucacdotbenhtruoc (
  ma_ho_so, tung_co_dot_tuong_tu, tuoi_khoi_phat, so_dot_truoc, kieu_dien_bien, bieu_hien_san_phu, bieu_hien_phu_mach,
  da_tung_nhap_vien, so_lan_nhap_vien, thoi_gian_tu_dot_gan_nhat, dien_bien_cac_dot_truoc
)
SELECT m.ma_ho_so, true, 28, 2, 'Tái phát từng đợt', true, false, 'Không', 0, 12,
       'Hai đợt trước tự khỏi sau khi dùng kháng histamine H1 liều chuẩn.'
FROM benhanmaydayman m
WHERE m.ma_ho_so IN (3, 4) AND NOT EXISTS (SELECT 1 FROM benhsucacdotbenhtruoc);

-- Red-alert screenings (none positive) and AAS7 diary entries.
INSERT INTO sanglocbaodongdo (
  ma_benh_nhan, co_kho_tho_kho_khe_nghen_hong, co_chong_mat_tuc_nguc_sap_ngat, co_sung_moi_luoi_co_hong,
  co_dau_bung_non_lien_tuc, da_nhan_nut_goi_cap_cuu, thoi_diem_bat_dau, thoi_diem_hoan_tat
)
SELECT p.id, false, false, false, false, false,
       TIMESTAMPTZ '2026-12-10 08:00+07', TIMESTAMPTZ '2026-12-10 08:02+07'
FROM (VALUES (2), (6), (7)) AS p(id)
WHERE NOT EXISTS (SELECT 1 FROM sanglocbaodongdo);

INSERT INTO nhatkyaashangngay (
  ma_benh_nhan, ma_ho_so_man, ngay_theo_doi, co_dot_sung_phu, muc_kho_chiu, han_che_hoat_dong, anh_huong_ngoai_hinh,
  do_nang_tong_the
)
SELECT 2, 3, DATE '2026-12-10' + g, g = 1, CASE WHEN g = 1 THEN 2 END, CASE WHEN g = 1 THEN 1 END,
       CASE WHEN g = 1 THEN 1 END, CASE WHEN g = 1 THEN 2 END
FROM generate_series(0, 3) AS g
WHERE NOT EXISTS (SELECT 1 FROM nhatkyaashangngay);

-- Reference data and branches.
INSERT INTO chinhanh (ten_chi_nhanh, dia_chi, so_dien_thoai, trang_thai)
SELECT v.*, true
FROM (VALUES
  ('Cơ sở 1 - Bệnh viện Da liễu Trung ương', '15A Phương Mai, Đống Đa, Hà Nội', '02438 576 4825'),
  ('Cơ sở 2 - Bệnh viện Da liễu Trung ương', '79B Nguyễn Bỉnh Khiêm, Hai Bà Trưng, Hà Nội', '02438 213 6781')
) AS v(ten, dia_chi, sdt)
WHERE NOT EXISTS (SELECT 1 FROM chinhanh);

INSERT INTO dacdiemsanphu (ten_dac_diem, mo_ta)
SELECT v.*
FROM (VALUES
  ('Tồn tại dưới 24 giờ', 'Sẩn phù xuất hiện rồi tự biến mất trong vòng 24 giờ.'),
  ('Ngứa nhiều về đêm', 'Ngứa tăng về đêm, ảnh hưởng giấc ngủ.'),
  ('Không để lại sẹo hoặc sắc tố', 'Da trở lại bình thường sau khi sẩn phù lui.'),
  ('Kèm phù mạch', 'Sưng sâu ở môi, mí mắt hoặc bàn tay đi kèm sẩn phù.')
) AS v(ten, mo_ta)
WHERE NOT EXISTS (SELECT 1 FROM dacdiemsanphu);

INSERT INTO chitietthuocdieutritruocdo (ten_thuoc, lieu_dung, thoi_gian_dung, tuan_thu, dap_ung)
SELECT v.*
FROM (VALUES
  ('Cetirizine 10mg', '1 viên mỗi tối', '4 tuần', 'Dùng đều', 'Đáp ứng một phần'),
  ('Loratadine 10mg', '1 viên mỗi sáng', '2 tuần', 'Quên thuốc vài ngày', 'Ít đáp ứng'),
  ('Fexofenadine 180mg', '1 viên mỗi ngày', '3 tuần', 'Dùng đều', 'Đáp ứng tốt')
) AS v(ten, lieu, tg, tuan_thu, dap_ung)
WHERE NOT EXISTS (SELECT 1 FROM chitietthuocdieutritruocdo);

INSERT INTO chidanngungthuoc (ma_don_thuoc, thuoc_can_ngung, ngung_tu_ngay, thoi_gian_ngung_ngay, muc_dich)
SELECT d.ma_don_thuoc, 'Cetirizine 10mg', DATE '2026-12-07', 7, 'Test huyet thanh tu than'
FROM donthuoc d
WHERE d.ma_don_thuoc = (SELECT min(ma_don_thuoc) FROM donthuoc) AND NOT EXISTS (SELECT 1 FROM chidanngungthuoc);

-- Triggers and infection state of the acute record (5), allergy-onset circumstances of records 5 and 3.
INSERT INTO tinhtrangnhiemtrung (
  ma_ho_so, ho_hap_ho, ho_hap_dau_hong, ho_hap_hat_hoi, ho_hap_so_mui, ho_hap_thoi_gian, ho_hap_khoang_cach,
  tiet_nieu_tieu_rat, tiet_nieu_tieu_buot, da_mun, da_nhot
)
SELECT 5, true, true, false, false, 3, 5, false, false, false, false
WHERE NOT EXISTS (SELECT 1 FROM tinhtrangnhiemtrung);

INSERT INTO hoancanhkhoiphatdiung (
  ma_ho_so, thuc_an_nghi_ngo, thuc_an_thoi_gian, thuc_an_tung_bi,
  thuoc_nghi_ngo, thuoc_thoi_gian, thuoc_tung_bi, thuoc_tien_su_ghi_ro,
  con_trung_tung_bi, khac_tung_bi
)
SELECT v.ma_ho_so, v.food, v.food_h, false, v.drug, v.drug_h, v.drug_prior, v.drug_note, false, false
FROM (VALUES
  (5, 'Hải sản', 2, 'Ibuprofen', 4, true, 'Từng nổi mẩn sau khi dùng thuốc giảm đau'),
  (3, NULL, NULL, 'Kháng sinh nhóm penicillin', 6, true, 'Dị ứng penicillin đã ghi nhận')
) AS v(ma_ho_so, food, food_h, drug, drug_h, drug_prior, drug_note)
WHERE NOT EXISTS (SELECT 1 FROM hoancanhkhoiphatdiung);

-- Lesions and scores recorded at the visits.
INSERT INTO chitiettonthuongsanphu (
  ma_phien_kham, dang_ton_thuong, kich_thuoc, thoi_gian_ton_tai, thoi_diem, tinh_trang_dung_thuoc,
  ma_dac_diem_san_phu, so_luong, vi_tri
)
SELECT k.ma_phien_kham, 'Sẩn phù', 15 + k.ma_phien_kham, 6, now() - INTERVAL '3 days', 'Dùng đều',
       (SELECT min(ma_dac_diem_san_phu) FROM dacdiemsanphu), 4 + (k.ma_phien_kham % 3), 'Thân mình, cẳng tay'
FROM phienkhamman k
WHERE NOT EXISTS (SELECT 1 FROM chitiettonthuongsanphu);

INSERT INTO chitiettonthuongcaptinh (
  ma_phien_kham, dang_ton_thuong, kich_thuoc_max_mm, kich_thuoc_min_mm, kich_thuoc_dong_deu_mm, loai_kich_thuoc,
  thoi_gian_ton_tai_tb, so_luong_san_phu, phu_mach_ben, vi_tri
)
SELECT k.ma_phien_kham, 'Sẩn phù', 40, 10, 22, 'Khong deu', 8, 12, false, 'Thân mình, hai chi'
FROM phienkhamcap k
WHERE NOT EXISTS (SELECT 1 FROM chitiettonthuongcaptinh);

INSERT INTO ketquaproms (ma_phien_kham_man, uct_diem, aect_diem, act_diem_legacy, dlqi_diem, cu_q2ol_diem)
SELECT k.ma_phien_kham, 8 + (k.ma_phien_kham % 4), 9, 12, 6 + (k.ma_phien_kham % 5), 38.5
FROM phienkhamman k
WHERE NOT EXISTS (SELECT 1 FROM ketquaproms);

INSERT INTO danhgiamucdohoatdongbenh (
  ma_phien_kham_man, du_du_lieu_7_ngay, ma_nguoi_danh_gia, thoi_diem_danh_gia,
  hss7_san_phu_khong_dung_thuoc, hss7_san_phu_dung_thuoc_deu, hss7_san_phu_dung_thuoc_khong_deu,
  iss7_ngua_khong_dung_thuoc, iss7_ngua_dung_thuoc_deu, iss7_ngua_dung_thuoc_khong_deu,
  uas7_tong_khong_dung_thuoc, uas7_tong_dung_thuoc_deu, uas7_tong_dung_thuoc_khong_deu, ghi_chu
)
SELECT k.ma_phien_kham, true, 1, now() - INTERVAL '1 day', 12, 9, 10, 11, 8, 9, 23, 17, 19,
       'Điểm giảm khi dùng thuốc đều đặn.'
FROM phienkhamman k
WHERE k.ma_phien_kham IN (SELECT min(ma_phien_kham) FROM phienkhamman) AND NOT EXISTS (SELECT 1 FROM danhgiamucdohoatdongbenh);

-- Stimulation tests: one session per chronic visit, a positive and a negative result on the first.
DO $$
DECLARE
  visit RECORD;
  session_id BIGINT;
BEGIN
  IF EXISTS (SELECT 1 FROM phiennghiemphapkichthich) THEN
    RAISE NOTICE 'phiennghiemphapkichthich already has rows, skipped';
    RETURN;
  END IF;

  FOR visit IN SELECT ma_phien_kham FROM phienkhamman ORDER BY ma_phien_kham LOOP
    INSERT INTO phiennghiemphapkichthich (ma_phien_kham, ngung_khang_histamine, thoi_gian_ngung_histamine, ngung_corticoid)
    VALUES (visit.ma_phien_kham, true, 7, false)
    RETURNING ma_phien_nghiem_phap INTO session_id;

    INSERT INTO chitietketquanghiemphap (
      ma_phien_nghiem_phap, loai_nghiem_phap, la_can_nguyen_khac, ket_qua, nguong_gia_tri_so, don_vi_do, diem_ngua_nrs
    ) VALUES
      (session_id, 1, false, 'Duong tinh', 30, 'phut', 5),
      (session_id, 2, false, 'Am tinh', 30, 'phut', 0);
  END LOOP;
END $$;

-- Lab results: blood work for two chronic visits (autologous serum test, thyroid) and one acute visit.
DO $$
DECLARE
  visit RECORD;
  result_id BIGINT;
BEGIN
  IF EXISTS (SELECT 1 FROM ketquacanlamsang) THEN
    RAISE NOTICE 'ketquacanlamsang already has rows, skipped';
    RETURN;
  END IF;

  FOR visit IN SELECT ma_phien_kham FROM phienkhamman ORDER BY ma_phien_kham LIMIT 2 LOOP
    INSERT INTO ketquacanlamsang (ma_phien_kham, loai_ket_qua_can_lam_sang, wbc, crp, ige_toan_phan, thoi_diem_thuc_hien)
    VALUES (visit.ma_phien_kham, 'MAN', 7.2, 3.1, 180, now() - INTERVAL '2 days')
    RETURNING ma_ket_qua_can_lam_sang INTO result_id;

    INSERT INTO ketquacanlamsangman (
      ma_ket_qua_can_lam_sang, test_huyet_thanh_tu_than, asst_duong_kinh_mm, ige_khang_tpo_ket_qua, bat_ket_qua,
      ige_khang_il24_ket_qua, eo, ba_bach_cau, anti_tpo, tsh, ft4, ft3, ana_hep2, sieu_am_tuyen_giap
    ) VALUES (
      result_id, 'Duong tinh', 4.5, 'Am tinh', 'Chua lam', 'Chua lam', 0.2, 0.05, 18, 1.8, 14.2, 4.6, 'Am tinh',
      'Tuyến giáp không to, cấu trúc đồng nhất.'
    );
  END LOOP;

  FOR visit IN SELECT ma_phien_kham FROM phienkhamcap ORDER BY ma_phien_kham LIMIT 1 LOOP
    INSERT INTO ketquacanlamsang (ma_phien_kham, loai_ket_qua_can_lam_sang, wbc, crp, ige_toan_phan, thoi_diem_thuc_hien)
    VALUES (visit.ma_phien_kham, 'CAP', 9.8, 8.4, 240, now() - INTERVAL '1 day')
    RETURNING ma_ket_qua_can_lam_sang INTO result_id;

    INSERT INTO ketquacanlamsangcap (ma_ket_qua_can_lam_sang, lym, neu, plt, tryptase_cap, tryptase_nen)
    VALUES (result_id, 2.1, 6.4, 260, 14, 6);
  END LOOP;
END $$;
