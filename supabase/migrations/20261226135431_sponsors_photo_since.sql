-- شركاء أدِيب (اعتمد محمد الخانتين ٢٠٢٦-١٢-٢٦): صورةٌ مما صنعناه معًا، وسنةُ بداية الشراكة. كلتاهما اختياريّة.
alter table public.sponsors
  add column if not exists photo_url text,
  add column if not exists since_year smallint;

alter table public.sponsors
  add constraint sponsors_since_year_check check (since_year is null or since_year between 2000 and 2100);

comment on column public.sponsors.photo_url is 'صورةٌ من عملٍ جمعنا بالشريك، تُشبك في صفحة إهدائه بالرئيسية';
comment on column public.sponsors.since_year is 'سنةُ بداية الشراكة الميلاديّة، وتظهر «معنا منذ …»';
