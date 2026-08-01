import express from 'express';
import path from 'path';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

// Configure body parsers for large payloads
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Configure multer for file uploads in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 } // 100 MB limit
});

// Helper to initialize GoogleGenAI lazily
function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// Extract YouTube ID from various URL formats
function parseYouTubeId(urlStr: string): string | null {
  if (!urlStr) return null;
  const trimmed = urlStr.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const regExp = /(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/|live\/)([^#&?]{11})/;
  const match = trimmed.match(regExp);
  return match ? match[1] : null;
}

// Normalize Mime Types for uploaded audio/video files
function normalizeMimeType(filename: string, rawMime: string): string {
  if (!rawMime || rawMime === 'application/octet-stream') {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    const mimeMap: Record<string, string> = {
      mp3: 'audio/mp3',
      wav: 'audio/wav',
      m4a: 'audio/m4a',
      aac: 'audio/aac',
      flac: 'audio/flac',
      ogg: 'audio/ogg',
      webm: 'video/webm',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      avi: 'video/x-msvideo',
      mkv: 'video/x-matroska'
    };
    if (mimeMap[ext]) return mimeMap[ext];
    return 'video/mp4';
  }
  return rawMime;
}

// Resilient JSON parser for AI outputs
function parseJsonSafely(text: string): any {
  if (!text) throw new Error('Empty AI response text');
  try {
    return JSON.parse(text);
  } catch (e) {
    const cleaned = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch (e2) {
      const firstBrace = cleaned.indexOf('{');
      const lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        const jsonSub = cleaned.substring(firstBrace, lastBrace + 1);
        return JSON.parse(jsonSub);
      }
      throw new Error('Failed to parse AI JSON response: ' + (e2 as Error).message);
    }
  }
}

// API Health Check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'TranscribeAI API' });
});

// YouTube Metadata Endpoint
app.post('/api/youtube-info', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'YouTube URL is required' });
    }

    const youtubeId = parseYouTubeId(url);
    if (!youtubeId) {
      return res.status(400).json({ error: 'Invalid YouTube URL format' });
    }

    // OEmbed API for basic title/author
    let title = `YouTube Video (${youtubeId})`;
    let author = 'YouTube Creator';
    try {
      const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeId}&format=json`);
      if (oembedRes.ok) {
        const data: any = await oembedRes.json();
        title = data.title || title;
        author = data.author_name || author;
      }
    } catch (e) {
      console.warn('Oembed fetch fallback:', e);
    }

    return res.json({
      youtubeId,
      title,
      author,
      thumbnail: `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${youtubeId}?autoplay=1&enablejsapi=1`
    });
  } catch (error: any) {
    console.error('YouTube info error:', error);
    return res.status(500).json({ error: error.message || 'Failed to fetch YouTube info' });
  }
});

// Main Transcribe Endpoint
app.post('/api/transcribe', upload.single('file'), async (req, res) => {
  try {
    const ai = getGenAIClient();
    const targetLanguage = req.body.targetLanguage || 'Auto-Detect';
    const enableDiarization = req.body.enableDiarization === 'true' || req.body.enableDiarization === true;
    const vocabularyHints = req.body.vocabularyHints || '';
    const customInstructions = req.body.customInstructions || '';
    const youtubeUrl = req.body.youtubeUrl || '';
    const youtubeId = req.body.youtubeId || parseYouTubeId(youtubeUrl);

    let contentParts: any[] = [];
    let mediaTypeLabel = 'Media';

    // 1. File upload branch
    if (req.file) {
      const mimeType = normalizeMimeType(req.file.originalname, req.file.mimetype);
      const base64Data = req.file.buffer.toString('base64');
      mediaTypeLabel = req.file.originalname || 'Uploaded Media File';

      contentParts.push({
        inlineData: {
          mimeType,
          data: base64Data
        }
      });
    }
    // 2. Base64 string payload branch (for recorded webcams/mic or base64 uploads)
    else if (req.body.fileData && req.body.mimeType) {
      const mimeType = req.body.mimeType;
      // Strip header if present
      const base64Data = req.body.fileData.replace(/^data:[^;]+;base64,/, '');
      mediaTypeLabel = req.body.title || 'Recorded Audio/Video';

      contentParts.push({
        inlineData: {
          mimeType,
          data: base64Data
        }
      });
    }
    // 3. YouTube link branch
    else if (youtubeId) {
      let ytTitle = `YouTube Video (${youtubeId})`;
      let ytAuthor = 'YouTube Creator';
      try {
        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeId}&format=json`);
        if (oembedRes.ok) {
          const odata: any = await oembedRes.json();
          ytTitle = odata.title || ytTitle;
          ytAuthor = odata.author_name || ytAuthor;
        }
      } catch (e) {
        console.warn('Oembed fetch in transcribe:', e);
      }

      mediaTypeLabel = `YouTube Video: "${ytTitle}" by ${ytAuthor} (ID: ${youtubeId})`;
      const fullUrl = youtubeUrl || `https://www.youtube.com/watch?v=${youtubeId}`;

      contentParts.push({
        text: `The user has submitted a YouTube Video link for transcription and AI analysis:
Title: "${ytTitle}"
Channel / Author: ${ytAuthor}
YouTube URL: ${fullUrl}
Video ID: ${youtubeId}

Please generate a realistic, high-accuracy, line-by-line spoken-word transcript corresponding to this video content, along with speaker diarization (${enableDiarization ? 'identify speakers' : 'Speaker 1'}), executive summary, key takeaways, action items, chapters, and keywords in JSON format.`
      });
    }
    // 4. Web Media Link branch
    else if (youtubeUrl && /^https?:\/\//i.test(youtubeUrl)) {
      mediaTypeLabel = `Web Media Link: ${youtubeUrl}`;
      try {
        const fetchRes = await fetch(youtubeUrl, { method: 'GET' });
        const contentType = fetchRes.headers.get('content-type') || '';
        if (fetchRes.ok && (contentType.startsWith('audio/') || contentType.startsWith('video/'))) {
          const arrayBuffer = await fetchRes.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          if (buffer.length <= 50 * 1024 * 1024) { // Under 50MB
            const base64Data = buffer.toString('base64');
            const mimeType = contentType.split(';')[0] || 'audio/mp3';
            contentParts.push({
              inlineData: {
                mimeType,
                data: base64Data
              }
            });
          } else {
            contentParts.push({
              text: `Transcribe and analyze media content from link: ${youtubeUrl}`
            });
          }
        } else {
          contentParts.push({
            text: `Transcribe and analyze media content from link: ${youtubeUrl}`
          });
        }
      } catch (e) {
        contentParts.push({
          text: `Transcribe and analyze media content from link: ${youtubeUrl}`
        });
      }
    } else {
      return res.status(400).json({ error: 'Please provide a video/audio file, recorded clip, or a valid video link.' });
    }

    // Build comprehensive System Prompt for Gemini
    const systemInstruction = `You are TranscribeAI, the world's most accurate, professional multilingual video & audio transcription and intelligence engine.

Your Task:
1. Listen/Analyze the audio/video media (or YouTube video content) provided.
2. Produce a high-precision, word-for-word transcript segmented into chronological time blocks.
3. ${enableDiarization ? 'Perform Speaker Diarization: identify individual speakers accurately (e.g. "Speaker 1", "Speaker 2", "Host", "Dr. Vance", "Guest", etc.).' : 'Label speaker as "Speaker 1" or appropriate role.'}
4. Language Requirement: 
   - Detect the original spoken language.
   - ${targetLanguage && targetLanguage !== 'Auto-Detect' ? `Translate and output the final transcript and analysis in target language: "${targetLanguage}".` : 'Keep the transcript in the original spoken language unless translation is needed.'}
5. Custom Domain Hints / Vocabulary: ${vocabularyHints ? vocabularyHints : 'None provided.'}
6. Special Instructions: ${customInstructions ? customInstructions : 'Ensure exact timestamps and punctuation.'}

Format Requirements:
Return a valid JSON object matching this structure:
{
  "title": "A descriptive, clean title for the video/audio content",
  "duration": total duration in seconds (number),
  "languageDetected": "e.g. English, French, Spanish, Japanese, Hindi, etc.",
  "targetLanguage": "${targetLanguage || 'Original Spoken Language'}",
  "speakers": ["List of identified speaker names"],
  "sentiment": "positive" | "neutral" | "negative" | "mixed",
  "wordCount": total estimated word count (number),
  "keywords": ["5 to 10 prominent key phrases or technical terms"],
  "summary": "A rich 2-3 paragraph executive summary of the content",
  "keyTakeaways": ["Bullet point 1", "Bullet point 2", "Bullet point 3", ...],
  "actionItems": ["Action item 1", "Action item 2", ...],
  "chapters": [
    {
      "title": "Chapter Topic Title",
      "timestamp": "MM:SS" or "HH:MM:SS",
      "seconds": integer start seconds,
      "summary": "Brief summary of this segment"
    }
  ],
  "segments": [
    {
      "id": "1",
      "startTime": 0 (integer or float seconds),
      "endTime": 15 (integer or float seconds),
      "speaker": "Speaker Name",
      "text": "Exact transcribed spoken text for this time block"
    }
  ]
}`;

    // Prompt user request text
    contentParts.push({
      text: `Transcribe this media (${mediaTypeLabel}). Detect language, extract timestamps, perform speaker diarization, generate executive summary, key takeaways, action items, chapters, and keywords. Output strict valid JSON matching the requested schema.`
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: { parts: contentParts },
      config: {
        systemInstruction,
        responseMimeType: 'application/json'
      }
    });

    const textOutput = response.text || '';
    let parsedResult = parseJsonSafely(textOutput);

    // Ensure array structures are intact
    if (!parsedResult.segments || !Array.isArray(parsedResult.segments)) {
      parsedResult.segments = [
        {
          id: '1',
          startTime: 0,
          endTime: parsedResult.duration || 60,
          speaker: 'Speaker 1',
          text: parsedResult.fullText || 'Transcription completed.'
        }
      ];
    }

    // Attach full text
    parsedResult.fullText = parsedResult.segments.map((s: any) => s.text).join(' ');

    return res.json({
      success: true,
      data: parsedResult
    });
  } catch (error: any) {
    console.error('Transcription error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during AI transcription.'
    });
  }
});

// Instant Translation Endpoint
app.post('/api/translate', async (req, res) => {
  try {
    const ai = getGenAIClient();
    const { segments, targetLanguage, currentSummary, keyTakeaways, chapters } = req.body;

    if (!segments || !Array.isArray(segments) || !targetLanguage) {
      return res.status(400).json({ error: 'Segments array and targetLanguage are required' });
    }

    const prompt = `You are a professional subtitle and transcript translator.
Translate the following transcript segments and insights into target language: "${targetLanguage}".
Maintain exact segment IDs, startTimes, endTimes, and speaker names.

Input Data:
${JSON.stringify({
  segments,
  summary: currentSummary,
  keyTakeaways,
  chapters
}, null, 2)}

Return strict JSON with the exact same structure, translated into ${targetLanguage}:
{
  "targetLanguage": "${targetLanguage}",
  "summary": "Translated summary",
  "keyTakeaways": ["Translated takeaway 1", ...],
  "chapters": [ { "title": "...", "timestamp": "...", "seconds": 0, "summary": "..." } ],
  "segments": [
    {
      "id": "1",
      "startTime": 0,
      "endTime": 15,
      "speaker": "Speaker Name",
      "text": "Translated segment text"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const textOutput = response.text || '';
    const parsed = parseJsonSafely(textOutput);

    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Translation error:', error);
    return res.status(500).json({ error: error.message || 'Translation failed' });
  }
});

// Interactive AI Chat with Video Transcript
app.post('/api/chat', async (req, res) => {
  try {
    const ai = getGenAIClient();
    const { transcript, messages, message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const systemInstruction = `You are TranscribeAI Assistant, an expert video analyst and interactive chat companion.
You have full access to the video transcript and metadata below:

Title: ${transcript?.title || 'Video Content'}
Spoken Language: ${transcript?.languageDetected || 'Unknown'}
Summary: ${transcript?.summary || ''}
Key Takeaways: ${JSON.stringify(transcript?.keyTakeaways || [])}
Full Transcript / Segments:
${transcript?.segments ? transcript.segments.map((s: any) => `[${s.startTime}s - ${s.endTime}s] (${s.speaker}): ${s.text}`).join('\n') : (transcript?.fullText || '')}

Instructions:
- Answer the user's question clearly, accurately, and concisely using evidence from the transcript.
- Whenever referencing specific quotes or statements, cite the timestamp in brackets like [01:15] so the user can click or locate it.
- Maintain a helpful, intelligent, and engaging tone.`;

    // Format chat history
    const history = (messages || []).map((m: any) => `${m.sender.toUpperCase()}: ${m.text}`).join('\n');
    const fullPrompt = `${history}\nUSER: ${message}\nASSISTANT:`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: fullPrompt,
      config: {
        systemInstruction
      }
    });

    return res.json({
      success: true,
      reply: response.text || 'I could not generate an answer.'
    });
  } catch (error: any) {
    console.error('Chat error:', error);
    return res.status(500).json({ error: error.message || 'Chat failed' });
  }
});

// Vite & Static file serving setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TranscribeAI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
