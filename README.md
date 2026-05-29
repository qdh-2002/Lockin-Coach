# LockIn Coach

Interactive study accountability MVP built with React, TypeScript, Vite, Tailwind CSS, browser webcam APIs, MediaPipe Tasks Vision, and browser speech APIs.

## Run locally

```bash
npm install
npm run dev
```

## Qwen agent configuration

The voice conversation agent tries a Qwen-compatible model first, then falls back to local rule-based replies if the model is offline.

Default local configuration:

```bash
VITE_LOCKIN_QWEN_PROVIDER=ollama
VITE_LOCKIN_QWEN_MODEL=qwen16
VITE_LOCKIN_QWEN_BASE_URL=http://localhost:11434
```

For an OpenAI-compatible Qwen endpoint:

```bash
VITE_LOCKIN_QWEN_PROVIDER=openai-compatible
VITE_LOCKIN_QWEN_MODEL=qwen16
VITE_LOCKIN_QWEN_BASE_URL=https://your-endpoint.example/v1
VITE_LOCKIN_QWEN_API_KEY=your-dev-key
```

Client-side API keys are visible in the browser. Use the OpenAI-compatible option only for local/dev testing unless you add a backend proxy.
