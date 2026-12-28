import { MAX_CHARS } from './review.js';

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PAGES = 100;

async function readPdf(data) {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const loading = pdfjs.getDocument({
    data,
    cMapUrl: new URL(import.meta.env.BASE_URL + 'pdf/cmaps/', location.href).href,
    cMapPacked: true,
    standardFontDataUrl: new URL(import.meta.env.BASE_URL + 'pdf/standard_fonts/', location.href).href,
    useWasm: false,
    isEvalSupported: false,
    stopAtErrors: true,
  });

  try {
    const document = await loading.promise;
    if (document.numPages > MAX_PAGES) throw new Error('PDF 超过 100 页，请拆分后导入。');
    const pages = [];
    const emptyPages = [];
    let length = 0;

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const { items } = await page.getTextContent();
      let previousY;
      let pageText = '';
      for (const item of items) {
        if (!('str' in item)) continue;
        const y = item.transform[5];
        if (previousY !== undefined && Math.abs(y - previousY) > 2 && !pageText.endsWith('\n')) {
          pageText += '\n';
        }
        pageText += item.str + (item.hasEOL ? '\n' : '');
        previousY = y;
      }
      page.cleanup();
      const text = pageText.trim().replace(/(?<=\p{Script=Han})[ \t]+(?=\p{Script=Han})/gu, '');
      if (text) {
        pages.push(text);
        length += text.length + 2;
      } else {
        emptyPages.push(pageNumber);
      }
      if (length > MAX_CHARS) throw new Error('合同提取后超过 10 万字，请拆分后导入。');
    }

    if (!pages.length) throw new Error('未能读取 PDF 文字。扫描件请先用 OCR 转成可复制文字，再粘贴或导入。');
    const warning = emptyPages.length
      ? `PDF 第 ${emptyPages.join('、')} 页未提取到文字。请核对这些页面，必要时先做 OCR。`
      : '请检查提取的文本是否完整，尤其是表格、换页处和附件。';
    return { text: pages.join('\n\n'), warning };
  } catch (error) {
    if (error.name === 'PasswordException') throw new Error('这份 PDF 有密码保护。请解锁后重新导入。');
    throw error;
  } finally {
    await loading.destroy();
  }
}

function decodeText(data) {
  if (data[0] === 0xff && data[1] === 0xfe) return new TextDecoder('utf-16le').decode(data);
  if (data[0] === 0xfe && data[1] === 0xff) return new TextDecoder('utf-16be').decode(data);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch {
    return new TextDecoder('gb18030', { fatal: true }).decode(data);
  }
}

export async function extractContract(file) {
  const extension = file.name.split('.').at(-1).toLowerCase();
  if (!['txt', 'pdf', 'docx'].includes(extension)) throw new Error('请选择 PDF、DOCX 或 TXT 文件。旧版 Word 文件可先另存为 DOCX。');
  if (file.size > MAX_BYTES) throw new Error('文件超过 15 MB，请拆分后重新导入。');
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    let result;
    if (extension === 'pdf') {
      result = await readPdf(data);
    } else if (extension === 'docx') {
      const { default: mammoth } = await import('mammoth/mammoth.browser.js');
      const document = await mammoth.extractRawText({ arrayBuffer: data.buffer });
      result = { text: document.value, warning: '请核对提取的正文，尤其是表格、图片、批注和附件。' };
    } else {
      result = { text: decodeText(data), warning: '' };
    }
    const text = result.text.replace(/\r\n?/g, '\n').trim();
    if (!/[\p{L}\p{N}]/u.test(text) || text.includes('\0')) throw new Error('没有读到可审查的文字。请核对文件内容，或直接粘贴合同正文。');
    if (text.length > MAX_CHARS) throw new Error('合同提取后超过 10 万字，请拆分后导入。');
    if (text.includes('\ufffd')) throw new Error('提取的文字包含乱码。请另存为 UTF-8 文本，或粘贴可读的合同正文。');
    return { ...result, text };
  } catch (error) {
    if (/^[\u4e00-\u9fff]/.test(error.message ?? '')) throw error;
    throw new Error('读取文件失败。请检查文件是否损坏，或将合同正文粘贴到文本框。', { cause: error });
  }
}
