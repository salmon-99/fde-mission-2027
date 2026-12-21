# FDE Mission 2027 — Local AI Assistant (Ollama)

The **Local AI Assistant** page connects your website directly to Ollama running on **your own Windows PC**.

- The website is hosted on GitHub Pages.
- AI inference runs locally on your computer at `http://127.0.0.1:11434`.
- This integration does **not** use a paid OpenAI API, Supabase Edge Function, or third-party proxy.
- No cloud API key is required for the AI chat.
- Your computer needs enough disk space/RAM for your model. Response speed depends on your hardware.
- This is only available while Ollama is running **on the same device as the browser**. Opening the hosted website on a different phone/laptop does **not** reach the AI running on your PC.

## 1. Install Ollama on Windows

Download and install Ollama from https://ollama.com/download.

Open PowerShell (or CMD) after installation:

```powershell
ollama --version
ollama pull llama3.2:3b
ollama list
```

For older or low-RAM PCs, use a smaller compatible model such as `llama3.2:1b`.

## 2. Allow the GitHub Pages origin (CORS)

Browsers enforce origin rules between your public HTTPS site and the local Ollama HTTP API.

**Option A — PowerShell launched Ollama instance:**

1. Fully quit any Ollama instance already running (including the Windows tray application).
2. In PowerShell:

```powershell
$env:OLLAMA_ORIGINS = "https://salmon-99.github.io"
ollama serve
```

3. Keep that PowerShell window open.

**Option B — Persistent environment variable:**

```powershell
setx OLLAMA_ORIGINS "https://salmon-99.github.io"
```

After `setx`, completely quit Ollama, restart the Ollama app or terminal, and open the website again. `setx` changes future processes, not already running applications.

If you later deploy the website on Firebase Hosting, update `OLLAMA_ORIGINS` to allow your **exact Firebase Hosting origin** too, e.g.:

```powershell
setx OLLAMA_ORIGINS "https://salmon-99.github.io,https://fde-mission-2027.web.app"
```

Do not set `OLLAMA_ORIGINS=*` unless you fully understand the security implications. Do not change `OLLAMA_HOST` to `0.0.0.0` or forward Ollama port 11434 to the public internet.

Some browsers may restrict public HTTPS websites from reaching local HTTP services using Private Network Access or local-network access permissions. If you see a network error despite the Ollama server and allowed origin being correct, try a supported browser with its local network permission granted, or open the website **locally** on the same PC. A local website/server can avoid the GitHub Pages → localhost restrictions. Browser behavior varies.

## 3. Test Ollama

In a new PowerShell window:

```powershell
curl.exe http://127.0.0.1:11434/api/tags
```

The response should list the models you downloaded. If you see connection refused, Ollama is not running.

## 4. Open your website

Open https://salmon-99.github.io/fde-mission-2027/ → **Local AI Assistant**.

1. Click **Check connection**.
2. Select an installed model such as `llama3.2:3b`.
3. Ask a question, or try a DSA, Spring Boot, system design, or mock interview prompt.
4. Use **Stop** to cancel an ongoing generation.
5. Optional **Save my chat history in this browser** stores messages in localStorage on this device only.
6. **New chat** or **Clear conversation** removes the current local chat.

The integration uses the Ollama `/api/tags` and `/api/chat` endpoints and sends one chat request at a time.

## Privacy & boundaries

- Chat requests go directly from the browser to Ollama at `127.0.0.1`. The page itself has no remote AI proxy.
- Chat history is not stored on GitHub, Firebase, or Supabase by this integration. It is saved in the browser only if you explicitly check the option.
- Do **not** paste passwords, API keys, or sensitive documents into chat.
- Supabase study materials are **not automatically loaded into the AI**. Supporting questions over PDFs requires a separate user-controlled local import / retrieval layer (RAG) and appropriate access safeguards.
- Do not expose your Ollama port publicly. Only allow the origins that need it.
- Ollama/models have their own license terms and hardware requirements.

## FAQ

**Can I use this from my phone?** Not with the current localhost-only design unless Ollama is running on the phone itself, which is uncommon. For remote phone access you would need a carefully secured local AI gateway or VPN with authentication; this website intentionally does not expose one.

**Will the website still work when the computer is off?** The website pages will work because GitHub Pages is online, but the Local AI Assistant cannot generate responses while Ollama is off.

**Is it 100% free?** The browser integration and local Ollama endpoint require no API subscription, but you supply the computer hardware, electricity and internet to initially download the model.

**Is this the same as Firebase Hosting?** No. Firebase Hosting and GitHub Pages serve frontend files; Ollama runs AI on your computer.
