import 'dotenv/config';
import { createApp } from './app.js';
import { isGeminiConfigured } from './services/gemini.js';

const PORT = process.env.PORT || 5001;
createApp().listen(PORT, () => {
  console.log(`FlowCraft server running on http://localhost:${PORT}`);
  console.log(
    isGeminiConfigured()
      ? `Gemini enabled (model: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})`
      : 'Gemini key not set -> running in DEMO mode with mock workflows'
  );
});
