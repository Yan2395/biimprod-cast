import { MAX_SCRIPT_BYTES, MAX_SCRIPT_CHARS, MAX_SCRIPT_PAGES } from './schema';
export type ScriptFileError = 'type' | 'size' | 'pages' | 'text' | 'unreadable';
export class ScriptReadError extends Error { constructor(public code: ScriptFileError) { super(code); } }
export function checkScriptText(text: string): string {
  const cleaned = text.replace(/\u0000/g, '').trim();
  if (!cleaned) throw new ScriptReadError('unreadable');
  if (cleaned.length > MAX_SCRIPT_CHARS) throw new ScriptReadError('text');
  return cleaned;
}
export async function readScriptFile(file: File): Promise<string> {
  if (file.size > MAX_SCRIPT_BYTES) throw new ScriptReadError('size');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'txt') return checkScriptText(await file.text());
  if (extension !== 'pdf') throw new ScriptReadError('type');
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MAX_SCRIPT_PAGES) throw new ScriptReadError('pages');
    const pages: string[] = [];
    let length = 0;
    for (let index=1; index<=pdf.numPages; index++) {
      const page = await pdf.getPage(index); const content = await page.getTextContent();
      const text = content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('');
      length += text.length;
      if (length > MAX_SCRIPT_CHARS) throw new ScriptReadError('text');
      pages.push(text); page.cleanup();
    }
    return checkScriptText(pages.join('\n\n'));
  } catch (error) { if (error instanceof ScriptReadError) throw error; throw new ScriptReadError('unreadable'); }
  finally { await task.destroy(); }
}
