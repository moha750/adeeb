-- شركاء أدِيب (اعتمد محمد الخانة ٢٠٢٦-١٢-٢٦): مكانُ الشريك على الخريطة، منفصلٌ عن موقعه الإلكترونيّ أو حسابه. اختياريّ.
alter table public.sponsors
  add column if not exists map_url text;

comment on column public.sponsors.map_url is 'رابطُ مكان الشريك من خرائط قوقل أو أبل، ويظهر «مكانهم على الخريطة»';
