# B2B Project

Project nay da duoc bo sung mot CLI scrape de ban co the paste URL danh muc WordPress va chay truc tiep trong terminal.

## 1. Cach chay nhanh

Di chuyen vao thu muc du an:

```bash
cd /Users/xuanthanh/Documents/b2b/project-b2b
```

Chay scrape voi URL danh muc:

```bash
npm run scrape -- "https://ledoan-irp.com/san-pham-rema-tip-top"
```

Neu chi muon tai 10 anh dau tien:

```bash
npm run scrape -- "https://ledoan-irp.com/san-pham-rema-tip-top" --image-limit=10
```

Neu ban muon tao URL anh phuc vu cho UI:

```bash
npm run scrape -- "https://ledoan-irp.com/san-pham-rema-tip-top" --image-limit=10 --image-base=/products
```

## 2. Dau ra duoc luu o dau

Sau moi lan scrape, script se tao:

- `assets/data/<dataset-slug>.json`
- `assets/data/<dataset-slug>.csv`
- `assets/products/<dataset-slug>/...anh...`

Vi du:

- `assets/data/san-pham-rema-tip-top.json`
- `assets/data/san-pham-rema-tip-top.csv`
- `assets/products/san-pham-rema-tip-top/...`

## 3. Cac tham so quan trong

- `--image-limit=10`
  So luong anh tai xuong. Dat `0` neu chi muon lay text data.

- `--data-dir=assets/data`
  Thu muc luu JSON va CSV.

- `--image-dir=assets/products`
  Thu muc goc luu anh.

- `--image-base=/products`
  Base URL de frontend render anh. Script se them truong `image_public_path`.

- `--output-name=ten-bat-ky`
  Tu dat ten file output neu ban khong muon dung slug cua URL.

## 4. Command mau de dung hang ngay

### Case 1: scrape nhanh, chi giu 10 anh

```bash
npm run scrape -- "https://domain.com/danh-muc" --image-limit=10
```

### Case 2: scrape de frontend render anh truc tiep

Neu server cua ban phuc vu anh qua `/products`, dung:

```bash
npm run scrape -- "https://domain.com/danh-muc" --image-limit=10 --image-base=/products
```

Luc nay trong JSON moi item se co dang:

```json
{
  "id": 1,
  "slug": "cement-sc2000-keo-dn-bng-ti",
  "name": "CEMENT SC2000 (KEO DAN BANG TAI)",
  "price": "Lien he",
  "image_source": "https://domain.com/image.png",
  "image_relative_path": "assets/products/san-pham-rema-tip-top/cement-sc2000-keo-dn-bng-ti.png",
  "image_public_path": "/products/san-pham-rema-tip-top/cement-sc2000-keo-dn-bng-ti.png",
  "short_description": "...",
  "long_description": "...",
  "source_url": "https://domain.com/product"
}
```

## 5. Cach dua data vao UI

Co 2 cach pho bien:

### Cach A: dung JSON lam nguon du lieu

Ban doc file JSON va render danh sach san pham.

Neu UI cua ban da co backend/API, day la cach gon nhat.

### Cach B: dung CSV de mo bang Excel

File CSV duoc tao de ban:

- mo bang Excel
- kiem tra nhanh du lieu
- import vao he thong khac

## 6. Logic code trong scraper

File chinh:

- `scripts/scrape-category.mjs`

Ben trong script co 6 nhom logic chinh:

### 6.1. Parse command line

Ham `parseArgs()` doc command:

- URL danh muc
- so anh can tai
- thu muc output
- base URL cho UI

Y nghia:
ban khong can sua code moi lan scrape, chi doi command.

### 6.2. Fetch HTML

Ham `fetchText()` dung `fetch()` co san cua Node de lay HTML.

Y nghia:
khong can cai them package nhu axios hay cheerio.

### 6.3. Rut trich link san pham

Ham `extractProductLinks()` tim cac the `<a href="...">` ben trong trang danh muc.

No uu tien pattern phu hop voi theme WordPress ma ban da scrape:

- anchor co `title` + `img`
- fallback qua `h3 > a`

Y nghia:
neu giao dien thay doi nhe, script van co co hoi lay duoc link.

### 6.4. Rut trich du lieu tu trang chi tiet

Ham `parseProductPage()` lay:

- ten
- gia
- anh goc
- mo ta ngan
- mo ta dai
- URL nguon

No doc cac phan HTML:

- `title-pro-detail`
- `price-detail`
- `meta itemprop="description"`
- `meta property="og:image"`
- tab dau tien trong `resp-tabs-container`

Y nghia:
day la noi quan trong nhat. Neu mot site WordPress khac dung class khac, ban se sua o day.

### 6.5. Download anh theo batch

Trong `main()`, script chi tai so anh theo `--image-limit`.

Y nghia:

- tranh nang may
- tranh ton o dia
- de upload OneDrive/CDN theo dot

### 6.6. Xuat JSON va CSV

Cuoi cung script ghi:

- JSON de app/API dung
- CSV de nguoi dung mo bang Excel

Y nghia:
tach ro file cho may doc va file cho nguoi doc.

## 7. Khi nao can sua code

Ban thuong chi can sua script khi:

1. Site doi HTML structure.
2. Ten class khong con la `title-pro-detail`, `price-detail`, ...
3. Ban muon lay them field nhu:
   `sku`, `brand`, `origin`, `weight`.
4. Ban muon luu output sang thu muc khac.

Noi sua thuong gap nhat:

- `extractProductLinks()`
- `parseProductPage()`
- `extractLongDescription()`

## 8. Quy trinh de scrape tiep ve sau

Khi ban can scrape mot danh muc moi, lam dung 5 buoc:

1. Mo terminal trong du an.
2. Chay:

```bash
npm run scrape -- "<url-danh-muc-moi>" --image-limit=10
```

3. Mo file `assets/data/<slug>.json` de kiem tra.
4. Neu can, mo file CSV bang Excel de soat tay.
5. Dua JSON vao UI, hoac dua tiep vao API/DB.

## 9. Goi y de hoc nhanh tu code nay

Neu ban muon hoc tu script nay, hay doc theo thu tu:

1. `parseArgs()`
2. `fetchText()`
3. `extractProductLinks()`
4. `parseProductPage()`
5. `main()`

Cach doc nay de hieu duoc luong:

- nhan input
- lay HTML
- tim link
- vao tung trang chi tiet
- tao output

## 10. Luu y thuc te

- Khong phai WordPress nao cung giong nhau.
- Script nay hien duoc toi uu cho pattern site ban dang scrape.
- Neu doi site, co the chi can sua mot vai regex.
- Neu ban muon UI render anh truc tiep trong browser, ve sau nen phuc vu anh qua:
  - `public/`
  - backend static route
  - CDN

## 11. Lenh co san

```bash
npm run scrape:help
```

## 12. Frontend commands

```bash
npm install
npm run dev
npm run build
```
