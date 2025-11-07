import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Invoice } from "@shared/schema";

export async function generateInvoicePdf(invoice: Invoice): Promise<Uint8Array> {
  // Create a new PDF document
  const pdfDoc = await PDFDocument.create();
  let currentPage = pdfDoc.addPage([595, 842]); // A4 size
  let { width, height } = currentPage.getSize();
  
  // Embed font
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Set initial cursor position
  let y = height - 50;
  const margin = 50;
  const lineHeight = 25;

  // Helper function for drawing text
  const drawText = (text: string, options: { x?: number; y?: number; size?: number; bold?: boolean } = {}) => {
    const { x = margin, size = 12, bold = false } = options;
    currentPage.drawText(text, {
      x,
      y: options.y ?? y,
      size,
      font: bold ? boldFont : font,
      color: rgb(0, 0, 0),
    });
    if (!options.y) y -= lineHeight;
  };

  // Draw header
  drawText("INVOICE", { size: 24, bold: true });
  y -= lineHeight; // Add some space after header

  // Invoice details
  drawText(`Invoice Number: ${invoice.invoice.number || "N/A"}`, { bold: true });
  drawText(`Date: ${invoice.invoice.date || "N/A"}`);
  y -= lineHeight; // Add space

  // Vendor details
  drawText("From:", { bold: true });
  drawText(`${invoice.vendor.name || "N/A"}`);
  drawText(`${invoice.vendor.address || "N/A"}`);
  if (invoice.vendor.taxId) {
    drawText(`Tax ID: ${invoice.vendor.taxId}`);
  }
  y -= lineHeight;

  // Invoice summary
  drawText("Summary", { bold: true });
  drawText(`Currency: ${invoice.invoice.currency || "USD"}`);
  drawText(`Subtotal: ${invoice.invoice.subtotal?.toFixed(2) || "0.00"}`);
  drawText(`Tax Rate: ${invoice.invoice.taxPercent?.toFixed(2) || "0.00"}%`);
  drawText(`Total Amount: ${invoice.invoice.total?.toFixed(2) || "0.00"}`);
  y -= lineHeight;

  // Line items header
  y -= lineHeight;
  drawText("Line Items", { bold: true });
  y -= lineHeight;

  // Table header
  const col1 = margin;
  const col2 = 250;
  const col3 = 350;
  const col4 = 450;

  drawText("Description", { x: col1, bold: true });
  drawText("Quantity", { x: col2, y, bold: true });
  drawText("Unit Price", { x: col3, y, bold: true });
  drawText("Total", { x: col4, y, bold: true });
  y -= lineHeight;

  // Line items
  invoice.invoice.lineItems?.forEach((item) => {
    if (y < 100) {
      // Add new page if we're running out of space
      currentPage = pdfDoc.addPage([595, 842]);
      y = height - 50;
    }

    drawText(item.description || "N/A", { x: col1 });
    drawText(item.quantity?.toString() || "0", { x: col2, y });
    drawText(item.unitPrice?.toFixed(2) || "0.00", { x: col3, y });
    drawText(item.total?.toFixed(2) || "0.00", { x: col4, y });
    y -= lineHeight;
  });

  // Generate PDF
  return await pdfDoc.save();
}