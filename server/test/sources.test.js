import assert from "node:assert/strict";
import { test } from "node:test";
import { citationsOf } from "../src/routes/courses.js";
import { chunkText, fetchUrl, htmlText, isPrivateAddress, kindOf, topChunks } from "../src/services/sources.js";

test("chunks overlap, end at sentences and stay on their page", () => {
  const sentence = (n) => `Sentence number ${n} is here. `;
  const pages = [
    { page: 1, text: Array.from({ length: 60 }, (_, i) => sentence(i)).join("") },
    { page: 2, text: Array.from({ length: 60 }, (_, i) => sentence(i + 60)).join("") },
  ];
  const chunks = chunkText(pages, 1000, 200);
  assert.ok(chunks.length > 3);
  for (const [i, c] of chunks.entries()) {
    assert.ok(c.text.length <= 1000, `chunk ${i} too long`);
    if (i < chunks.length - 1) assert.ok(c.text.endsWith("."), `chunk ${i} cut mid-sentence`);
    assert.match(c.text, /^\S/);
    // on the same page, the next chunk starts inside this one (overlap)
    const next = chunks[i + 1];
    if (next?.page === c.page) assert.ok(c.text.includes(next.text.slice(0, 40)), `no overlap after chunk ${i}`);
    // a chunk holds only its own page's sentences (page 1 has 0-59)
    const numbers = [...c.text.matchAll(/number (\d+)/g)].map((m) => Number(m[1]));
    assert.ok(numbers.every((n) => (c.page === 1 ? n < 60 : n >= 60)), `chunk ${i} crosses a page`);
  }
  assert.equal(chunks[0].page, 1);
  assert.equal(chunks.at(-1).page, 2);
  assert.ok(chunks.at(0).text.startsWith("Sentence number 0"));
  assert.ok(chunks.find((c) => c.page === 2).text.startsWith("Sentence number 60"));
  assert.ok(chunks.at(-1).text.endsWith("Sentence number 119 is here."));
  // nothing lost: every sentence is in some chunk
  for (let n = 0; n < 120; n++) assert.ok(chunks.some((c) => c.text.includes(`number ${n} is`)), `sentence ${n} missing`);
  assert.deepEqual(chunkText([{ page: 1, text: "  \n " }]), []);
  // one long word with no breaks is still split
  assert.equal(chunkText([{ page: null, text: "x".repeat(2500) }], 1000, 200).length, 3);
});

test("retrieval ranks by cosine similarity", () => {
  const chunks = [{ text: "a", embedding: [1, 0] }, { text: "b", embedding: [0.6, 0.8] }, { text: "c", embedding: [0, 1] }];
  assert.deepEqual(topChunks(chunks, [0, 1], 2).map((c) => c.text), ["c", "b"]);
});

test("citations keep only numbers that point at an excerpt", () => {
  const excerpts = [{ source: "a.pdf", page: 3, text: "A" }, { source: "b.txt", page: null, text: "B" }];
  const result = citationsOf([{ title: "T", description: "One [2]. Two [1][2]. Three [3]. Link [x](y)." }], excerpts);
  assert.equal(result.content[0].description, "One [2]. Two [1][2]. Three . Link [x](y).");
  assert.deepEqual(result.citations, [{ n: 1, source: "a.pdf", page: 3, text: "A" }, { n: 2, source: "b.txt", page: null, text: "B" }]);
});

test("file types and web pages", () => {
  assert.deepEqual(["a.PDF", "b.docx", "c.txt", "d.markdown"].map(kindOf), ["pdf", "docx", "txt", "md"]);
  assert.throws(() => kindOf("e.exe"), /Upload a PDF/);
  assert.throws(() => kindOf("pdf"), /Upload a PDF/);
  const page = htmlText("<html><head><title>Tom &amp; Jerry</title><style>p{}</style></head><body><nav>Menu</nav><p>Hi&nbsp;there &#169;</p><script>x()</script></body></html>");
  assert.equal(page.title, "Tom & Jerry");
  assert.equal(page.text.replace(/\s+/g, " ").trim(), "Hi there ©");
});

test("links can't reach this machine or the private network", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "::ffff:127.0.0.1"])
    assert.equal(isPrivateAddress(ip), true, ip);
  for (const ip of ["8.8.8.8", "142.250.1.1", "2606:4700::1111"]) assert.equal(isPrivateAddress(ip), false, ip);
  for (const url of ["http://127.0.0.1/", "http://[::1]/", "http://169.254.169.254/latest/meta-data", "http://localhost/", "http://example.com:8080/", "file:///etc/passwd", "ftp://example.com", "nope"])
    await assert.rejects(fetchUrl(url), { status: 400 }, url);
});
