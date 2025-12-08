const fs = require("fs").promises;
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
const unzipper = require("unzipper");

// Simple function to extract text from PPTX XML
function extractTextFromXml(xmlString) {
  try {
    // Match all text content within <a:t> tags (PowerPoint text elements)
    const matches = xmlString.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) || [];
    const text = matches
      .map((match) => match.replace(/<a:t[^>]*>|<\/a:t>/g, "").trim())
      .filter((t) => t.length > 0)
      .join(" ");
    return text;
  } catch (e) {
    console.error("[FileParser] Error in extractTextFromXml:", e.message);
    return "";
  }
}

exports.parseFile = async (filePath, fileType) => {
  try {
    console.log(
      `[FileParser] Starting to parse file: ${filePath}, Type: ${fileType}`
    );

    if (fileType === "pdf") {
      try {
        const dataBuffer = await fs.readFile(filePath);
        console.log(
          `[FileParser] Read PDF file, size: ${dataBuffer.length} bytes`
        );

        const data = await pdfParse(dataBuffer);
        console.log(`[FileParser] PDF parsed successfully`);

        // Handle different possible data structures
        let extractedText = "";

        if (data.text) {
          extractedText = data.text.trim();
          console.log(
            `[FileParser] Extracted text from data.text: ${extractedText.length} characters`
          );
        } else if (data.pages && Array.isArray(data.pages)) {
          // Fallback: extract from pages array
          extractedText = data.pages
            .map((page) => (typeof page === "string" ? page : page.text || ""))
            .join("\n")
            .trim();
          console.log(
            `[FileParser] Extracted text from pages array: ${extractedText.length} characters`
          );
        }

        const result =
          extractedText ||
          "Unable to extract text from PDF. The file may be scanned or image-based.";
        console.log(
          `[FileParser] Returning ${result.length} characters from PDF`
        );
        return result;
      } catch (pdfError) {
        console.error("PDF parsing specific error:", pdfError);
        throw new Error(`PDF extraction failed: ${pdfError.message}`);
      }
    } else if (fileType === "docx" || fileType === "doc") {
      try {
        console.log(`[FileParser] Reading DOCX file from: ${filePath}`);
        const result = await mammoth.extractRawText({ path: filePath });
        console.log(
          `[FileParser] DOCX parsed successfully: ${result.value.length} characters`
        );
        return result.value || "No text content found in document.";
      } catch (docError) {
        console.error("DOCX parsing error:", docError);
        throw new Error(`Document extraction failed: ${docError.message}`);
      }
    } else if (fileType === "pptx" || fileType === "ppt") {
      try {
        console.log(`[FileParser] Reading PPTX file from: ${filePath}`);
        const dataBuffer = await fs.readFile(filePath);
        console.log(
          `[FileParser] Read PPTX file, size: ${dataBuffer.length} bytes`
        );

        const zipFile = await unzipper.Open.buffer(dataBuffer);
        console.log(`[FileParser] PPTX opened as ZIP, processing slides...`);

        let extractedText = "";
        let slideCount = 0;

        // Iterate through all files and find slide XML files
        for (const file of Object.values(zipFile.files)) {
          const filePath = file.path;

          // Check if this is a slide XML file
          if (
            filePath.includes("ppt/slides/slide") &&
            filePath.endsWith(".xml") &&
            !filePath.includes("_rels")
          ) {
            slideCount++;
            console.log(`[FileParser] Processing slide: ${filePath}`);

            try {
              const slideContent = await file.buffer();
              const slideXml = slideContent.toString("utf8");

              // Extract text using regex from XML
              const slideText = extractTextFromXml(slideXml);
              console.log(
                `[FileParser] Extracted ${
                  slideText.length
                } characters from slide ${slideCount}: "${slideText.substring(
                  0,
                  50
                )}..."`
              );

              if (slideText) {
                extractedText += slideText + "\n";
              }
            } catch (xmlError) {
              console.warn(
                `[FileParser] Error parsing slide ${slideCount}:`,
                xmlError.message
              );
              // Continue to next slide even if one fails
            }
          }
        }

        console.log(
          `[FileParser] Processed ${slideCount} slides, total extracted: ${extractedText.length} characters`
        );
        const result =
          extractedText.trim() ||
          "No text content found in PowerPoint presentation.";
        return result;
      } catch (pptError) {
        console.error("PPTX parsing error:", pptError);
        throw new Error(`PowerPoint extraction failed: ${pptError.message}`);
      }
    } else {
      return "Unsupported file type. Please upload PDF, DOC, DOCX, or PPTX files.";
    }
  } catch (error) {
    console.error("File parsing error:", error);
    throw new Error("File parsing failed: " + error.message);
  }
};
