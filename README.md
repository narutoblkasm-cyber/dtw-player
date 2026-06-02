# مشغل DTW - استخراج روابط HLS من Carateen.tv

## الأهداف
- استخراج روابط HLS من موقع carateen.tv لقسم سبيس تون (SP)
- بناء مشغل فيديو يعمل محلياً أو عبر سيرفر

## الملفات
| الملف | الوظيفة |
|-------|---------|
| `server.js` | سيرفر Express: يفك تشفير API + بروكسي HLS |
| `index.html` | واجهة المستخدم: مشغل + 20 حلقة |
| `package.json` | الاعتماديات: express, crypto-js, cors |

## طريقة التشغيل
```powershell
cd C:\Users\Dell\Desktop\DTW
node server.js
```
ثم افتح `http://localhost:3000` في المتصفح

## البيانات المستخرجة

### مفاتيح التشفير
- **المفتاح**: `7annaba3l_loves_crypto_safe_key!` (32 بايت)
- **الخوارزمية**: AES-256-CBC / Pkcs7 padding
- **المصدر**: WatchSP chunk → المصفوفة `_0x53b8` (1902 عنصر بعد الخلط) → `index - 0xa0`

### الروابط الأساسية
- **API الحلقات**: `GET https://carateen.tv/api/sp/episodes?id=1257` (مشفر)
- **API الرابط**: `POST https://carateen.tv/api/sp/episode/link` (مشفر) ← body: `{episodeId, userId: null}`
- **البوستر**: `https://cdn.spacetoongo.com/أبطال الكرة فرسان المجرة/Poster-Arabic-logo.jpg`
- **HLS**: `https://pegasus.{id}.xyz/api/sp/hls/{uuid}/playlist.m3u8`
- **إضافة توكن**: `?token=SUPABASE_JWT&_t=timestamp` (لرابط الفيديو)

### هيدر API
- `X-Carateen-Client: web`
- `Origin: https://carateen.tv`

### حلقات المسلسل (1257 - أبطال الكرة فرسان المجرة)
| # | Slug | Video ID |
|---|------|----------|
| 1 (مجاني) | 56745318 | 637b0bac-5ea6-4a47-a469-c6c23f79a828 |
| 2 (مجاني) | 30451040 | bed5d012-afbe-4d2c-8b1a-4952e0079071 |
| 3 (مميز) | 42419794 | ac726266-8cf2-4188-b194-89be50ac56ed |
| 4 (مميز) | 91499030 | 36b23a06-4550-43d2-8dd7-c364c829d0fa |
| 5 (مميز) | 97210400 | f4a764ca-e0c4-48a9-8ea7-fe051826e4e2 |
| 6 (مميز) | 79185069 | f8e3bf07-0729-41a3-8afc-851993bee898 |
| 7 (مميز) | 63216599 | ecc536b4-16cf-4c76-b6c5-ff7ef2cd1dde |
| 8 (مميز) | 32190264 | f339f87a-505c-47c9-9afd-c5b632b0b30f |
| 9 (مميز) | 55419439 | d16668a4-3279-4be3-ad21-717f02787919 |
| 10 (مميز) | 30182766 | ae922c41-4b36-49a4-b1a3-d5c803d06711 |
| 11 (مميز) | 45533155 | cba94f06-0ee6-4a76-9a6e-c1909082063a |
| 12 (مميز) | 78875921 | 26024bee-7fc2-4f64-a36b-02b247621e59 |
| 13 (مميز) | 92613142 | 06f0f455-ee99-47ca-aef7-fd62a98a2d46 |
| 14 (مميز) | 78325809 | 5e8bc000-2074-4a1d-8e96-f02fe6d2c482 |
| 15 (مميز) | 33610953 | 9afb86ea-9662-422d-a22e-91d85b9903e9 |
| 16 (مميز) | 28057901 | 259a1fbf-4453-403d-906f-1a08c2f34ddd |
| 17 (مميز) | 21650084 | 4d90ff53-d338-4b98-b2d9-eb5fc6572fae |
| 18 (مميز) | 55475575 | 2ef60b64-1e82-48c3-b361-ab3c4647741d |
| 19 (مميز) | 82870950 | 8a22e332-00c2-4421-a721-ddc2e838498b |
| 20 (مميز) | 41483164 | 49c53c01-f6ab-461d-aca8-4157d7a5f9db |

## للنشر على GitHub
```powershell
git init
git add .
git commit -m "initial"
git branch -M main
git remote add origin https://github.com/اسمك/dtw-player.git
git push -u origin main
```

## للتواصل معي
اسألني وأنا تحت أمرك
