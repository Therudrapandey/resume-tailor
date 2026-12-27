import PDFDocument from "pdfkit";
import type { Resume } from "./resume-schema";

const MARGIN = 40;

/** The built-in PDF fonts only cover Western characters, so swap the common ones they lack. */
const plain = (text: string) =>
  text
    .replace(/[\u2010\u2011\u2212]/g, "-")
    .replace(/\u2192/g, "to")
    .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ")
    .replace(/[^\n\x20-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]/g, "");

function render(resume: Resume, size: number): Promise<{ pdf: Buffer; pages: number }> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      bufferPages: true,
      info: { Title: `${resume.name} - Resume`, Author: resume.name },
    });
    const chunks: Buffer[] = [];
    let pages = 1;
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve({ pdf: Buffer.concat(chunks), pages }));

    const width = doc.page.width - 2 * MARGIN;
    const bottom = doc.page.height - MARGIN;
    const gap = size * 0.25;
    const regular = () => doc.font("Helvetica").fontSize(size);
    const bold = () => doc.font("Helvetica-Bold").fontSize(size);

    const section = (title: string) => {
      if (doc.y + size * 5 > bottom) doc.addPage();
      doc.moveDown(0.6);
      doc.font("Helvetica-Bold").fontSize(size + 1.5).text(title.toUpperCase(), MARGIN, doc.y);
      doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + width, doc.y).lineWidth(0.6).stroke();
      doc.y += size * 0.4;
    };
    const bullet = (text: string) => {
      const line = plain(text);
      regular();
      if (doc.y + doc.heightOfString(line, { width: width - 11 }) > bottom) doc.addPage();
      const y = doc.y;
      doc.text("\u2022", MARGIN + 2, y, { lineBreak: false });
      doc.text(line, MARGIN + 11, y, { width: width - 11 });
      doc.y += gap;
    };

    doc.font("Helvetica-Bold").fontSize(size + 8).text(plain(resume.name).toUpperCase(), MARGIN, MARGIN);
    regular().text(plain(resume.contact.join("  |  ")), { width });

    section("Professional Summary");
    regular().text(plain(resume.summary), MARGIN, doc.y, { width });

    section("Technical Skills");
    for (const { group, items } of resume.skills) {
      bold().text(`${plain(group)}: `, MARGIN, doc.y, { width, continued: true });
      regular().text(plain(items.join(", ")));
      doc.y += gap * 0.6;
    }

    section("Work Experience");
    resume.experience.forEach((role, i) => {
      if (i) doc.y += size * 0.5;
      if (doc.y + size * 5 > bottom) doc.addPage();
      const y = doc.y;
      const dates = plain(role.dates);
      regular();
      const datesWidth = doc.widthOfString(dates) + 2;
      doc.text(dates, MARGIN + width - datesWidth, y, { width: datesWidth, align: "right" });
      bold().text(plain(`${role.title}, ${role.company}`), MARGIN, y, { width: width - datesWidth - 10 });
      doc.y += gap;
      role.bullets.forEach(bullet);
    });

    if (resume.education.length) {
      section("Education");
      for (const line of resume.education) regular().text(plain(line), MARGIN, doc.y, { width });
    }
    if (resume.achievements.length) {
      section("Achievements");
      resume.achievements.forEach(bullet);
    }

    pages = doc.bufferedPageRange().count;
    doc.end();
  });
}

/** Single-column PDF with real text, so applicant tracking systems can read it. Fits one page when it reasonably can. */
export async function renderResumePdf(resume: Resume): Promise<Buffer> {
  for (const size of [10, 9.5, 9]) {
    const { pdf, pages } = await render(resume, size);
    if (pages === 1) return pdf;
  }
  return (await render(resume, 10)).pdf;
}
