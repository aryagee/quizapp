# Testing Guide: AI Modal Content Extraction

## Quick Start Testing

### Prerequisites

- Backend running on port 5000 ✅
- Frontend running on port 3000
- MongoDB connected ✅
- Teacher account logged in

---

## Test Scenario 1: PDF Upload and Content Preview

### Steps:

1. **Login as Teacher** → Navigate to Dashboard
2. **Select a Class** → Click "Manage"
3. **Click "Create Quiz"** → Select "Create New Quiz"
4. **Choose "AI-Generated from Document"** (recommended option)
5. **Click "Select File"** → Upload a PDF file

### Expected Results:

- ✅ File upload completes successfully
- ✅ Content Preview Modal appears immediately
- ✅ Modal shows extracted text from PDF
- ✅ Text is readable and complete
- ✅ Modal displays file name and file type (PDF)
- ✅ Scrollbar visible if content is long

### Verify Content:

- Open the PDF in a text editor or viewer
- Compare with modal content
- Content should match exactly

---

## Test Scenario 2: DOCX Upload

### Steps:

1. Create a Word document with sample content
2. Follow same steps as Test Scenario 1
3. Upload the DOCX file

### Expected Results:

- ✅ Content extracts from DOCX successfully
- ✅ Formatting is preserved (line breaks, paragraphs)
- ✅ All text content appears in modal
- ✅ Special characters and accents display correctly

---

## Test Scenario 3: Review and Generate Questions

### Steps:

1. Upload a PDF or DOC file (from previous tests)
2. Modal appears with extracted content
3. Click "Proceed to Generate Questions"
4. Modal closes
5. Enter number of questions (e.g., 10)
6. Click "Generate Questions from Content"

### Expected Results:

- ✅ Modal closes properly
- ✅ AI generates questions based on actual content
- ✅ Questions are relevant to document content
- ✅ Questions appear in the quiz editor
- ✅ Each question has 4 options
- ✅ One option is marked as correct

### Verify Questions:

- Questions should relate to content shown in modal
- Not generic dummy questions
- Shows actual understanding of extracted text

---

## Test Scenario 4: Upload Different File

### Steps:

1. Upload a PDF
2. Modal appears with content
3. Click "Upload Different File"
4. Select a different document (e.g., DOCX)

### Expected Results:

- ✅ Modal closes
- ✅ Previous file is discarded
- ✅ File input is cleared
- ✅ Can select new file and see new content

---

## Test Scenario 5: Error Handling - Invalid File

### Steps:

1. Try uploading an image file (.jpg, .png)
2. Or try uploading a non-document file

### Expected Results:

- ✅ Error toast appears: "Please upload a PDF, DOC, DOCX, or PPT file"
- ✅ File is not uploaded
- ✅ Can try again immediately
- ✅ No modal appears

---

## Test Scenario 6: Error Handling - Empty Document

### Steps:

1. Create empty PDF or DOC file
2. Upload the empty file

### Expected Results:

- ✅ Modal appears with empty content
- ✅ Content field shows empty state
- ✅ User can still proceed to generate questions
- ✅ System shows appropriate message

---

## Test Scenario 7: Large Document

### Steps:

1. Create a PDF with 5-10+ pages of content
2. Upload the file

### Expected Results:

- ✅ All pages extract successfully
- ✅ Complete content displays in modal
- ✅ Scrollbar works smoothly
- ✅ No content is truncated
- ✅ Modal remains responsive

---

## Test Scenario 8: Content Modal - Edge Cases

### Case 1: Very Long Lines

- Create document with very long lines (no line breaks)
- Upload and verify in modal
- Expected: Text wraps properly, not cut off

### Case 2: Special Characters

- Create document with: @#$%&\* symbols, accents (á, é, ñ), emojis
- Upload and verify in modal
- Expected: All characters display correctly

### Case 3: Tables and Formatting

- Create document with tables/lists
- Upload and verify modal
- Expected: Tables rendered as text, structure preserved

---

## Test Scenario 9: Compare With Previous Flow

### Old Flow (Before Fix):

1. Upload → See dummy questions immediately
2. No content preview
3. Don't know what was analyzed

### New Flow (After Fix):

1. Upload → See extracted content in modal
2. Review actual document text
3. Confirm content before generating questions
4. Know exactly what will be analyzed

### Verification:

- ✅ New flow shows real content
- ✅ Old flow would show dummy questions
- ✅ Feature is working as intended

---

## Test Scenario 10: Quiz Creation End-to-End

### Steps:

1. Upload PDF via content preview modal
2. Review extracted content
3. Click "Proceed to Generate Questions"
4. Set number of questions (10)
5. Click "Generate Questions from Content"
6. Questions appear in editor
7. Set quiz title, date, time
8. Click "Create Quiz"

### Expected Results:

- ✅ Quiz created successfully
- ✅ Questions based on document content
- ✅ Student can see quiz in their dashboard
- ✅ Quiz can be attempted by student

---

## API Endpoint Testing (Using Postman/cURL)

### Test Extract Content Endpoint:

```bash
curl -X POST http://localhost:5000/api/quiz/extract-content \
  -H "Authorization: Bearer {JWT_TOKEN}" \
  -F "file=@/path/to/document.pdf"
```

### Expected Response:

```json
{
  "success": true,
  "fileName": "document.pdf",
  "fileType": "pdf",
  "contentLength": 5432,
  "content": "Full extracted text here...",
  "preview": "First 1000 characters..."
}
```

### Status Code:

- ✅ 200 OK - Success
- ❌ 400 Bad Request - Invalid file
- ❌ 401 Unauthorized - No token
- ❌ 403 Forbidden - Not teacher

---

## Performance Benchmarks

### Expected Timings:

- **PDF Extraction** (< 5MB): < 2 seconds
- **DOCX Extraction** (< 5MB): < 1 second
- **Modal Display**: Instant (< 200ms)
- **Question Generation**: 10-30 seconds (depends on AI)

### Test:

1. Upload 5MB PDF
2. Measure modal display time
3. Should appear quickly
4. Content should be complete

---

## Browser Compatibility

### Test On:

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)

### Verify:

- Modal displays correctly
- Text wrapping works
- Scrolling is smooth
- Buttons are clickable
- No console errors

---

## Troubleshooting

### Issue: Modal doesn't appear after file upload

**Possible Causes:**

- File extraction failed (check browser console)
- Backend endpoint not responding
- JWT token expired

**Solution:**

- Check browser console for errors
- Verify backend is running: `npm start` in backend folder
- Refresh page and login again

### Issue: Content is incomplete in modal

**Possible Causes:**

- File is corrupted
- Parser doesn't support file format
- Content > 10MB (unlikely)

**Solution:**

- Try different PDF/DOC file
- Ensure file opens in native reader
- Check file extension is correct

### Issue: "Extraction failed" error

**Possible Causes:**

- Backend didn't receive file
- File format not supported
- Server error

**Solution:**

- Check file size (< 10MB recommended)
- Try different file format
- Check backend logs for errors

---

## Success Criteria

All tests pass when:

- ✅ Modal appears with actual extracted content
- ✅ Content matches source document
- ✅ User can review content before question generation
- ✅ Generated questions relate to extracted content
- ✅ Error cases handled gracefully
- ✅ No dummy data shown in modal

## Sign-Off

When all tests pass:

```
Feature: AI Modal Content Extraction ✅ COMPLETE
Status: Production Ready
Date: December 8, 2025
```
