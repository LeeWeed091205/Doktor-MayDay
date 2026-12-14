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
