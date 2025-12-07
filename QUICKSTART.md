# AI Quiz System - Quick Start Guide

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- OpenAI API Key OR Google Gemini API Key (free)

## Installation Steps

### 1. Backend Setup

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Create `.env` file in backend directory:

```bash
cp .env.example .env
```

**Minimum Required Configuration:**

```env
# Database
MONGODB_URI=mongodb://localhost:27017/ai-quiz-system

# JWT
JWT_SECRET=your-secret-key-here

# AI Provider (choose one)
AI_PROVIDER=gemini

# For Gemini (FREE)
GEMINI_API_KEY=your-gemini-key-here
```

**Get Free Gemini API Key:**

1. Visit https://ai.google.dev/
2. Click "Get API Key"
3. Sign in with Google
4. Create new API key
5. Copy and paste into `.env`

### 3. Start Backend Server

```bash
npm run server
```

Server will start on http://localhost:5000

### 4. Frontend Setup

Open new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend will start on http://localhost:3000

## Testing AI Features

### 1. Create a Teacher Account

- Go to http://localhost:3000/auth/teacher-signup
- Sign up with email and password
- Login

### 2. Create a Class

- Click "Create Classroom"
- Enter class name and description
- Note the class code

### 3. Test AI Quiz Generation

**Method 1: Upload Document**

1. Click "Create Quiz" in your class
2. Select "AI-Generated from Document"
3. Upload a PDF, DOC, or PPT file
4. Set number of questions (5-10 recommended)
5. Click "Generate with AI"
6. Review and edit generated questions
7. Set schedule and publish

**Method 2: Manual Creation**

1. Click "Create Quiz"
2. Select "Create Manually"
3. Fill in quiz details
4. Add questions manually
5. Publish

### 4. Test as Student

1. Open incognito/private window
2. Go to http://localhost:3000/auth/student-signup
3. Sign up and login
4. Click "Join Class"
5. Enter the class code from teacher
6. Take the quiz when active
7. View results with AI feedback (if enabled)

## AI Features Overview

### ✨ Auto-Generate MCQs

- Upload any document (PDF, DOC, DOCX, PPT)
- AI extracts content and creates questions
- Generates 4 options per question
- Marks correct answers automatically

### 🎯 Intelligent Answer Checking

- Automatic scoring
- Grade calculation (A+, A, B, etc.)
- Detailed feedback per question
- Performance analytics

### 💡 Answer Explanations

- AI explains why answer is correct
- Shows reasoning for incorrect choices
- Helps students learn from mistakes

### 📊 Question Improvement

- AI reviews your questions
- Suggests improvements
- Checks for ambiguity
- Validates difficulty levels

## API Endpoints

### Quiz Management

- `POST /api/quiz/upload` - Generate from document
- `POST /api/quiz/create` - Create quiz
- `GET /api/quiz` - Get all quizzes
- `GET /api/quiz/:id` - Get specific quiz

### AI Features

- `POST /api/quiz/improve` - Get question improvements
- `POST /api/quiz/explain-answer` - Get answer explanation

### Submissions

- `POST /api/submission/submit` - Submit quiz (with AI checking)
- `POST /api/submission/violation` - Log violations
- `GET /api/submission/quiz/:id` - Get submissions

## Troubleshooting

### Backend won't start

```bash
# Check if MongoDB is running
mongod --version

# Check if port 5000 is available
netstat -ano | findstr :5000  # Windows
lsof -i :5000                  # Mac/Linux
```

### Frontend won't start

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### AI generation fails

1. Check API key in `.env`
2. Verify internet connection
3. Check API quota (Gemini is free)
4. Try with smaller file/fewer questions

### Database connection error

```bash
# Start MongoDB locally
mongod

# Or use MongoDB Atlas cloud
# Get connection string from https://cloud.mongodb.com
```

## Environment Variables Reference

```env
# Required
MONGODB_URI=mongodb://localhost:27017/ai-quiz-system
JWT_SECRET=your-secret-key
AI_PROVIDER=gemini
GEMINI_API_KEY=your-key

# Optional
PORT=5000
JWT_EXPIRE=7d
MAX_FILE_SIZE=10485760
CORS_ORIGIN=http://localhost:3000
```

## Costs

### Gemini (Recommended)

- ✅ **FREE** tier: 15 RPM, 1M tokens/min
- Perfect for development and small deployments
- No credit card required

### OpenAI

- ❌ Paid service
- GPT-4o-mini: ~$0.15 per 1M tokens
- GPT-4: ~$2.50 per 1M tokens
- Requires credit card

## Next Steps

1. ✅ Complete signup flow
2. ✅ Create your first class
3. ✅ Generate AI quiz from sample PDF
4. ✅ Test quiz as student
5. ✅ View results and analytics
6. 📚 Read [AI-INTEGRATION.md](./AI-INTEGRATION.md) for advanced features

## Support

- Check logs: `backend/logs/`
- Review console errors
- Verify `.env` configuration
- Test with simple 5-question quiz first

## Production Deployment

Before deploying to production:

1. Change `JWT_SECRET` to strong random value
2. Use MongoDB Atlas for database
3. Set `NODE_ENV=production`
4. Configure CORS properly
5. Set up API key billing alerts
6. Enable rate limiting
7. Add logging and monitoring

## Security Checklist

- [ ] Change default JWT_SECRET
- [ ] Never commit `.env` file
- [ ] Use environment variables in production
- [ ] Enable HTTPS
- [ ] Set up API rate limiting
- [ ] Monitor API usage
- [ ] Regular security updates

---

**Happy Quiz Creating! 🎓✨**

For detailed AI features, see [AI-INTEGRATION.md](./AI-INTEGRATION.md)
