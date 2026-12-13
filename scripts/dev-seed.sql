-- Dev-only accounts for running the app against the local backend (backend/docker-compose.yml).
--
-- The backend's DatabaseSeeder already creates, on startup, a branch, an admin (0900000001 / Admin@123), a patient
-- (0912345678 / Patient@123) and sample clinical data, but no doctor. This adds the accounts the README lists for the
-- mock, so the same doctor and admin logins work with and without EXPO_PUBLIC_API_URL:
--   doctor  bacsi@mayday.example / Demo@2026
--   admin   tran.thu.ha          / Admin@2026
-- Fictional people only. Never run this on a shared or production database.
-- Safe to run again: an account whose user name exists is skipped. Phone numbers must not repeat the seeder's, because
-- AUTH_LOGIN also looks accounts up by phone number.
--
-- Run it with: npm run backend:seed   (after the backend has started once)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE FUNCTION pg_temp.seed_staff_account(
    p_username TEXT,
    p_password TEXT,
    p_role TEXT,
    p_full_name TEXT,
    p_gender TEXT,
    p_phone TEXT
) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_branch BIGINT;
    v_person BIGINT;
BEGIN
    IF EXISTS (SELECT 1 FROM public.taikhoan WHERE lower(ten_dang_nhap) = lower(p_username)) THEN
        RETURN;
    END IF;

    -- The branch the backend's seeder creates (it takes the first one too).
    SELECT min(ma_chi_nhanh) INTO v_branch FROM public.chinhanh;
    IF v_branch IS NULL THEN
        RAISE EXCEPTION 'No branch yet: start the backend once so its seeder runs, then run this again.';
    END IF;

    INSERT INTO public.nguoi (ho_ten, gioi_tinh, so_dien_thoai)
    VALUES (p_full_name, p_gender, p_phone)
    RETURNING ma_nguoi INTO v_person;

    INSERT INTO public.nhanvien (ma_nhan_vien, ma_chi_nhanh) VALUES (v_person, v_branch);

    -- BCrypt through pgcrypto ($2a$), which the backend's BCryptPasswordEncoder accepts.
    INSERT INTO public.taikhoan (ma_nguoi, ma_vai_tro, ten_dang_nhap, mat_khau_ma_hoa)
    VALUES (
        v_person,
        (SELECT ma_vai_tro FROM public.vaitro WHERE ten_vai_tro = p_role),
        p_username,
        crypt(p_password, gen_salt('bf', 10))
    );
END;
$$;

SELECT pg_temp.seed_staff_account('bacsi@mayday.example', 'Demo@2026', 'bac_si', 'Trần Minh Anh', 'Nam', '0900000102');
SELECT pg_temp.seed_staff_account('tran.thu.ha', 'Admin@2026', 'admin', 'Trần Thu Hà', 'Nu', '0900000101');
