// Usage: node tools/pdfinfo.mjs file.pdf [...] — page count, page sizes (pt) and text of the first pages
import { getDocument } from '../node_modules/pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const pdf = await getDocument({ data: new Uint8Array(readFileSync(f)), isEvalSupported: false, verbosity: 0 }).promise;
  const sizes = {}; let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const p = await pdf.getPage(i); const v = p.getViewport({ scale: 1 });
    const k = `${Math.round(v.width)}x${Math.round(v.height)}`; sizes[k] = (sizes[k] || 0) + 1;
    if (i <= 3 || i === pdf.numPages) {
      const t = (await p.getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ').trim();
      if (t) text += `  p${i}: ${t.slice(0, 240)}\n`;
    }
  }
  console.log(`== ${f}\n  pages: ${pdf.numPages}  sizes: ${JSON.stringify(sizes)}`);
  console.log(text || '  (no text layer)');
}
