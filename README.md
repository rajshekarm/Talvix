# Resume Builder Extension

Chrome extension built with Plasmo, React, TypeScript, and Tailwind CSS.

## What it does

- Captures the current job page from the active tab
- Lets you upload a resume file or paste resume text
- Asks Claude to rewrite the resume for the target job
- Generates a downloadable `.docx` file from Claude's structured response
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

- The Claude API key can be kept only in-memory, or optionally stored in `chrome.storage.local`.
- Job extraction is heuristic-based and works best on standard job detail pages such as LinkedIn, Indeed, Greenhouse, Lever, and Ashby-style layouts.
- DOCX export uses a structured JSON response from Claude, so the custom rewrite instructions should stay focused on resume content rather than asking for freeform prose outside the resume schema.
