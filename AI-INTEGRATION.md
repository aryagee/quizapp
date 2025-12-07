# AI Integration Guide

## Overview

This AI Quiz System uses advanced AI models to automatically generate MCQs and provide intelligent answer checking with detailed feedback.

## Supported AI Providers

### 1. **OpenAI (GPT-4, GPT-4o-mini)**

- High quality question generation
- Excellent explanations
- Paid service (requires API key)
- Models: `gpt-4`, `gpt-4-turbo`, `gpt-4o`, `gpt-4o-mini`, `gpt-3.5-turbo`

### 2. **Google Gemini (Recommended for Free Tier)**

- Free with generous limits
- Fast response times
- Good quality question generation
- Model: `gemini-1.5-flash`

## Setup Instructions

### Step 1: Install Dependencies

```bash
cd backend
npm install @google/generative-ai openai
```

### Step 2: Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

#### For OpenAI:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_MODEL=gpt-4o-mini
```

Get your OpenAI API key from: https://platform.openai.com/api-keys

#### For Google Gemini (Free):

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key-here
```

Get your Gemini API key from: https://ai.google.dev/

### Step 3: Restart Backend Server

```bash
npm run server
```

## Features

### 1. Auto-Generate MCQs from Documents

Upload PDF, DOC, DOCX, or PPT files and AI will automatically generate multiple choice questions.

**Endpoint:** `POST /api/quiz/upload`

**Request:**

```javascript
FormData {
  file: [uploaded file],
  numberOfQuestions: 10
}
```

**Response:**

```json
{
  "questions": [
    {
      "questionText": "What is the main topic?",
      "options": [
        { "text": "Option 1", "isCorrect": false },
        { "text": "Option 2", "isCorrect": true },
        { "text": "Option 3", "isCorrect": false },
        { "text": "Option 4", "isCorrect": false }
      ],
      "marks": 1
    }
  ]
}
```

### 2. AI Answer Checking with Detailed Feedback

Submit quiz with AI-powered checking to get detailed feedback on each answer.

**Endpoint:** `POST /api/submission/submit`

**Request:**

```json
{
  "quizId": "quiz-id",
  "answers": [{ "questionId": "q1", "selectedOption": 1 }],
  "useAIChecking": true,
  "tabSwitchCount": 0,
  "autoSubmitted": false
}
```

**Response:**

```json
{
  "submission": {...},
  "score": 8,
  "totalMarks": 10,
  "percentage": "80.00",
  "grade": "A-",
  "aiAnalysis": {
    "detailedFeedback": [
      {
        "questionNumber": 1,
        "question": "Question text",
        "studentAnswer": "Selected option",
        "correctAnswer": "Correct option",
        "isCorrect": true,
        "marks": 1,
        "earnedMarks": 1
      }
    ]
  }
}
```

### 3. Question Improvement Suggestions

Get AI-powered suggestions to improve your questions.

**Endpoint:** `POST /api/quiz/improve`

**Request:**

```json
{
  "questions": [
    {
      "questionText": "What is 2+2?",
      "options": [...]
    }
  ]
}
```

**Response:**

```json
{
  "overallScore": 8.5,
  "suggestions": [
    {
      "questionNumber": 1,
      "issues": ["Too simple", "Ambiguous wording"],
      "improvements": ["Add context", "Clarify the question"]
    }
  ]
}
```

### 4. AI Answer Explanations

Get detailed explanations for why an answer is correct or incorrect.

**Endpoint:** `POST /api/quiz/explain-answer`

**Request:**

```json
{
  "quizId": "quiz-id",
  "questionId": "question-id",
  "selectedAnswer": 1
}
```

**Response:**

```json
{
  "explanation": "The correct answer is Option 2 because... Your answer (Option 1) is incorrect because..."
}
```

## Frontend Integration

### Using AI Generation in Create Quiz Page

The create-quiz page already supports AI generation:

1. Select "AI-Generated from Document"
2. Upload PDF/DOC/DOCX/PPT file
3. Set number of questions
4. Click "Generate with AI"
5. Questions are automatically populated
6. Edit and customize as needed

### API Slice Integration

The quiz API slice includes:

```typescript
useUploadAndGenerateQuizMutation(); // Generate questions from document
useCreateQuizMutation(); // Create quiz with questions
```

## Cost Considerations

### OpenAI Pricing (as of 2024)

- **GPT-4o-mini**: ~$0.15 per 1M input tokens, ~$0.60 per 1M output tokens
- **GPT-4o**: ~$2.50 per 1M input tokens, ~$10 per 1M output tokens
- **GPT-4-turbo**: ~$10 per 1M input tokens, ~$30 per 1M output tokens

Typical costs per quiz generation:

- 10 questions: ~$0.01-0.05 with gpt-4o-mini
- 10 questions: ~$0.10-0.30 with gpt-4

### Google Gemini Pricing

- **FREE tier**: 15 requests per minute, 1 million tokens per minute
- **Paid tier**: $0.35 per 1M input tokens (extremely affordable)

**Recommendation:** Start with Gemini for free tier, upgrade to OpenAI GPT-4 for premium quality.

## Error Handling

The AI service includes robust error handling:

- Invalid file formats
- API failures
- Malformed responses
- Rate limiting

All errors are logged and returned with user-friendly messages.

## Best Practices

1. **Document Quality**: Upload well-formatted documents with clear content
2. **Question Count**: Start with 5-10 questions for faster generation
3. **Review AI Output**: Always review and edit AI-generated questions
4. **Rate Limits**: Be mindful of API rate limits
5. **Caching**: Consider caching frequently generated content

## Troubleshooting

### "AI generation failed"

- Check API key is correct in `.env`
- Verify API provider (openai/gemini) is set correctly
- Check API quota/billing status
- Review logs for specific error

### "Invalid AI response format"

- Try regenerating the questions
- Switch AI provider (openai ↔ gemini)
- Reduce number of questions requested

### "File parsing failed"

- Ensure file is not corrupted
- Check file size (max 10MB by default)
- Verify file format is supported

## Advanced Configuration

### Custom Prompts

Edit `backend/services/aiService.js` to customize prompts for:

- Question difficulty levels
- Subject-specific formatting
- Language preferences
- Question types (factual, analytical, application)

### Model Selection

For OpenAI, you can choose different models:

```env
OPENAI_MODEL=gpt-4o-mini    # Fastest, cheapest
OPENAI_MODEL=gpt-4o         # Balanced
OPENAI_MODEL=gpt-4-turbo    # Highest quality
```

## Monitoring & Analytics

Track AI usage in your application:

- Number of questions generated
- Success/failure rates
- Average generation time
- Cost per quiz

## Security Notes

⚠️ **Important:**

- Never commit `.env` file to git
- Keep API keys secure
- Rotate keys periodically
- Monitor usage for anomalies
- Set up billing alerts

## Support

For issues or questions:

1. Check backend logs: `backend/logs/`
2. Review error messages in browser console
3. Verify environment variables are set correctly
4. Test with a simple document first

## Future Enhancements

Planned features:

- [ ] Multi-language support
- [ ] Question difficulty analysis
- [ ] Automatic question categorization
- [ ] Performance analytics dashboard
- [ ] Custom AI models fine-tuning
