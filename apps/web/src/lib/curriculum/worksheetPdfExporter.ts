'use client';

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { GeneratedWorksheet } from './worksheetGenerator';

/**
 * Sanitizes Unicode characters / emojis into WinAnsi-safe ASCII strings so pdf-lib's
 * standard embedded fonts (Helvetica / Courier) never throw encoding errors.
 */
function toWinAnsiSafe(input: string): string {
  return (input || '')
    .replace(/₦/g, 'NGN ')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/−|–|—/g, '-')
    .replace(/→/g, '->')
    .replace(/✓/g, '[v]')
    .replace(/★/g, '*')
    .replace(/•/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\xA3\n]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const paragraphs = safe.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function exportWorksheetToBrandedPdf(
  worksheet: GeneratedWorksheet,
  options?: { includeAnswerKey?: boolean; studentName?: string }
): Promise<Uint8Array> {
  const includeKey = options?.includeAnswerKey !== false;
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await doc.embedFont(StandardFonts.CourierBold);

  const pageWidth = 595.28; // A4 width pt
  const pageHeight = 841.89; // A4 height pt
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;

  const NAVY = rgb(0.04, 0.09, 0.16);
  const GOLD = rgb(0.96, 0.77, 0.09);
  const BLUE = rgb(0.11, 0.31, 0.85);
  const CREAM = rgb(1.0, 0.98, 0.92);
  const SKY = rgb(0.94, 0.97, 1.0);
  const SLATE = rgb(0.28, 0.34, 0.42);
  const BORDER = rgb(0.78, 0.82, 0.88);
  const WHITE = rgb(1, 1, 1);

  let page: PDFPage = doc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - 36;

  const drawFooter = (targetPage: PDFPage, pageIdx: number, totalPages: number) => {
    targetPage.drawLine({
      start: { x: marginX, y: 34 },
      end: { x: pageWidth - marginX, y: 34 },
      thickness: 0.8,
      color: BORDER,
    });
    targetPage.drawText('EDVOURA LEARNING HUB  |  www.edvouralearninghub.com  |  Branded Curriculum Studio', {
      x: marginX,
      y: 20,
      size: 8,
      font: fontBold,
      color: SLATE,
    });
    const pgLabel = `Page ${pageIdx} of ${totalPages}`;
    targetPage.drawText(pgLabel, {
      x: pageWidth - marginX - fontBold.widthOfTextAtSize(pgLabel, 8),
      y: 20,
      size: 8,
      font: fontBold,
      color: NAVY,
    });
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < 52) {
      page = doc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - 40;
      // Subtle top continuation header
      page.drawRectangle({
        x: marginX,
        y: cursorY - 22,
        width: contentWidth,
        height: 22,
        color: NAVY,
      });
      page.drawText(toWinAnsiSafe(`EDVOURA LEARNING HUB  -  ${worksheet.title}`), {
        x: marginX + 10,
        y: cursorY - 15,
        size: 9,
        font: fontBold,
        color: GOLD,
      });
      cursorY -= 36;
    }
  };

  // 1. TWINKL-STYLE BRANDED HEADER BANNER
  const bannerHeight = 82;
  page.drawRectangle({
    x: marginX,
    y: cursorY - bannerHeight,
    width: contentWidth,
    height: bannerHeight,
    color: CREAM,
    borderColor: NAVY,
    borderWidth: 2,
  });
  // Navy top bar inside banner
  page.drawRectangle({
    x: marginX,
    y: cursorY - 24,
    width: contentWidth,
    height: 24,
    color: NAVY,
  });
  page.drawText('EDVOURA LEARNING HUB', {
    x: marginX + 12,
    y: cursorY - 16,
    size: 10,
    font: fontBold,
    color: GOLD,
  });
  const starText = toWinAnsiSafe(worksheet.starLabel || `${worksheet.subject} · ${worksheet.grade}`);
  page.drawText(starText, {
    x: pageWidth - marginX - 12 - fontBold.widthOfTextAtSize(starText, 9),
    y: cursorY - 16,
    size: 9,
    font: fontBold,
    color: WHITE,
  });

  // Title + Subject/Grade subtitle
  const titleLines = wrapTextLines(worksheet.title, fontBold, 14, contentWidth - 190);
  page.drawText(titleLines[0] || 'Practice Worksheet', {
    x: marginX + 12,
    y: cursorY - 46,
    size: 14,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(toWinAnsiSafe(`${worksheet.subject.toUpperCase()}  |  ${worksheet.grade}`), {
    x: marginX + 12,
    y: cursorY - 66,
    size: 9,
    font: fontBold,
    color: BLUE,
  });

  // Right-hand Name / Date / Score meta box
  const metaX = pageWidth - marginX - 174;
  page.drawRectangle({
    x: metaX,
    y: cursorY - 76,
    width: 164,
    height: 46,
    color: WHITE,
    borderColor: NAVY,
    borderWidth: 1.2,
  });
  const sName = toWinAnsiSafe(options?.studentName || '____________________');
  page.drawText(`Name: ${sName.slice(0, 18)}`, {
    x: metaX + 8,
    y: cursorY - 43,
    size: 8.5,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(`Date: ____________   Score: ___ / ${worksheet.questions.length}`, {
    x: metaX + 8,
    y: cursorY - 62,
    size: 8,
    font: fontRegular,
    color: SLATE,
  });

  cursorY -= bannerHeight + 12;

  // 2. LEARNING OBJECTIVE ("TODAY I WILL LEARN") + INSTRUCTIONS
  const objText = worksheet.learningObjective
    ? `I Can Statement: ${worksheet.learningObjective}   ${worksheet.instructions}`
    : worksheet.instructions;
  const objLines = wrapTextLines(objText, fontRegular, 9.5, contentWidth - 20);
  const objBoxH = Math.max(34, objLines.length * 13 + 14);
  page.drawRectangle({
    x: marginX,
    y: cursorY - objBoxH,
    width: contentWidth,
    height: objBoxH,
    color: SKY,
    borderColor: BLUE,
    borderWidth: 1,
  });
  objLines.forEach((line, i) => {
    page.drawText(line, {
      x: marginX + 10,
      y: cursorY - 15 - i * 13,
      size: 9.5,
      font: i === 0 ? fontBold : fontRegular,
      color: NAVY,
    });
  });
  cursorY -= objBoxH + 10;

  // 3. OPTIONAL WORKED EXAMPLE ("HOW TO DO IT") BOX
  if (worksheet.workedExample) {
    const exLines = worksheet.workedExample.steps.flatMap((st, idx) =>
      wrapTextLines(`${idx + 1}. ${st}`, fontRegular, 9, contentWidth - 24)
    );
    const exH = 38 + exLines.length * 12;
    ensureSpace(exH + 10);
    page.drawRectangle({
      x: marginX,
      y: cursorY - exH,
      width: contentWidth,
      height: exH,
      color: CREAM,
      borderColor: GOLD,
      borderWidth: 1.4,
    });
    page.drawText(toWinAnsiSafe(`WORKED GUIDE: ${worksheet.workedExample.title}`), {
      x: marginX + 10,
      y: cursorY - 15,
      size: 9.5,
      font: fontBold,
      color: NAVY,
    });
    exLines.forEach((l, i) => {
      page.drawText(l, {
        x: marginX + 12,
        y: cursorY - 30 - i * 12,
        size: 9,
        font: fontRegular,
        color: SLATE,
      });
    });
    cursorY -= exH + 10;
  }

  // 4. OPTIONAL WORD BANK & MATCHING PAIRS BOX
  if (worksheet.wordBank && worksheet.wordBank.length > 0) {
    const wbText = `WORD BANK:  ${worksheet.wordBank.join('   |   ')}`;
    const wbLines = wrapTextLines(wbText, fontBold, 9.5, contentWidth - 20);
    const wbH = wbLines.length * 13 + 14;
    ensureSpace(wbH + 8);
    page.drawRectangle({
      x: marginX,
      y: cursorY - wbH,
      width: contentWidth,
      height: wbH,
      color: WHITE,
      borderColor: NAVY,
      borderWidth: 1.2,
    });
    wbLines.forEach((l, i) => {
      page.drawText(l, {
        x: marginX + 10,
        y: cursorY - 15 - i * 13,
        size: 9.5,
        font: fontBold,
        color: BLUE,
      });
    });
    cursorY -= wbH + 10;
  }

  if (worksheet.matchingPairs && worksheet.matchingPairs.length > 0) {
    const matchH = 26 + worksheet.matchingPairs.length * 16;
    ensureSpace(matchH + 10);
    page.drawRectangle({
      x: marginX,
      y: cursorY - matchH,
      width: contentWidth,
      height: matchH,
      color: WHITE,
      borderColor: BORDER,
      borderWidth: 1,
    });
    page.drawText('WARM-UP MATCH: Draw a neat line connecting each pair on the left to its match on the right.', {
      x: marginX + 10,
      y: cursorY - 15,
      size: 8.5,
      font: fontBold,
      color: NAVY,
    });
    const shuffledRight = [...worksheet.matchingPairs.map((p) => p.right)].reverse();
    worksheet.matchingPairs.forEach((pair, idx) => {
      const ry = cursorY - 32 - idx * 16;
      page.drawText(toWinAnsiSafe(`* ${pair.left}`), {
        x: marginX + 16,
        y: ry,
        size: 9,
        font: fontBold,
        color: NAVY,
      });
      page.drawText(toWinAnsiSafe(`[ ]  ${shuffledRight[idx]}`), {
        x: marginX + contentWidth * 0.56,
        y: ry,
        size: 9,
        font: fontRegular,
        color: SLATE,
      });
    });
    cursorY -= matchH + 12;
  }

  // 5. QUESTIONS WITH WORKING GRIDS / MCQS / DASHED HANDWRITING LINES
  for (const q of worksheet.questions) {
    const maxQWidth = q.columnFormat ? contentWidth - 138 : contentWidth - 34;
    const qLines = wrapTextLines(q.question, fontBold, 10, maxQWidth);
    const hintLines = q.hint ? wrapTextLines(`Hint: ${q.hint}`, fontRegular, 8.5, maxQWidth) : [];
    const optLinesCount = q.options ? q.options.length : 0;
    const writingLinesCount = q.options ? 0 : Math.min(4, Math.max(1, q.answerSpaceLines || 3));

    const bodyH =
      qLines.length * 13 +
      hintLines.length * 11 +
      optLinesCount * 14 +
      writingLinesCount * 17 +
      26;
    const cardH = Math.max(q.columnFormat ? 94 : 60, bodyH);

    ensureSpace(cardH + 8);

    page.drawRectangle({
      x: marginX,
      y: cursorY - cardH,
      width: contentWidth,
      height: cardH,
      color: WHITE,
      borderColor: NAVY,
      borderWidth: 1.1,
    });

    // Number circle badge
    page.drawRectangle({
      x: marginX + 8,
      y: cursorY - 22,
      width: 18,
      height: 16,
      color: NAVY,
    });
    page.drawText(String(q.number), {
      x: marginX + (q.number >= 10 ? 11 : 14),
      y: cursorY - 17,
      size: 9.5,
      font: fontBold,
      color: GOLD,
    });

    let lineY = cursorY - 18;
    qLines.forEach((l) => {
      page.drawText(l, {
        x: marginX + 32,
        y: lineY,
        size: 10,
        font: fontBold,
        color: NAVY,
      });
      lineY -= 13;
    });

    if (hintLines.length > 0) {
      hintLines.forEach((hl) => {
        page.drawText(hl, {
          x: marginX + 32,
          y: lineY,
          size: 8.5,
          font: fontRegular,
          color: BLUE,
        });
        lineY -= 11;
      });
    }

    if (q.options && q.options.length > 0) {
      lineY -= 3;
      q.options.forEach((opt, oIdx) => {
        const letter = String.fromCharCode(65 + oIdx);
        page.drawText(toWinAnsiSafe(`( ${letter} )  ${opt}`), {
          x: marginX + 36,
          y: lineY,
          size: 9,
          font: fontRegular,
          color: NAVY,
        });
        lineY -= 14;
      });
    } else {
      for (let lIdx = 0; lIdx < writingLinesCount; lIdx++) {
        lineY -= 15;
        page.drawLine({
          start: { x: marginX + 32, y: lineY },
          end: { x: pageWidth - marginX - (q.columnFormat ? 128 : 14), y: lineY },
          thickness: 0.7,
          dashArray: worksheet.handwritingLines || q.questionType === 'trace' ? [3, 3] : undefined,
          color: BORDER,
        });
      }
    }

    // Optional Vertical Column Math Box on right of question card
    if (q.columnFormat) {
      const colX = pageWidth - marginX - 112;
      page.drawRectangle({
        x: colX,
        y: cursorY - 78,
        width: 98,
        height: 68,
        color: SKY,
        borderColor: NAVY,
        borderWidth: 1,
      });
      const topTxt = toWinAnsiSafe(q.columnFormat.topNumber);
      const botTxt = toWinAnsiSafe(`${q.columnFormat.operator}  ${q.columnFormat.bottomNumber}`);
      page.drawText(topTxt, {
        x: colX + 86 - fontMono.widthOfTextAtSize(topTxt, 12),
        y: cursorY - 26,
        size: 12,
        font: fontMono,
        color: NAVY,
      });
      page.drawText(botTxt, {
        x: colX + 86 - fontMono.widthOfTextAtSize(botTxt, 12),
        y: cursorY - 43,
        size: 12,
        font: fontMono,
        color: NAVY,
      });
      page.drawLine({
        start: { x: colX + 12, y: cursorY - 48 },
        end: { x: colX + 90, y: cursorY - 48 },
        thickness: 1.4,
        color: NAVY,
      });
      page.drawLine({
        start: { x: colX + 12, y: cursorY - 68 },
        end: { x: colX + 90, y: cursorY - 68 },
        thickness: 1.0,
        color: NAVY,
      });
    }

    cursorY -= cardH + 10;
  }

  // 6. BONUS CHALLENGE CALLOUT
  if (worksheet.bonusChallenge) {
    const bLines = wrapTextLines(worksheet.bonusChallenge, fontBold, 9.5, contentWidth - 20);
    const bH = bLines.length * 13 + 16;
    ensureSpace(bH + 8);
    page.drawRectangle({
      x: marginX,
      y: cursorY - bH,
      width: contentWidth,
      height: bH,
      color: CREAM,
      borderColor: GOLD,
      borderWidth: 1.6,
    });
    bLines.forEach((bl, idx) => {
      page.drawText(bl, {
        x: marginX + 10,
        y: cursorY - 16 - idx * 13,
        size: 9.5,
        font: fontBold,
        color: NAVY,
      });
    });
    cursorY -= bH + 10;
  }

  // 7. SEPARATE OFFICIAL TEACHER ANSWER KEY PAGE
  if (includeKey && worksheet.answerKey && worksheet.answerKey.length > 0) {
    page = doc.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - 40;

    page.drawRectangle({
      x: marginX,
      y: cursorY - 44,
      width: contentWidth,
      height: 44,
      color: NAVY,
    });
    page.drawText('EDVOURA OFFICIAL TEACHER MARKING & STEP-BY-STEP ANSWER KEY', {
      x: marginX + 12,
      y: cursorY - 18,
      size: 10,
      font: fontBold,
      color: GOLD,
    });
    page.drawText(toWinAnsiSafe(`${worksheet.title}  |  ${worksheet.grade}`), {
      x: marginX + 12,
      y: cursorY - 34,
      size: 8.5,
      font: fontRegular,
      color: WHITE,
    });
    cursorY -= 58;

    worksheet.answerKey.forEach((ans) => {
      const aLines = wrapTextLines(`[v]  ${ans}`, fontRegular, 9.5, contentWidth - 20);
      const aH = aLines.length * 13 + 10;
      ensureSpace(aH + 4);
      page.drawRectangle({
        x: marginX,
        y: cursorY - aH,
        width: contentWidth,
        height: aH,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.8,
      });
      aLines.forEach((al, idx) => {
        page.drawText(al, {
          x: marginX + 10,
          y: cursorY - 14 - idx * 13,
          size: 9.5,
          font: idx === 0 ? fontBold : fontRegular,
          color: NAVY,
        });
      });
      cursorY -= aH + 6;
    });
  }

  const allPages = doc.getPages();
  allPages.forEach((p, idx) => drawFooter(p, idx + 1, allPages.length));

  return doc.save();
}

export function triggerPdfDownload(bytes: Uint8Array, fileNameSlug: string): void {
  const safeBytes = new Uint8Array(bytes);
  const blob = new Blob([safeBytes.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileNameSlug.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase()}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
