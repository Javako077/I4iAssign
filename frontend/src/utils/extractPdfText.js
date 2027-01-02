import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Extracts selectable text from a PDF file entirely in the browser.
 * Does not upload raw binaries to the server or store files on disk.
 */
export async function extractTextFromPdf(file) {
  if (!file) {
    throw new Error('Please choose a PDF file to import.');
  }

  const isPdfType = file.type === 'application/pdf';
  const isPdfExt = file.name?.toLowerCase().endsWith('.pdf');
  if (!isPdfType && !isPdfExt) {
    throw new Error('Only PDF (.pdf) files are supported.');
  }

  if (file.size === 0) {
    throw new Error('The selected PDF file is empty.');
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new Error('PDF file must be smaller than 10 MB.');
  }

  const arrayBuffer = await file.arrayBuffer();

  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new Error(
        'This PDF is password-protected. Please unlock it or paste the text manually.',
        { cause: err }
      );
    }
    throw new Error(
      'Could not read this PDF file. Please verify it is a valid PDF or paste the text manually.',
      { cause: err }
    );
  }

  const pageTexts = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const lines = [];
    let currentLine = '';
    let lastY = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const text = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = text;
      } else {
        if (currentLine && text && !currentLine.endsWith(' ') && !text.startsWith(' ')) {
          currentLine += ' ';
        }
        currentLine += text;
      }

      if (item.hasEOL) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = '';
        lastY = null;
      } else {
        lastY = y;
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    // Also capture embedded hyperlinks (e.g. LinkedIn, GitHub, Portfolio URLs)
    // that may only be stored as PDF link annotations rather than visible URL text.
    let linkUrls;
    try {
      const annotations = await page.getAnnotations();
      linkUrls = annotations
        .filter((ann) => ann.subtype === 'Link' && typeof ann.url === 'string')
        .map((ann) => ann.url.trim())
        .filter((url) => /^https?:\/\//i.test(url));
    } catch {
      linkUrls = [];
    }

    const pageBody = lines.join('\n').trim();
    const missingLinks = [...new Set(linkUrls)].filter((url) => !pageBody.includes(url));

    if (pageBody || missingLinks.length > 0) {
      let combined = pageBody;
      if (missingLinks.length > 0) {
        combined += `${combined ? '\n\n' : ''}Links:\n${missingLinks.join('\n')}`;
      }
      pageTexts.push(combined);
    }
  }

  const fullText = pageTexts.join('\n\n').trim();

  if (!fullText) {
    throw new Error(
      'No selectable text was found in this PDF (it may be a scanned image). Please copy and paste the text manually.'
    );
  }

  return {
    text: fullText.slice(0, 50000),
    pageCount: pdf.numPages,
    wasTruncated: fullText.length > 50000,
    fileName: file.name,
  };
}
