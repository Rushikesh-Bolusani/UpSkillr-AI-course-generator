import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { HttpError } from "../errors.js";

// ~800 tokens at ~4 characters per token, with ~100 tokens shared between neighbours
// so a fact split across a boundary is still whole in one chunk.
export const CHUNK_SIZE = 3200;
export const CHUNK_OVERLAP = 400;

// File types by extension. Anything else is refused before it is read.
const KINDS = { pdf: "pdf", docx: "docx", txt: "txt", md: "md", markdown: "md" };
export const kindOf = (fileName) => {
  const kind = KINDS[/\.([a-z]+)$/i.exec(fileName)?.[1]?.toLowerCase()];
  if (!kind) throw new HttpError(400, "Upload a PDF, DOCX, TXT or Markdown file");
  return kind;
};

const decode = (entity) => {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[entity.toLowerCase()];
  if (named) return named;
  const code = entity[1]?.toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
  return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : " ";
};

// Readable text of a web page: drops scripts, styles and page chrome, keeps paragraph breaks.
export const htmlText = (html) => ({
  title: /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.replace(/&(#?\w+);/g, (_, e) => decode(e)).trim(),
  text: html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(head|title|script|style|noscript|svg|nav|footer|header|aside|form)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|h[1-6]|li|tr|section|article|blockquote|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#?\w+);/g, (_, e) => decode(e)),
});

// The text of a file, one entry per page. Only PDFs have pages; other kinds are one entry with page null.
export const extractPages = async (buffer, kind) => {
  try {
    if (kind === "pdf") {
      if (buffer.subarray(0, 5).toString() !== "%PDF-") throw new Error("not a PDF");
      const { text } = await extractText(await getDocumentProxy(new Uint8Array(buffer)), { mergePages: false });
      return text.map((t, i) => ({ page: i + 1, text: t }));
    }
    if (kind === "docx") {
      if (buffer.subarray(0, 2).toString() !== "PK") throw new Error("not a DOCX");
      return [{ page: null, text: (await mammoth.extractRawText({ buffer })).value }];
    }
    if (kind === "html") return [{ page: null, text: htmlText(buffer.toString("utf8")).text }];
    return [{ page: null, text: buffer.toString("utf8") }];
  } catch {
    throw new HttpError(400, `Couldn't read that ${kind.toUpperCase()} file`);
  }
};

// Splits each page into overlapping chunks, cut at a sentence (or word) end where one is near.
// Chunks never cross a page, so a citation's page number is always right.
export const chunkText = (pages, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP) =>
  pages.flatMap(({ page, text }) => splitText(text.replace(/\s+/g, " ").trim(), size, overlap).map((t) => ({ page, text: t })));

const splitText = (text, size, overlap) => {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const floor = start + size / 2;
      const sentence = Math.max(text.lastIndexOf(". ", end), text.lastIndexOf("? ", end), text.lastIndexOf("! ", end));
      const word = text.lastIndexOf(" ", end);
      end = sentence > floor ? sentence + 1 : word > floor ? word : end;
    }
    chunks.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    // Step back by the overlap, then forward to the next word so no chunk starts mid-word.
    const back = end - overlap;
    const space = text.indexOf(" ", back);
    start = space !== -1 && space < end ? space + 1 : back;
  }
  return chunks;
};

// Embeddings are stored unit-length, so the dot product is the cosine similarity.
export const normalize = (vector) => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((x) => x / length);
};
export const topChunks = (chunks, query, k) =>
  chunks
    .map((c) => ({ ...c, score: c.embedding.reduce((sum, x, i) => sum + x * query[i], 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);

// Addresses a pasted URL must never reach: this machine, the private network, cloud metadata (169.254.169.254).
const blocked = new net.BlockList();
for (const [address, prefix] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]])
  blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96], ["2002::", 16]])
  blocked.addSubnet(address, prefix, "ipv6");
export const isPrivateAddress = (ip) => blocked.check(ip, net.isIPv6(ip) ? "ipv6" : "ipv4");

// Checked at connect time, on the address actually dialled, so a DNS answer that changes between check and use can't slip through.
const safeLookup = (hostname, options, callback) =>
  dns.lookup(hostname, options, (error, address, family) => {
    if (error) return callback(error);
    const list = Array.isArray(address) ? address : [{ address, family }];
    if (list.some((a) => isPrivateAddress(a.address))) return callback(new HttpError(400, "That address isn't allowed"));
    callback(null, address, family);
  });

// Downloads a public web page or PDF: http(s) on the default ports only, 10 s, 5 MB, at most 3 redirects.
export const fetchUrl = (value, redirects = 3) =>
  new Promise((resolve, reject) => {
    let url;
    try {
      url = new URL(value);
    } catch {
      return reject(new HttpError(400, "Enter a full link, starting with https://"));
    }
    if (!["http:", "https:"].includes(url.protocol) || url.port || url.username)
      return reject(new HttpError(400, "Only http and https links on the standard ports are supported"));
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (net.isIP(host) && isPrivateAddress(host)) return reject(new HttpError(400, "That address isn't allowed"));

    const request = (url.protocol === "https:" ? https : http).get(
      url,
      { lookup: safeLookup, timeout: 10_000, headers: { "user-agent": "UpSkillr/1.0 (+course sources)", accept: "text/html,text/plain,application/pdf" } },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          if (!redirects) return reject(new HttpError(400, "That link redirects too many times"));
          return resolve(fetchUrl(new URL(res.headers.location, url).href, redirects - 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new HttpError(400, `Couldn't download that page (status ${res.statusCode})`));
        }
        const parts = [];
        let size = 0;
        res.on("data", (part) => {
          size += part.length;
          if (size > 5 * 1024 * 1024) request.destroy(new HttpError(400, "That page is larger than 5 MB"));
          else parts.push(part);
        });
        res.on("end", () => resolve({ url: url.href, type: String(res.headers["content-type"] ?? ""), buffer: Buffer.concat(parts) }));
      }
    );
    request.on("timeout", () => request.destroy(new HttpError(400, "That page took too long to load")));
    request.on("error", (error) => reject(error instanceof HttpError ? error : new HttpError(400, "Couldn't download that page")));
  });
