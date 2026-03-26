# Resume Builder Extension

Chrome extension built with Plasmo, React, TypeScript, and Tailwind CSS.

## What it does

- Captures the current job page from the active tab
- Lets you upload a resume file or paste resume text
- Lets you switch between Claude, OpenAI, and Gemini
- Opens the full workflow in a persistent Chrome side panel
- Supports two workflows:
- `Automatic`: one-step tailored resume rewrite
- `Controlled`: analyze the job and candidate first, let a human guide the plan, then generate the final resume
- Asks the selected provider to analyze and/or rewrite the resume for the target job
- Generates a downloadable `.docx` file from the structured response
- Displays the structured JSON payload inside the extension popup

## Supported resume formats

- PDF
- TXT
- Markdown

## Local setup

1. Install dependencies:

   ```powershell
   npm.cmd install
   ```

2. Start the extension in development mode:

   ```powershell
   npm.cmd run dev
   ```

3. Load the generated extension in Chrome from the `.plasmo/chrome-mv3-dev` folder.

## Notes

- The active provider API key can be kept only in-memory, or optionally stored in `chrome.storage.local`.
- The popup is now just a launcher; the main experience lives in the side panel so your workflow survives popup closure.
- Job extraction is heuristic-based and works best on standard job detail pages such as LinkedIn, Indeed, Greenhouse, Lever, and Ashby-style layouts.
- DOCX export uses a structured JSON response from the selected model, so the custom rewrite instructions should stay focused on resume content rather than asking for freeform prose outside the resume schema.
- In controlled mode, the extension first asks the model to understand the job, understand the candidate, and produce a match plan before the final rewrite step.
