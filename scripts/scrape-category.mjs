import fs from "node:fs/promises";
import path from "node:path";

const DEFAULTS = {
  imageLimit: 10,
  dataDir: "assets/data",
  imageDir: "assets/products",
  imageBase: "",
};

function printHelp() {
  console.log(`
Usage:
  npm run scrape -- "<category-url>" [options]

Options:
  --image-limit=10       So anh tai xuong. Dat 0 de bo qua tai anh.
  --data-dir=assets/data Thu muc luu file JSON/CSV.
  --image-dir=assets/products
                         Thu muc luu anh local.
  --image-base=/products Base URL cho UI. Neu ban phuc vu anh qua public/CDN, dat gia tri o day.
  --output-name=slug     Dat ten file dau ra thu cong.
  --help                 Hien thi huong dan.

Examples:
  npm run scrape -- "https://ledoan-irp.com/san-pham-rema-tip-top"
  npm run scrape -- "https://domain.com/category" --image-limit=20 --image-base=/products
  `.trim());
}

function parseArgs(argv) {
  const options = { ...DEFAULTS, outputName: "" };
  const positional = [];

  for (const arg of argv) {
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }

    const [flag, rawValue = ""] = arg.split("=");
    const value = rawValue.trim();

    if (flag === "--help") {
      options.help = true;
    } else if (flag === "--image-limit") {
      options.imageLimit = Number(value);
    } else if (flag === "--data-dir") {
      options.dataDir = value;
    } else if (flag === "--image-dir") {
      options.imageDir = value;
    } else if (flag === "--image-base") {
      options.imageBase = value;
    } else if (flag === "--output-name") {
      options.outputName = value;
    } else {
      throw new Error(`Unknown option: ${flag}`);
    }
  }

  return { url: positional[0] || "", options };
}

function ensureNumber(value, fallback) {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function slugify(input) {
  return String(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function decodeHtml(html) {
  const namedEntities = {
    agrave: "à",
    aacute: "á",
    acirc: "â",
    atilde: "ã",
    egrave: "è",
    eacute: "é",
    ecirc: "ê",
    igrave: "ì",
    iacute: "í",
    ograve: "ò",
    oacute: "ó",
    ocirc: "ô",
    otilde: "õ",
    ugrave: "ù",
    uacute: "ú",
    yacute: "ý",
    Agrave: "À",
    Aacute: "Á",
    Acirc: "Â",
    Atilde: "Ã",
    Egrave: "È",
    Eacute: "É",
    Ecirc: "Ê",
    Igrave: "Ì",
    Iacute: "Í",
    Ograve: "Ò",
    Oacute: "Ó",
    Ocirc: "Ô",
    Otilde: "Õ",
    Ugrave: "Ù",
    Uacute: "Ú",
    Yacute: "Ý",
    abreve: "ă",
    Abreve: "Ă",
    ccedil: "ç",
    Ccedil: "Ç",
    nbsp: " ",
    amp: "&",
    quot: '"',
    lt: "<",
    gt: ">",
    rsquo: "'",
    lsquo: "'",
    rdquo: '"',
    ldquo: '"',
    ndash: "-",
    mdash: "-",
    mu: "μ",
  };

  return String(html)
    .replace(/&([a-zA-Z]+);/g, (full, name) => namedEntities[name] ?? full)
    .replace(/&#([0-9]+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function stripTags(html) {
  return decodeHtml(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/div>/gi, "\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extractOne(html, pattern) {
  const match = html.match(pattern);
  return match ? match[1].trim() : "";
}

function resolveUrl(pathOrUrl, baseUrl) {
  if (!pathOrUrl) return "";
  return new URL(pathOrUrl, baseUrl).toString();
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; B2BScraper/1.0)",
      accept: "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status} for ${url}`);
  }
  return response.text();
}

function extractCategoryTitle(html, url) {
  const h1 = stripTags(extractOne(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i));
  if (h1) return h1;

  const title = stripTags(extractOne(html, /<title[^>]*>([\s\S]*?)<\/title>/i));
  if (title) return title;

  const pathname = new URL(url).pathname.split("/").filter(Boolean).pop() || "category";
  return pathname;
}

function extractProductLinks(categoryHtml, categoryUrl) {
  const links = [];
  const seen = new Set();
  const section = categoryHtml.split('<div class="footer_main">')[0];
  const patterns = [
    /<a[^>]+title="[^"]+"[^>]+href="([^"]+)"[^>]*>\s*<img/gi,
    /<h3[^>]*>\s*<a[^>]+href="([^"]+)"/gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(section)) !== null) {
      const url = resolveUrl(match[1], categoryUrl);
      if (!seen.has(url)) {
        seen.add(url);
        links.push(url);
      }
    }
    if (links.length > 0) break;
  }

  return links;
}

function extractLongDescription(html) {
  const detailTab = extractOne(
    html,
    /<div class="resp-tabs-container[^"]*">\s*<div>([\s\S]*?)<\/div>\s*<div>/i
  );
  if (detailTab) return stripTags(detailTab);

  const accordion = extractOne(
    html,
    /<button class="accordion">Thông tin chi tiết<\/button>\s*<div class="panel">([\s\S]*?)<\/div>\s*(?:<button class="accordion">|<\/div>\s*<\/div>)/i
  );
  return stripTags(accordion);
}

function parseProductPage(url, html, id) {
  const title = decodeHtml(extractOne(html, /<p class="title-pro-detail">([\s\S]*?)<\/p>/i));
  const price = stripTags(
    extractOne(html, /<div class="tbl_detail_item price-detail">[\s\S]*?<p>([\s\S]*?)<\/p>/i)
  );
  const shortDescription = decodeHtml(
    extractOne(html, /<meta itemprop="description" content="([\s\S]*?)"\s*\/?>/i)
  )
    .replace(/\s+/g, " ")
    .trim();
  const imageSource =
    resolveUrl(extractOne(html, /<meta property="og:image" content="([^"]+)"/i), url) ||
    resolveUrl(extractOne(html, /<meta itemprop="image" content="([^"]+)"/i), url);
  const longDescription = extractLongDescription(html);
  const slug = slugify(new URL(url).pathname.split("/").filter(Boolean).pop() || title || `product-${id}`);

  return {
    id,
    slug,
    name: title,
    price: price || "",
    image_source: imageSource,
    image_relative_path: "",
    image_public_path: "",
    short_description: shortDescription,
    long_description: longDescription,
    source_url: url,
  };
}

function extensionFromUrl(url) {
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  return ext || ".jpg";
}

function toCsv(rows) {
  const escape = (value) => {
    const text = value == null ? "" : String(value);
    if (/[",\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  };

  return rows.map((row) => row.map(escape).join(",")).join("\n");
}

async function downloadImage(url, destinationPath) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; B2BScraper/1.0)",
      accept: "image/*,*/*;q=0.8",
    },
  });
  if (!response.ok) {
    throw new Error(`Image download failed ${response.status} for ${url}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  await fs.writeFile(destinationPath, Buffer.from(arrayBuffer));
}

async function main() {
  const { url, options } = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  if (!url) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  const categoryUrl = new URL(url).toString();
  const imageLimit = ensureNumber(options.imageLimit, DEFAULTS.imageLimit);
  const categoryHtml = await fetchText(categoryUrl);
  const categoryTitle = extractCategoryTitle(categoryHtml, categoryUrl);
  const datasetSlug =
    slugify(options.outputName || new URL(categoryUrl).pathname.split("/").filter(Boolean).pop() || categoryTitle) ||
    "scraped-category";

  const productLinks = extractProductLinks(categoryHtml, categoryUrl);
  if (productLinks.length === 0) {
    throw new Error("Khong tim thay link san pham nao trong trang danh muc.");
  }

  const projectRoot = process.cwd();
  const dataDir = path.resolve(projectRoot, options.dataDir);
  const imageDir = path.resolve(projectRoot, options.imageDir, datasetSlug);
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(imageDir, { recursive: true });

  const products = [];
  for (const [index, productUrl] of productLinks.entries()) {
    const html = await fetchText(productUrl);
    const product = parseProductPage(productUrl, html, index + 1);

    if (product.image_source && index < imageLimit) {
      const ext = extensionFromUrl(product.image_source);
      const filename = `${product.slug}${ext}`;
      const filePath = path.join(imageDir, filename);
      await downloadImage(product.image_source, filePath);

      product.image_relative_path = path.relative(projectRoot, filePath).replaceAll(path.sep, "/");
      if (options.imageBase) {
        const base = options.imageBase.replace(/\/+$/, "");
        product.image_public_path = `${base}/${datasetSlug}/${filename}`;
      }
    }

    products.push(product);
    console.log(`[${index + 1}/${productLinks.length}] ${product.name || product.slug}`);
  }

  const jsonPayload = {
    generated_at: new Date().toISOString(),
    category_url: categoryUrl,
    category_title: categoryTitle,
    dataset_slug: datasetSlug,
    total_products: products.length,
    downloaded_images: Math.min(imageLimit, products.length),
    products,
  };

  const jsonPath = path.join(dataDir, `${datasetSlug}.json`);
  const csvPath = path.join(dataDir, `${datasetSlug}.csv`);
  const rows = [
    [
      "id",
      "slug",
      "name",
      "price",
      "image_source",
      "image_relative_path",
      "image_public_path",
      "short_description",
      "long_description",
      "source_url",
    ],
    ...products.map((product) => [
      product.id,
      product.slug,
      product.name,
      product.price,
      product.image_source,
      product.image_relative_path,
      product.image_public_path,
      product.short_description,
      product.long_description,
      product.source_url,
    ]),
  ];

  await fs.writeFile(jsonPath, JSON.stringify(jsonPayload, null, 2), "utf8");
  await fs.writeFile(csvPath, toCsv(rows), "utf8");

  console.log("");
  console.log("Done");
  console.log(`JSON: ${path.relative(projectRoot, jsonPath)}`);
  console.log(`CSV:  ${path.relative(projectRoot, csvPath)}`);
  console.log(`Images folder: ${path.relative(projectRoot, imageDir)}`);
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
