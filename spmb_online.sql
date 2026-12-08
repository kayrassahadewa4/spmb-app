--
-- PostgreSQL database dump
--

\restrict IWOw5wLQrwMgq1qmhac2tZOg1mIi8HSwFuxx6doUyYengEf0mdYxYmVykcB6FO0

-- Dumped from database version 17.10
-- Dumped by pg_dump version 17.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_verifikator_id_fkey;
ALTER TABLE IF EXISTS ONLY public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_prodi_id_fkey;
ALTER TABLE IF EXISTS ONLY public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_pendaftar_id_fkey;
ALTER TABLE IF EXISTS ONLY public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_jalur_id_fkey;
ALTER TABLE IF EXISTS ONLY public.pendaftar DROP CONSTRAINT IF EXISTS pendaftar_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.pembayaran DROP CONSTRAINT IF EXISTS pembayaran_pendaftaran_id_fkey;
ALTER TABLE IF EXISTS ONLY public.nilai_seleksi DROP CONSTRAINT IF EXISTS nilai_seleksi_pendaftaran_id_fkey;
ALTER TABLE IF EXISTS ONLY public.detail_pendaftaran DROP CONSTRAINT IF EXISTS detail_pendaftaran_prodi_id_fkey;
ALTER TABLE IF EXISTS ONLY public.detail_pendaftaran DROP CONSTRAINT IF EXISTS detail_pendaftaran_pendaftaran_id_fkey;
ALTER TABLE IF EXISTS ONLY public.berkas_pendaftar DROP CONSTRAINT IF EXISTS berkas_pendaftar_persyaratan_id_fkey;
ALTER TABLE IF EXISTS ONLY public.berkas_pendaftar DROP CONSTRAINT IF EXISTS berkas_pendaftar_pendaftaran_id_fkey;
DROP INDEX IF EXISTS public.users_email_key;
DROP INDEX IF EXISTS public.program_studi_kode_prodi_key;
DROP INDEX IF EXISTS public.persyaratan_kode_key;
DROP INDEX IF EXISTS public.pendaftaran_prodi_id_idx;
DROP INDEX IF EXISTS public.pendaftaran_pendaftar_id_idx;
DROP INDEX IF EXISTS public.pendaftaran_no_pendaftaran_key;
DROP INDEX IF EXISTS public.pendaftaran_jalur_id_idx;
DROP INDEX IF EXISTS public.pendaftar_user_id_key;
DROP INDEX IF EXISTS public.pendaftar_nisn_key;
DROP INDEX IF EXISTS public.pendaftar_nik_key;
DROP INDEX IF EXISTS public.pembayaran_pendaftaran_id_idx;
DROP INDEX IF EXISTS public.pembayaran_kode_invoice_key;
DROP INDEX IF EXISTS public.nilai_seleksi_pendaftaran_id_key;
DROP INDEX IF EXISTS public.jalur_seleksi_kode_jalur_key;
DROP INDEX IF EXISTS public.detail_pendaftaran_prodi_id_idx;
DROP INDEX IF EXISTS public.detail_pendaftaran_pendaftaran_id_prodi_id_key;
DROP INDEX IF EXISTS public.detail_pendaftaran_pendaftaran_id_pilihan_ke_key;
DROP INDEX IF EXISTS public.detail_pendaftaran_pendaftaran_id_idx;
DROP INDEX IF EXISTS public.berkas_pendaftar_persyaratan_id_idx;
DROP INDEX IF EXISTS public.berkas_pendaftar_pendaftaran_id_jenis_berkas_key;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.jurusan DROP CONSTRAINT IF EXISTS program_studi_pkey;
ALTER TABLE IF EXISTS ONLY public.persyaratan DROP CONSTRAINT IF EXISTS persyaratan_pkey;
ALTER TABLE IF EXISTS ONLY public.pendaftaran DROP CONSTRAINT IF EXISTS pendaftaran_pkey;
ALTER TABLE IF EXISTS ONLY public.pendaftar DROP CONSTRAINT IF EXISTS pendaftar_pkey;
ALTER TABLE IF EXISTS ONLY public.pembayaran DROP CONSTRAINT IF EXISTS pembayaran_pkey;
ALTER TABLE IF EXISTS ONLY public.nilai_seleksi DROP CONSTRAINT IF EXISTS nilai_seleksi_pkey;
ALTER TABLE IF EXISTS ONLY public.jalur_seleksi DROP CONSTRAINT IF EXISTS jalur_seleksi_pkey;
ALTER TABLE IF EXISTS ONLY public.detail_pendaftaran DROP CONSTRAINT IF EXISTS detail_pendaftaran_pkey;
ALTER TABLE IF EXISTS ONLY public.berkas_pendaftar DROP CONSTRAINT IF EXISTS berkas_pendaftar_pkey;
ALTER TABLE IF EXISTS ONLY public._prisma_migrations DROP CONSTRAINT IF EXISTS _prisma_migrations_pkey;
ALTER TABLE IF EXISTS public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.persyaratan ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.pendaftaran ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.pendaftar ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.pembayaran ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.nilai_seleksi ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.jurusan ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.jalur_seleksi ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.detail_pendaftaran ALTER COLUMN id DROP DEFAULT;
ALTER TABLE IF EXISTS public.berkas_pendaftar ALTER COLUMN id DROP DEFAULT;
DROP SEQUENCE IF EXISTS public.users_id_seq;
DROP TABLE IF EXISTS public.users;
DROP SEQUENCE IF EXISTS public.program_studi_id_seq;
DROP SEQUENCE IF EXISTS public.persyaratan_id_seq;
DROP TABLE IF EXISTS public.persyaratan;
DROP SEQUENCE IF EXISTS public.pendaftaran_id_seq;
DROP TABLE IF EXISTS public.pendaftaran;
DROP SEQUENCE IF EXISTS public.pendaftar_id_seq;
DROP TABLE IF EXISTS public.pendaftar;
DROP SEQUENCE IF EXISTS public.pembayaran_id_seq;
DROP TABLE IF EXISTS public.pembayaran;
DROP SEQUENCE IF EXISTS public.nilai_seleksi_id_seq;
DROP TABLE IF EXISTS public.nilai_seleksi;
DROP TABLE IF EXISTS public.jurusan;
DROP SEQUENCE IF EXISTS public.jalur_seleksi_id_seq;
DROP TABLE IF EXISTS public.jalur_seleksi;
DROP SEQUENCE IF EXISTS public.detail_pendaftaran_id_seq;
DROP TABLE IF EXISTS public.detail_pendaftaran;
DROP SEQUENCE IF EXISTS public.berkas_pendaftar_id_seq;
DROP TABLE IF EXISTS public.berkas_pendaftar;
DROP TABLE IF EXISTS public._prisma_migrations;
DROP TYPE IF EXISTS public."StatusValidasiBerkas";
DROP TYPE IF EXISTS public."StatusPendaftaran";
DROP TYPE IF EXISTS public."StatusKelulusan";
DROP TYPE IF EXISTS public."StatusDaftarUlang";
DROP TYPE IF EXISTS public."StatusBayar";
DROP TYPE IF EXISTS public."Role";
DROP TYPE IF EXISTS public."JenisKelamin";
--
-- Name: JenisKelamin; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."JenisKelamin" AS ENUM (
    'LAKI_LAKI',
    'PEREMPUAN'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'PENDAFTAR'
);


--
-- Name: StatusBayar; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusBayar" AS ENUM (
    'BELUM_BAYAR',
    'MENUNGGU_KONFIRMASI',
    'LUNAS',
    'DITOLAK',
    'GAGAL'
);


--
-- Name: StatusDaftarUlang; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusDaftarUlang" AS ENUM (
    'BELUM_DAFTAR_ULANG',
    'MENUNGGU_VERIFIKASI',
    'TERKONFIRMASI',
    'MENGUNDURKAN_DIRI'
);


--
-- Name: StatusKelulusan; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusKelulusan" AS ENUM (
    'PROSES_SELEKSI',
    'LULUS',
    'CADANGAN',
    'TIDAK_LULUS'
);


--
-- Name: StatusPendaftaran; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusPendaftaran" AS ENUM (
    'DRAFT',
    'MENUNGGU_VERIFIKASI',
    'PERLU_REVISI',
    'TERVERIFIKASI',
    'DITOLAK'
);


--
-- Name: StatusValidasiBerkas; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusValidasiBerkas" AS ENUM (
    'MENUNGGU',
    'VALID',
    'DITOLAK'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: berkas_pendaftar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.berkas_pendaftar (
    id integer NOT NULL,
    pendaftaran_id integer NOT NULL,
    jenis_berkas character varying(60) NOT NULL,
    file_path character varying(255) NOT NULL,
    status_validasi public."StatusValidasiBerkas" DEFAULT 'MENUNGGU'::public."StatusValidasiBerkas" NOT NULL,
    keterangan_tolak text,
    uploaded_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    persyaratan_id integer
);


--
-- Name: berkas_pendaftar_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.berkas_pendaftar_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: berkas_pendaftar_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.berkas_pendaftar_id_seq OWNED BY public.berkas_pendaftar.id;


--
-- Name: detail_pendaftaran; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.detail_pendaftaran (
    id integer NOT NULL,
    pendaftaran_id integer NOT NULL,
    prodi_id integer NOT NULL,
    pilihan_ke integer NOT NULL
);


--
-- Name: detail_pendaftaran_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.detail_pendaftaran_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: detail_pendaftaran_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.detail_pendaftaran_id_seq OWNED BY public.detail_pendaftaran.id;


--
-- Name: jalur_seleksi; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jalur_seleksi (
    id integer NOT NULL,
    kode_jalur character varying(30) NOT NULL,
    nama_jalur character varying(120) NOT NULL,
    tahun_akademik character varying(20) NOT NULL,
    biaya_pendaftaran numeric(12,2) NOT NULL,
    tanggal_buka timestamp(3) without time zone NOT NULL,
    tanggal_tutup timestamp(3) without time zone NOT NULL,
    is_aktif boolean DEFAULT true NOT NULL
);


--
-- Name: jalur_seleksi_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.jalur_seleksi_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: jalur_seleksi_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.jalur_seleksi_id_seq OWNED BY public.jalur_seleksi.id;


--
-- Name: jurusan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jurusan (
    id integer NOT NULL,
    kode_prodi character varying(30) NOT NULL,
    nama_prodi character varying(150) NOT NULL,
    jenjang character varying(20) NOT NULL,
    fakultas character varying(120) NOT NULL,
    kuota integer NOT NULL,
    is_aktif boolean DEFAULT true NOT NULL,
    deskripsi text DEFAULT ''::text NOT NULL,
    foto_url character varying(255),
    video_url character varying(255),
    kata_kunci_minat text DEFAULT ''::text NOT NULL
);


--
-- Name: nilai_seleksi; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nilai_seleksi (
    id integer NOT NULL,
    pendaftaran_id integer NOT NULL,
    nilai_rapor numeric(5,2) DEFAULT 0 NOT NULL,
    nilai_ujian_cbt numeric(5,2) DEFAULT 0 NOT NULL,
    nilai_wawancara numeric(5,2) DEFAULT 0 NOT NULL,
    nilai_akhir numeric(5,2) DEFAULT 0 NOT NULL,
    catatan_penguji text
);


--
-- Name: nilai_seleksi_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.nilai_seleksi_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: nilai_seleksi_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.nilai_seleksi_id_seq OWNED BY public.nilai_seleksi.id;


--
-- Name: pembayaran; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pembayaran (
    id integer NOT NULL,
    pendaftaran_id integer NOT NULL,
    kode_invoice character varying(50) NOT NULL,
    jumlah_bayar numeric(12,2) NOT NULL,
    metode_pembayaran character varying(60) NOT NULL,
    bukti_bayar_path character varying(255),
    status_bayar public."StatusBayar" DEFAULT 'BELUM_BAYAR'::public."StatusBayar" NOT NULL,
    waktu_bayar timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expired_at timestamp(3) without time zone
);


--
-- Name: pembayaran_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pembayaran_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pembayaran_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pembayaran_id_seq OWNED BY public.pembayaran.id;


--
-- Name: pendaftar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pendaftar (
    id integer NOT NULL,
    user_id integer NOT NULL,
    nik character varying(16) NOT NULL,
    nisn character varying(10) NOT NULL,
    nama_lengkap character varying(150) NOT NULL,
    jenis_kelamin public."JenisKelamin" NOT NULL,
    tempat_lahir character varying(100) NOT NULL,
    tanggal_lahir date NOT NULL,
    agama character varying(30) NOT NULL,
    no_hp character varying(20) NOT NULL,
    alamat text NOT NULL,
    asal_sekolah character varying(150) NOT NULL,
    jurusan_sekolah character varying(100) NOT NULL,
    tahun_lulus integer NOT NULL,
    nama_ayah character varying(150) NOT NULL,
    nama_ibu character varying(150) NOT NULL,
    pekerjaan_ortu character varying(120) NOT NULL
);


--
-- Name: pendaftar_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pendaftar_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pendaftar_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pendaftar_id_seq OWNED BY public.pendaftar.id;


--
-- Name: pendaftaran; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pendaftaran (
    id integer NOT NULL,
    no_pendaftaran character varying(40) NOT NULL,
    pendaftar_id integer NOT NULL,
    jalur_id integer NOT NULL,
    prodi_id integer NOT NULL,
    verifikator_id integer,
    status_pendaftaran public."StatusPendaftaran" DEFAULT 'DRAFT'::public."StatusPendaftaran" NOT NULL,
    status_kelulusan public."StatusKelulusan" DEFAULT 'PROSES_SELEKSI'::public."StatusKelulusan" NOT NULL,
    catatan_verifikator text,
    tanggal_daftar timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    bukti_daftar_ulang_path character varying(255),
    catatan_daftar_ulang text,
    status_daftar_ulang public."StatusDaftarUlang" DEFAULT 'BELUM_DAFTAR_ULANG'::public."StatusDaftarUlang" NOT NULL,
    tanggal_daftar_ulang timestamp(3) without time zone
);


--
-- Name: pendaftaran_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pendaftaran_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: pendaftaran_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pendaftaran_id_seq OWNED BY public.pendaftaran.id;


--
-- Name: persyaratan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persyaratan (
    id integer NOT NULL,
    kode character varying(60) NOT NULL,
    nama character varying(150) NOT NULL,
    deskripsi text NOT NULL,
    wajib boolean DEFAULT true NOT NULL,
    format_diizinkan character varying(120) DEFAULT 'pdf,jpg,jpeg,png,webp'::character varying NOT NULL,
    ukuran_maksimal_kb integer DEFAULT 5120 NOT NULL,
    urutan integer DEFAULT 1 NOT NULL,
    is_aktif boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: persyaratan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.persyaratan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: persyaratan_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.persyaratan_id_seq OWNED BY public.persyaratan.id;


--
-- Name: program_studi_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.program_studi_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: program_studi_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.program_studi_id_seq OWNED BY public.jurusan.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(150) NOT NULL,
    password character varying(255) NOT NULL,
    role public."Role" DEFAULT 'PENDAFTAR'::public."Role" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: berkas_pendaftar id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.berkas_pendaftar ALTER COLUMN id SET DEFAULT nextval('public.berkas_pendaftar_id_seq'::regclass);


--
-- Name: detail_pendaftaran id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detail_pendaftaran ALTER COLUMN id SET DEFAULT nextval('public.detail_pendaftaran_id_seq'::regclass);


--
-- Name: jalur_seleksi id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jalur_seleksi ALTER COLUMN id SET DEFAULT nextval('public.jalur_seleksi_id_seq'::regclass);


--
-- Name: jurusan id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jurusan ALTER COLUMN id SET DEFAULT nextval('public.program_studi_id_seq'::regclass);


--
-- Name: nilai_seleksi id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nilai_seleksi ALTER COLUMN id SET DEFAULT nextval('public.nilai_seleksi_id_seq'::regclass);


--
-- Name: pembayaran id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pembayaran ALTER COLUMN id SET DEFAULT nextval('public.pembayaran_id_seq'::regclass);


--
-- Name: pendaftar id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftar ALTER COLUMN id SET DEFAULT nextval('public.pendaftar_id_seq'::regclass);


--
-- Name: pendaftaran id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran ALTER COLUMN id SET DEFAULT nextval('public.pendaftaran_id_seq'::regclass);


--
-- Name: persyaratan id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persyaratan ALTER COLUMN id SET DEFAULT nextval('public.persyaratan_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
c78864b4-3eaa-4929-8d23-9756b8985edb	61d71cbee1449c67c151990af710c8da05bc454882eab6cc7442885495c154c6	2026-11-26 19:57:31.967703+07	20261126125731_init	\N	\N	2026-11-26 19:57:31.70785+07	1
25d2c47b-187b-4ef5-9f23-0ef4f789c243	45b0be2fc36814e3334ed4010dab01d7f0ff03f33b96b454067269dca1940949	2026-11-27 13:33:55.70677+07	20261127063355_add_daftar_ulang	\N	\N	2026-11-27 13:33:55.518602+07	1
6cdc50d7-9587-493e-87a9-e13938106ba2	6a97b394fde6f80d99035a1f3629e31b3ebb83ad72c6b36ffd1caddd6e24ee4f	2026-12-08 00:22:57.657765+07	20261208002100_align_exam_rubric_schema	\N	\N	2026-12-08 00:22:57.20039+07	1
\.


--
-- Data for Name: berkas_pendaftar; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.berkas_pendaftar (id, pendaftaran_id, jenis_berkas, file_path, status_validasi, keterangan_tolak, uploaded_at, persyaratan_id) FROM stdin;
196	40	PAS_FOTO	/uploads/samples/pas-foto-nadia.svg	VALID	\N	2026-12-07 21:39:08.482	39
197	40	KTP_KARTU_PELAJAR	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.482	40
198	40	KARTU_KELUARGA	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.482	41
199	40	IJAZAH_SKL	/uploads/samples/ijazah-sample.svg	VALID	\N	2026-12-07 21:39:08.482	42
200	40	RAPOR	/uploads/samples/rapor-sample.svg	VALID	\N	2026-12-07 21:39:08.482	43
206	42	PAS_FOTO	/uploads/samples/pas-foto-nadia.svg	VALID	\N	2026-12-07 21:39:08.524	39
207	42	KTP_KARTU_PELAJAR	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.524	40
208	42	KARTU_KELUARGA	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.524	41
209	42	IJAZAH_SKL	/uploads/samples/ijazah-sample.svg	VALID	\N	2026-12-07 21:39:08.524	42
210	42	RAPOR	/uploads/samples/rapor-sample.svg	DITOLAK	Halaman nilai semester 5 buram dan belum terlihat cap sekolah asal.	2026-12-07 21:39:08.524	43
211	43	PAS_FOTO	/uploads/samples/pas-foto-nadia.svg	VALID	\N	2026-12-07 21:39:08.542	39
212	43	KTP_KARTU_PELAJAR	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.542	40
213	43	KARTU_KELUARGA	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.542	41
214	43	IJAZAH_SKL	/uploads/samples/ijazah-sample.svg	VALID	\N	2026-12-07 21:39:08.542	42
215	43	RAPOR	/uploads/samples/rapor-sample.svg	VALID	\N	2026-12-07 21:39:08.542	43
201	41	PAS_FOTO	/uploads/samples/pas-foto-nadia.svg	VALID	\N	2026-12-07 21:39:08.507	39
202	41	KTP_KARTU_PELAJAR	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.507	40
203	41	KARTU_KELUARGA	/uploads/samples/ktp-kk-sample.svg	VALID	\N	2026-12-07 21:39:08.507	41
204	41	IJAZAH_SKL	/uploads/samples/ijazah-sample.svg	VALID	\N	2026-12-07 21:39:08.507	42
205	41	RAPOR	/uploads/samples/rapor-sample.svg	VALID	\N	2026-12-07 21:39:08.507	43
\.


--
-- Data for Name: detail_pendaftaran; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.detail_pendaftaran (id, pendaftaran_id, prodi_id, pilihan_ke) FROM stdin;
45	40	39	1
46	40	40	2
47	41	40	1
48	41	39	2
49	42	41	1
50	43	42	1
\.


--
-- Data for Name: jalur_seleksi; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.jalur_seleksi (id, kode_jalur, nama_jalur, tahun_akademik, biaya_pendaftaran, tanggal_buka, tanggal_tutup, is_aktif) FROM stdin;
35	PRESTASI-2026	Jalur Prestasi Rapor & Kejuaraan	2026/2027	50000.00	2026-10-01 00:00:00	2027-04-30 23:59:59	t
36	DOMISILI-2026	Jalur Domisili / Zonasi Sekitar Sekolah	2026/2027	50000.00	2026-11-01 00:00:00	2027-05-31 23:59:59	t
37	REGULER-2026	Jalur Reguler (Tes Minat & Bakat Kejuruan)	2026/2027	50000.00	2026-11-01 00:00:00	2027-06-30 23:59:59	t
38	AFIRMASI-PIP-2026	Jalur Afirmasi & Beasiswa PIP / SKTM	2026/2027	50000.00	2026-11-01 00:00:00	2027-05-15 23:59:59	t
\.


--
-- Data for Name: jurusan; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.jurusan (id, kode_prodi, nama_prodi, jenjang, fakultas, kuota, is_aktif, deskripsi, foto_url, video_url, kata_kunci_minat) FROM stdin;
39	PPLG	Pengembangan Perangkat Lunak dan Gim	SMK	Teknologi Informasi	72	t	Konsentrasi Keahlian Pengembangan Perangkat Lunak dan Gim (PPLG) di SMK Tunas Media membekali peserta didik dengan keterampilan rekayasa aplikasi web modern, pengembangan aplikasi mobile Android, perancangan basis data relasional, serta pembuatan gim interaktif 2D dan 3D. Siswa dibimbing secara intensif melalui proyek nyata industri perangkat lunak mulai dari analisis kebutuhan pengguna, desain antarmuka UI/UX yang ramah pengguna, penulisan kode backend API yang aman, hingga pengujian dan deployment ke cloud. Lulusan PPLG siap bekerja sebagai Junior Web Developer, Mobile App Programmer, QA Engineer, maupun melanjutkan kuliah di rumpun informatika dan teknik komputer.	/media/jurusan/pplg.png	/media/video/pplg.mp4	teknologi, digital, komputer, pemrograman, aplikasi, web, desain, antarmuka, ui, multimedia, sistem, logika, kreatif
40	DKV	Desain Komunikasi Visual	SMK	Seni & Ekonomi Kreatif	72	t	Konsentrasi Keahlian Desain Komunikasi Visual (DKV) melatih calon kreator digital agar mahir mengolah pesan visual menjadi karya komersial yang estetis dan komunikatif. Kurikulum memadukan prinsip tipografi, ilustrasi digital, desain identitas merek (branding), tata letak media cetak maupun digital, desain antarmuka UI/UX, serta teknik fotografi dan produksi video studio. Peserta didik mempraktikkan alur kerja agensi kreatif melalui studio produksi internal SMK Tunas Media yang bekerja sama dengan mitra UMKM dan industri media nasional. Lulusan berpeluang berkarier sebagai Graphic Designer, Brand Specialist, Illustrator, Video Editor, maupun Digital Creative Freelancer.	/media/jurusan/dkv.png	/media/video/dkv.mp4	desain, kreatif, digital, teknologi, multimedia, antarmuka, ui, komunikasi, branding, fotografi, konten, komputer, bisnis
41	MPLB	Manajemen Perkantoran dan Layanan Bisnis	SMK	Bisnis & Manajemen	72	t	Konsentrasi Keahlian Manajemen Perkantoran dan Layanan Bisnis (MPLB) menyiapkan tenaga administrasi profesional yang cekatan dalam tata kelola kantor modern berbasis teknologi digital. Siswa mempelajari manajemen dokumen dan kearsipan elektronik, penyusunan korespondensi bisnis Indonesia dan Inggris, pengelolaan jadwal pimpinan, protokoler layanan publik, pengoperasian perangkat lunak perkantoran kolaboratif, serta standar pelayanan prima kepada klien. Dilengkapi laboratorium smart office dan simulasi front-office perusahaan, lulusan MPLB banyak terserap sebagai Office Coordinator, Staf Administrasi SDM, Corporate Secretary, dan Customer Service Executive di sektor swasta maupun instansi.	/media/jurusan/mplb.png	/media/video/mplb.mp4	bisnis, administrasi, komunikasi, pelayanan, digital, sistem, manajemen, perkantoran, klien, profesional, manusia
42	LPKC	Layanan Penunjang Keperawatan dan Caregiving	SMK	Kesehatan & Pekerjaan Sosial	36	t	Konsentrasi Keahlian Layanan Penunjang Keperawatan dan Caregiving (LPKC) membentuk tenaga muda bidang kesehatan yang kompeten, empatik, dan disiplin terhadap standar keselamatan pasien. Pembelajaran mencakup prosedur dasar asistensi keperawatan, pemantauan tanda vital, pengendalian infeksi di fasilitas klinik, komunikasi terapeutik bersama pasien dan keluarga, pertolongan pertama kegawatdaruratan dasar, serta praktik pendampingan lansia dan homecare modern. Siswa dibimbing praktisi perawat berpengalaman di ruang praktik kesehatan SMK Tunas Media sehingga siap bekerja di klinik, panti wreda modern, layanan homecare, administrasi rumah sakit, maupun melanjutkan studi keperawatan.	/media/jurusan/lpkc.png	/media/video/lpkc.mp4	pelayanan, komunikasi, manusia, empati, administrasi, klinis, kesehatan, keperawatan, profesional, pendampingan
\.


--
-- Data for Name: nilai_seleksi; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.nilai_seleksi (id, pendaftaran_id, nilai_rapor, nilai_ujian_cbt, nilai_wawancara, nilai_akhir, catatan_penguji) FROM stdin;
12	40	92.50	88.00	90.00	89.85	Kandidat sangat baik di logika dasar serta memiliki minat tinggi pada jurusan PPLG.
13	41	93.00	80.00	96.00	87.90	\N
\.


--
-- Data for Name: pembayaran; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pembayaran (id, pendaftaran_id, kode_invoice, jumlah_bayar, metode_pembayaran, bukti_bayar_path, status_bayar, waktu_bayar, created_at, expired_at) FROM stdin;
43	43	INV-2026-0004	50000.00	TRANSFER_VA	\N	LUNAS	2026-12-07 21:40:50.505	2026-12-07 21:39:08.546	\N
41	41	INV-2026-0002	100000.00	QRIS	\N	LUNAS	2026-12-07 21:49:28.096	2026-12-07 21:39:08.511	\N
40	40	INV-2026-0001	100000.00	TRANSFER_VA	/uploads/samples/bukti-transfer-sample.svg	LUNAS	2026-11-10 10:15:00	2026-12-07 21:39:08.488	\N
42	42	INV-2026-0003	50000.00	TRANSFER_VA	\N	MENUNGGU_KONFIRMASI	\N	2026-12-07 21:39:08.528	\N
\.


--
-- Data for Name: pendaftar; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pendaftar (id, user_id, nik, nisn, nama_lengkap, jenis_kelamin, tempat_lahir, tanggal_lahir, agama, no_hp, alamat, asal_sekolah, jurusan_sekolah, tahun_lulus, nama_ayah, nama_ibu, pekerjaan_ortu) FROM stdin;
40	54	3276014502110001	0114521901	Nadia Putri Maharani	PEREMPUAN	Depok	2011-02-15	Islam	081234567890	Jl. Margonda Raya No. 14, Beji, Kota Depok, Jawa Barat	SMPN 5 Depok	Reguler / Umum	2026	Hendra Wijaya	Ratna Sari	Pegawai Negeri Sipil
41	55	3174021205110004	0119912345	Rakha Pratama Putra	LAKI_LAKI	Jakarta	2011-05-12	Islam	081398765432	Jl. Tebet Timur Dalam No. 28, Tebet, Jakarta Selatan	SMPN 115 Jakarta	Reguler / Umum	2026	Budi Santoso	Dewi Anggraini	Wiraswasta
42	56	3271095407110002	0117711223	Siti Aisyah Rahmawati	PEREMPUAN	Bogor	2011-07-14	Islam	085611223344	Jl. Pajajaran Indah No. 9, Bogor Timur, Kota Bogor	MTsN 1 Bogor	Reguler / Umum	2026	Ahmad Fauzi	Nurul Hidayah	Karyawan Swasta
43	57	3201011903110005	0113344556	Bima Aryo Santoso	LAKI_LAKI	Bogor	2011-03-19	Kristen	082144556677	Jl. Tegar Beriman No. 5, Cibinong, Kabupaten Bogor	SMPN 2 Cibinong	Reguler / Umum	2026	Yohanes Santoso	Maria Kristanti	Guru SMP
\.


--
-- Data for Name: pendaftaran; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pendaftaran (id, no_pendaftaran, pendaftar_id, jalur_id, prodi_id, verifikator_id, status_pendaftaran, status_kelulusan, catatan_verifikator, tanggal_daftar, bukti_daftar_ulang_path, catatan_daftar_ulang, status_daftar_ulang, tanggal_daftar_ulang) FROM stdin;
41	SPMB-2026-0002	41	37	40	52	TERVERIFIKASI	LULUS	Seluruh berkas wajib dinyatakan Valid oleh panitia.	2026-11-22 09:10:00	\N	\N	BELUM_DAFTAR_ULANG	\N
40	SPMB-2026-0001	40	35	39	52	TERVERIFIKASI	LULUS	Seluruh berkas wajib Valid dan terverifikasi.	2026-11-10 08:30:00	\N	\N	BELUM_DAFTAR_ULANG	\N
42	SPMB-2026-0003	42	37	41	52	DITOLAK	PROSES_SELEKSI	Berkas Scan Rapor SMP/MTs Semester 1–5 ditolak. Silakan unggah ulang dokumen perbaikan.	2026-11-18 14:00:00	\N	\N	BELUM_DAFTAR_ULANG	\N
43	SPMB-2026-0004	43	38	42	52	TERVERIFIKASI	PROSES_SELEKSI	Seluruh berkas wajib Valid dan terverifikasi. Silakan lanjutkan pembayaran biaya pendaftaran.	2026-11-20 07:45:00	\N	\N	BELUM_DAFTAR_ULANG	\N
\.


--
-- Data for Name: persyaratan; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.persyaratan (id, kode, nama, deskripsi, wajib, format_diizinkan, ukuran_maksimal_kb, urutan, is_aktif, created_at, updated_at) FROM stdin;
39	PAS_FOTO	Pas Foto Berwarna (3x4)	Pas foto formal terbaru latar belakang rapi untuk kartu peserta seleksi.	t	jpg,jpeg,png,webp	2048	1	t	2026-12-07 21:39:08.414	2026-12-07 21:39:08.414
40	KTP_KARTU_PELAJAR	KIA / Kartu Pelajar / Akta Kelahiran	Identitas resmi calon peserta didik yang masih berlaku dan terbaca jelas.	t	pdf,jpg,jpeg,png,webp	3072	2	t	2026-12-07 21:39:08.417	2026-12-07 21:39:08.417
41	KARTU_KELUARGA	Kartu Keluarga (KK)	Scan asli Kartu Keluarga terbaru untuk validasi NIK dan domisili peserta.	t	pdf,jpg,jpeg,png,webp	3072	3	t	2026-12-07 21:39:08.419	2026-12-07 21:39:08.419
42	IJAZAH_SKL	Ijazah SMP/MTs / Surat Keterangan Lulus (SKL)	Scan ijazah atau SKL resmi yang diterbitkan oleh SMP/MTs asal.	t	pdf,jpg,jpeg,png,webp	5120	4	t	2026-12-07 21:39:08.421	2026-12-07 21:39:08.421
43	RAPOR	Scan Rapor SMP/MTs Semester 1–5	Rekap nilai rapor semester 1 sampai 5 yang telah dilegalisasi sekolah.	t	pdf,jpg,jpeg,png	5120	5	t	2026-12-07 21:39:08.424	2026-12-07 21:39:08.424
44	SERTIFIKAT_PRESTASI	Sertifikat Prestasi / Kartu PIP (Opsional)	Piagam kejuaraan akademik/non-akademik atau kartu KIP/PKH bila ada.	f	pdf,jpg,jpeg,png,webp	3072	6	t	2026-12-07 21:39:08.426	2026-12-07 21:39:08.426
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, password, role, is_active, created_at, updated_at) FROM stdin;
52	admin@smktunasmedia.sch.id	$2b$10$qdX1/ILZZupZZvR08/EU5.mQZDaO/nKTks6t0rxlXImIolgW1FXhe	ADMIN	t	2026-12-07 21:39:08.393	2026-12-07 21:39:08.393
53	panitia@smktunasmedia.sch.id	$2b$10$qdX1/ILZZupZZvR08/EU5.mQZDaO/nKTks6t0rxlXImIolgW1FXhe	ADMIN	t	2026-12-07 21:39:08.411	2026-12-07 21:39:08.411
54	nadia.putri@siswa.smktunasmedia.sch.id	$2b$10$F7XW9HT78tHu/z3cTO9eC.Jsvldgr5Y3HiSCDzXPIiNkXeqIWErz.	PENDAFTAR	t	2026-12-07 21:39:08.458	2026-12-07 21:39:08.458
55	rakha.pratama@siswa.smktunasmedia.sch.id	$2b$10$F7XW9HT78tHu/z3cTO9eC.Jsvldgr5Y3HiSCDzXPIiNkXeqIWErz.	PENDAFTAR	t	2026-12-07 21:39:08.495	2026-12-07 21:39:08.495
56	siti.aisyah@siswa.smktunasmedia.sch.id	$2b$10$F7XW9HT78tHu/z3cTO9eC.Jsvldgr5Y3HiSCDzXPIiNkXeqIWErz.	PENDAFTAR	t	2026-12-07 21:39:08.513	2026-12-07 21:39:08.513
57	bima.santoso@siswa.smktunasmedia.sch.id	$2b$10$F7XW9HT78tHu/z3cTO9eC.Jsvldgr5Y3HiSCDzXPIiNkXeqIWErz.	PENDAFTAR	t	2026-12-07 21:39:08.531	2026-12-07 21:39:08.531
\.


--
-- Name: berkas_pendaftar_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.berkas_pendaftar_id_seq', 215, true);


--
-- Name: detail_pendaftaran_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.detail_pendaftaran_id_seq', 50, true);


--
-- Name: jalur_seleksi_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.jalur_seleksi_id_seq', 38, true);


--
-- Name: nilai_seleksi_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.nilai_seleksi_id_seq', 13, true);


--
-- Name: pembayaran_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pembayaran_id_seq', 43, true);


--
-- Name: pendaftar_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pendaftar_id_seq', 43, true);


--
-- Name: pendaftaran_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pendaftaran_id_seq', 43, true);


--
-- Name: persyaratan_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.persyaratan_id_seq', 44, true);


--
-- Name: program_studi_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.program_studi_id_seq', 42, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 57, true);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: berkas_pendaftar berkas_pendaftar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.berkas_pendaftar
    ADD CONSTRAINT berkas_pendaftar_pkey PRIMARY KEY (id);


--
-- Name: detail_pendaftaran detail_pendaftaran_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detail_pendaftaran
    ADD CONSTRAINT detail_pendaftaran_pkey PRIMARY KEY (id);


--
-- Name: jalur_seleksi jalur_seleksi_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jalur_seleksi
    ADD CONSTRAINT jalur_seleksi_pkey PRIMARY KEY (id);


--
-- Name: nilai_seleksi nilai_seleksi_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nilai_seleksi
    ADD CONSTRAINT nilai_seleksi_pkey PRIMARY KEY (id);


--
-- Name: pembayaran pembayaran_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pembayaran
    ADD CONSTRAINT pembayaran_pkey PRIMARY KEY (id);


--
-- Name: pendaftar pendaftar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftar
    ADD CONSTRAINT pendaftar_pkey PRIMARY KEY (id);


--
-- Name: pendaftaran pendaftaran_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran
    ADD CONSTRAINT pendaftaran_pkey PRIMARY KEY (id);


--
-- Name: persyaratan persyaratan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persyaratan
    ADD CONSTRAINT persyaratan_pkey PRIMARY KEY (id);


--
-- Name: jurusan program_studi_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jurusan
    ADD CONSTRAINT program_studi_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: berkas_pendaftar_pendaftaran_id_jenis_berkas_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX berkas_pendaftar_pendaftaran_id_jenis_berkas_key ON public.berkas_pendaftar USING btree (pendaftaran_id, jenis_berkas);


--
-- Name: berkas_pendaftar_persyaratan_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX berkas_pendaftar_persyaratan_id_idx ON public.berkas_pendaftar USING btree (persyaratan_id);


--
-- Name: detail_pendaftaran_pendaftaran_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX detail_pendaftaran_pendaftaran_id_idx ON public.detail_pendaftaran USING btree (pendaftaran_id);


--
-- Name: detail_pendaftaran_pendaftaran_id_pilihan_ke_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX detail_pendaftaran_pendaftaran_id_pilihan_ke_key ON public.detail_pendaftaran USING btree (pendaftaran_id, pilihan_ke);


--
-- Name: detail_pendaftaran_pendaftaran_id_prodi_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX detail_pendaftaran_pendaftaran_id_prodi_id_key ON public.detail_pendaftaran USING btree (pendaftaran_id, prodi_id);


--
-- Name: detail_pendaftaran_prodi_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX detail_pendaftaran_prodi_id_idx ON public.detail_pendaftaran USING btree (prodi_id);


--
-- Name: jalur_seleksi_kode_jalur_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX jalur_seleksi_kode_jalur_key ON public.jalur_seleksi USING btree (kode_jalur);


--
-- Name: nilai_seleksi_pendaftaran_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX nilai_seleksi_pendaftaran_id_key ON public.nilai_seleksi USING btree (pendaftaran_id);


--
-- Name: pembayaran_kode_invoice_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pembayaran_kode_invoice_key ON public.pembayaran USING btree (kode_invoice);


--
-- Name: pembayaran_pendaftaran_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pembayaran_pendaftaran_id_idx ON public.pembayaran USING btree (pendaftaran_id);


--
-- Name: pendaftar_nik_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pendaftar_nik_key ON public.pendaftar USING btree (nik);


--
-- Name: pendaftar_nisn_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pendaftar_nisn_key ON public.pendaftar USING btree (nisn);


--
-- Name: pendaftar_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pendaftar_user_id_key ON public.pendaftar USING btree (user_id);


--
-- Name: pendaftaran_jalur_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pendaftaran_jalur_id_idx ON public.pendaftaran USING btree (jalur_id);


--
-- Name: pendaftaran_no_pendaftaran_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pendaftaran_no_pendaftaran_key ON public.pendaftaran USING btree (no_pendaftaran);


--
-- Name: pendaftaran_pendaftar_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pendaftaran_pendaftar_id_idx ON public.pendaftaran USING btree (pendaftar_id);


--
-- Name: pendaftaran_prodi_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pendaftaran_prodi_id_idx ON public.pendaftaran USING btree (prodi_id);


--
-- Name: persyaratan_kode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX persyaratan_kode_key ON public.persyaratan USING btree (kode);


--
-- Name: program_studi_kode_prodi_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX program_studi_kode_prodi_key ON public.jurusan USING btree (kode_prodi);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: berkas_pendaftar berkas_pendaftar_pendaftaran_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.berkas_pendaftar
    ADD CONSTRAINT berkas_pendaftar_pendaftaran_id_fkey FOREIGN KEY (pendaftaran_id) REFERENCES public.pendaftaran(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: berkas_pendaftar berkas_pendaftar_persyaratan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.berkas_pendaftar
    ADD CONSTRAINT berkas_pendaftar_persyaratan_id_fkey FOREIGN KEY (persyaratan_id) REFERENCES public.persyaratan(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: detail_pendaftaran detail_pendaftaran_pendaftaran_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detail_pendaftaran
    ADD CONSTRAINT detail_pendaftaran_pendaftaran_id_fkey FOREIGN KEY (pendaftaran_id) REFERENCES public.pendaftaran(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: detail_pendaftaran detail_pendaftaran_prodi_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detail_pendaftaran
    ADD CONSTRAINT detail_pendaftaran_prodi_id_fkey FOREIGN KEY (prodi_id) REFERENCES public.jurusan(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: nilai_seleksi nilai_seleksi_pendaftaran_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nilai_seleksi
    ADD CONSTRAINT nilai_seleksi_pendaftaran_id_fkey FOREIGN KEY (pendaftaran_id) REFERENCES public.pendaftaran(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pembayaran pembayaran_pendaftaran_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pembayaran
    ADD CONSTRAINT pembayaran_pendaftaran_id_fkey FOREIGN KEY (pendaftaran_id) REFERENCES public.pendaftaran(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pendaftar pendaftar_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftar
    ADD CONSTRAINT pendaftar_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pendaftaran pendaftaran_jalur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran
    ADD CONSTRAINT pendaftaran_jalur_id_fkey FOREIGN KEY (jalur_id) REFERENCES public.jalur_seleksi(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: pendaftaran pendaftaran_pendaftar_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran
    ADD CONSTRAINT pendaftaran_pendaftar_id_fkey FOREIGN KEY (pendaftar_id) REFERENCES public.pendaftar(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pendaftaran pendaftaran_prodi_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran
    ADD CONSTRAINT pendaftaran_prodi_id_fkey FOREIGN KEY (prodi_id) REFERENCES public.jurusan(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: pendaftaran pendaftaran_verifikator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pendaftaran
    ADD CONSTRAINT pendaftaran_verifikator_id_fkey FOREIGN KEY (verifikator_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict IWOw5wLQrwMgq1qmhac2tZOg1mIi8HSwFuxx6doUyYengEf0mdYxYmVykcB6FO0

