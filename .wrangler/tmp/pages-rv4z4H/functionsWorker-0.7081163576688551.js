var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../src/lib/seo.ts
var SITE_URL = "https://riztranslation.pages.dev";
var SITE_NAME = "Riztranslation";
var DEFAULT_IMAGE = "https://i.imgur.com/uaZ4pwN.jpeg";
var HOME_TITLE = "Baca Manga & Light Novel Bahasa Indonesia | Riztranslation";
var HOME_DESCRIPTION = "Baca manga, light novel, dan web manga bahasa Indonesia gratis. Terjemahan Riztranslation, chapter terbaru diperbarui rutin.";
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function toPlainText(html) {
  return html.replace(/<[^>]*>/g, " ").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match2, entity) => {
    if (entity[0] !== "#") return ENTITIES[entity.toLowerCase()] ?? match2;
    const hex = entity[1].toLowerCase() === "x";
    const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code <= 1114111 ? String.fromCodePoint(code) : match2;
  }).replace(/\s+/g, " ").trim();
}
__name(toPlainText, "toPlainText");
function truncate(text, max = 160) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}\u2026`;
}
__name(truncate, "truncate");
function chapterLabel(c) {
  return `${c.volume ? `Vol. ${c.volume} ` : ""}Chapter ${c.chapter}`;
}
__name(chapterLabel, "chapterLabel");
function fitTitle(title) {
  const branded = `${title} | ${SITE_NAME}`;
  return branded.length <= 60 ? branded : title;
}
__name(fitTitle, "fitTitle");
var kind = /* @__PURE__ */ __name((book) => book.type?.trim().replace(/[_-]+/g, " ").toLowerCase() || "komik", "kind");
function fullName(book) {
  const alt = book.alt_judul?.trim();
  return alt && alt.toLowerCase() !== book.judul.toLowerCase() ? `${book.judul} (${truncate(alt, 60)})` : book.judul;
}
__name(fullName, "fullName");
function bookSeo(book) {
  const synopsis = toPlainText(book.synopsis ?? "");
  return {
    title: fitTitle(`${book.judul} Bahasa Indonesia`),
    description: truncate(`Baca ${kind(book)} ${fullName(book)} bahasa Indonesia gratis. ${synopsis}`.trim()),
    image: book.cover || DEFAULT_IMAGE
  };
}
__name(bookSeo, "bookSeo");
function chapterSeo(book, chapter) {
  const label = chapterLabel(chapter);
  const name = chapter.nama ? `: ${chapter.nama}` : "";
  return {
    title: fitTitle(`${book.judul} ${label} Bahasa Indonesia`),
    description: truncate(`Baca ${kind(book)} ${fullName(book)} ${label}${name} terjemahan Indonesia gratis di ${SITE_NAME}.`),
    image: chapter.thumbnail || book.cover || DEFAULT_IMAGE
  };
}
__name(chapterSeo, "chapterSeo");

// ../src/lib/ogKey.ts
var CLOUD_NAME = "dwswkz2sk";
var DESIGN = "v2";
function hash(parts) {
  const input = JSON.stringify(parts.map((p) => String(p ?? "").trim()));
  let h = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(input)) {
    h = BigInt.asUintN(64, (h ^ BigInt(byte)) * 0x100000001b3n);
  }
  return h.toString(36);
}
__name(hash, "hash");
var bookCardId = /* @__PURE__ */ __name((b) => `og-book-${hash([DESIGN, b.judul, b.type, b.cover, b.author, b.artist])}`, "bookCardId");
var chapterCardId = /* @__PURE__ */ __name((b, c) => `og-ch-${hash([DESIGN, b.judul, b.type, b.cover, Number(c.bookId), Number(c.chapter), Number(c.volume) || "", c.nama, c.thumbnail])}`, "chapterCardId");

// ../server/card.ts
async function findCard(publicId) {
  for (const path of [publicId, `uploads/${publicId}`]) {
    const url2 = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${path}.jpg`;
    try {
      const res = await fetch(url2, {
        method: "HEAD",
        cf: { cacheTtlByStatus: { "200-299": 86400, "404": 30 } }
      });
      if (res.ok) return url2;
    } catch (err) {
      console.warn("Cek kartu gagal:", err);
    }
  }
}
__name(findCard, "findCard");

// ../server/render.ts
var esc = /* @__PURE__ */ __name((v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), "esc");
async function query(env, path) {
  const key = env.VITE_MAIN_SUPABASE_ANON_KEY;
  const res = await fetch(`${env.VITE_MAIN_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cf: { cacheTtl: 300, cacheEverything: true }
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}
__name(query, "query");
function embedImage(url2) {
  const marker = "/image/upload/";
  if (!url2.startsWith("https://res.cloudinary.com/") || !url2.includes(marker)) {
    return { url: url2, sized: false };
  }
  return { url: url2.replace(marker, `${marker}c_pad,w_1200,h_630,b_auto,f_jpg,q_auto/`), sized: true };
}
__name(embedImage, "embedImage");
function headTags(page) {
  const url2 = SITE_URL + page.path;
  const img = page.card ? { url: page.card, sized: true } : embedImage(page.image || DEFAULT_IMAGE);
  const meta = /* @__PURE__ */ __name((attr, key, value) => `<meta ${attr}="${key}" content="${esc(value)}">`, "meta");
  return [
    `<title>${esc(page.title)}</title>`,
    meta("name", "description", page.description),
    meta("name", "robots", page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"),
    `<link rel="canonical" href="${esc(url2)}">`,
    meta("property", "og:site_name", SITE_NAME),
    meta("property", "og:locale", "id_ID"),
    meta("property", "og:type", page.type ?? "website"),
    meta("property", "og:url", url2),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:image", img.url),
    meta("property", "og:image:alt", page.title),
    ...img.sized ? [meta("property", "og:image:width", "1200"), meta("property", "og:image:height", "630")] : [],
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", page.title),
    meta("name", "twitter:description", page.description),
    meta("name", "twitter:image", img.url),
    page.jsonLd ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, "\\u003c")}<\/script>` : ""
  ].join("\n");
}
__name(headTags, "headTags");
var remove = { element: /* @__PURE__ */ __name((el) => el.remove(), "element") };
async function shell({ request, env }) {
  return env.ASSETS.fetch(new URL("/", request.url));
}
__name(shell, "shell");
async function render(ctx, build) {
  const [asset, page] = await Promise.all([
    shell(ctx),
    build().catch((err) => {
      console.error("SEO gagal:", err);
      return null;
    })
  ]);
  const headers = new Headers(asset.headers);
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.delete("ETag");
  if (!page) return new Response(asset.body, { status: 200, headers });
  const rewriter = new HTMLRewriter().on("head > title", remove).on('head > meta[name="description"]', remove).on('head > meta[name="robots"]', remove).on('head > meta[property^="og:"]', remove).on('head > meta[name^="twitter:"]', remove).on('head > link[rel="canonical"]', remove).on("head", {
    element: /* @__PURE__ */ __name((el) => el.append(headTags(page), { html: true }), "element")
  });
  if (page.body) {
    rewriter.on("div#root", {
      element: /* @__PURE__ */ __name((el) => el.setInnerContent(
        `<main style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">${page.body}</main>`,
        { html: true }
      ), "element")
    });
  }
  return rewriter.transform(new Response(asset.body, { status: page.status ?? 200, headers }));
}
__name(render, "render");
var notFound = /* @__PURE__ */ __name((path) => ({
  title: `Halaman tidak ditemukan | ${SITE_NAME}`,
  description: "Halaman yang kamu cari tidak tersedia.",
  path,
  noindex: true,
  status: 404
}), "notFound");
var isId = /* @__PURE__ */ __name((v) => /^[1-9]\d{0,8}$/.test(v), "isId");

// view/[bookId]/[id].ts
var onRequestGet = /* @__PURE__ */ __name((ctx) => render(ctx, async () => {
  const { bookId, id } = ctx.params;
  const path = `/view/${bookId}/${id}`;
  if (!isId(bookId) || !isId(id)) return notFound(path);
  const [chapter] = await query(
    ctx.env,
    `Chapter?id=eq.${id}&bookId=eq.${bookId}&select=id,chapter,volume,nama,thumbnail,book:Book(id,judul,alt_judul,cover,synopsis,type,author,artist)`
  );
  if (!chapter) return notFound(path);
  const { book } = chapter;
  const seo = chapterSeo(book, chapter);
  const crumbs = [
    ["Beranda", "/"],
    [book.judul, `/detail/${book.id}`],
    [chapterLabel(chapter), path]
  ];
  return {
    ...seo,
    card: await findCard(chapterCardId(book, { ...chapter, bookId })),
    path,
    type: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, href], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: SITE_URL + href
      }))
    },
    body: `<h1>${esc(book.judul)} ${esc(chapterLabel(chapter))}</h1><p>${esc(seo.description)}</p><a href="/detail/${book.id}">Daftar chapter</a>`
  };
}), "onRequestGet");

// .well-known/ard.json.ts
var onRequest = /* @__PURE__ */ __name(() => new Response("Not found", { status: 404 }), "onRequest");

// detail/[id].ts
var onRequestGet2 = /* @__PURE__ */ __name((ctx) => render(ctx, async () => {
  const { id } = ctx.params;
  const path = `/detail/${id}`;
  if (!isId(id)) return notFound(path);
  const [book] = await query(
    ctx.env,
    `Book?id=eq.${id}&select=id,judul,alt_judul,cover,author,artist,synopsis,type,chapters:Chapter(id,chapter,volume,nama)`
  );
  if (!book) return notFound(path);
  const seo = bookSeo(book);
  const chapters = [...book.chapters].sort(
    (a, b) => (b.volume ?? 0) - (a.volume ?? 0) || b.chapter - a.chapter
  );
  return {
    ...seo,
    card: await findCard(bookCardId(book)),
    path,
    type: "book",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CreativeWorkSeries",
      name: book.judul,
      alternateName: book.alt_judul || void 0,
      description: seo.description,
      image: seo.image,
      url: SITE_URL + path,
      inLanguage: "id-ID",
      author: book.author ? { "@type": "Person", name: book.author } : void 0
    },
    body: `<h1>${esc(book.judul)}</h1>${book.alt_judul ? `<p>Judul lain: ${esc(book.alt_judul)}</p>` : ""}<img src="${esc(seo.image)}" alt="Cover ${esc(book.judul)}" style="max-width:12rem"><p>${esc(seo.description)}</p><ul>${chapters.map((c) => `<li><a href="/view/${book.id}/${c.id}">${esc(chapterLabel(c))}</a></li>`).join("")}</ul>`
  };
}), "onRequestGet");

// search.ts
var onRequestGet3 = /* @__PURE__ */ __name((ctx) => render(ctx, async () => ({
  title: `Cari Komik & Novel | ${SITE_NAME}`,
  description: `Cari manga, light novel, dan web manga terjemahan Indonesia di ${SITE_NAME}.`,
  path: "/search",
  // Hasil pencarian/filter tidak perlu diindeks (konten duplikat).
  noindex: new URL(ctx.request.url).search !== ""
})), "onRequestGet");

// sitemap.xml.ts
async function all(env, table, columns) {
  const rows = [];
  for (let offset = 0; offset < 49e3; offset += 1e3) {
    const page = await query(env, `${table}?select=${columns}&order=id.asc&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1e3) break;
  }
  return rows;
}
__name(all, "all");
var url = /* @__PURE__ */ __name((path, updated) => `<url><loc>${SITE_URL}${path}</loc>${updated ? `<lastmod>${new Date(updated).toISOString()}</lastmod>` : ""}</url>`, "url");
var onRequestGet4 = /* @__PURE__ */ __name(async ({ env }) => {
  try {
    const [books, chapters] = await Promise.all([
      all(env, "Book", "id,updated_at"),
      all(env, "Chapter", "id,bookId,updated_at")
    ]);
    const urls = [
      url("/"),
      url("/search"),
      ...books.map((b) => url(`/detail/${b.id}`, b.updated_at)),
      ...chapters.map((c) => url(`/view/${c.bookId}/${c.id}`, c.updated_at))
    ];
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`,
      { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } }
    );
  } catch (err) {
    console.error("Sitemap gagal:", err);
    return new Response("Sitemap sementara tidak tersedia", { status: 503 });
  }
}, "onRequestGet");

// index.ts
var onRequestGet5 = /* @__PURE__ */ __name((ctx) => render(ctx, async () => {
  const [books, chapters] = await Promise.all([
    query(ctx.env, "Book?select=id,judul&order=created_at.desc&limit=30"),
    query(
      ctx.env,
      "Chapter?select=id,chapter,volume,bookId,book:Book(judul)&order=created_at.desc&limit=30"
    )
  ]);
  const link = /* @__PURE__ */ __name((href, text) => `<li><a href="${href}">${esc(text)}</a></li>`, "link");
  return {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "id-ID"
    },
    body: [
      `<h1>${esc(HOME_TITLE)}</h1><p>${esc(HOME_DESCRIPTION)}</p>`,
      `<h2>Chapter terbaru</h2><ul>${chapters.map((c) => link(`/view/${c.bookId}/${c.id}`, `${c.book?.judul ?? ""} ${chapterLabel(c)}`)).join("")}</ul>`,
      `<h2>Buku terbaru</h2><ul>${books.map((b) => link(`/detail/${b.id}`, b.judul)).join("")}</ul>`
    ].join("")
  };
}), "onRequestGet");

// ../.wrangler/tmp/pages-rv4z4H/functionsRoutes-0.21493704819876036.mjs
var routes = [
  {
    routePath: "/view/:bookId/:id",
    mountPath: "/view/:bookId",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/.well-known/ard.json",
    mountPath: "/.well-known",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/detail/:id",
    mountPath: "/detail",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/search",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/sitemap.xml",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet5]
  }
];

// C:/Users/USER/AppData/Local/Temp/bunx-2925263805-wrangler@latest/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// C:/Users/USER/AppData/Local/Temp/bunx-2925263805-wrangler@latest/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url2 = input;
        if (typeof input === "string") {
          url2 = new URL(input, request.url).toString();
        }
        request = new Request(url2, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
