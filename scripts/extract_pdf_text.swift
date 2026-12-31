import Foundation
import PDFKit

guard CommandLine.arguments.count >= 2 else {
    fputs("Usage: swift scripts/extract_pdf_text.swift <path-to-pdf>\n", stderr)
    exit(1)
}

let pdfPath = CommandLine.arguments[1]
let url = URL(fileURLWithPath: pdfPath)

guard let doc = PDFDocument(url: url) else {
    fputs("Failed to open PDF: \(pdfPath)\n", stderr)
    exit(1)
}

for i in 0..<doc.pageCount {
    if let page = doc.page(at: i), let text = page.string {
        print(text)
    }
}
