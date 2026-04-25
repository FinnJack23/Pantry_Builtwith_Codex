# Pantry Pulse

Pantry Pulse is a dark-themed recipe generator PWA that turns ingredients already in your kitchen into a practical recipe with cook time, steps, and macro estimates.

## Features

- Text ingredient entry with editable chips
- Voice ingredient entry through OpenAI transcription
- Photo ingredient recognition through OpenAI vision
- Local editable pantry stored in the browser
- Dietary preference presets and custom notes
- Recipe output with estimated macros
- PWA manifest, icon, and service-worker shell caching

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Add your OpenAI API key to `.env.local`:

   ```bash
   OPENAI_API_KEY=sk-your-key-here
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Notes

Macro values are generated estimates and are not medical or certified nutrition guidance.
