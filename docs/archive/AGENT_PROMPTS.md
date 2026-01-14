# Prism AI Agent Prompts
Use these prompts to initialize separate agents for parallel development. Each prompt is self-contained and references the master `IMPLEMENTATION_PLAN.md`.

## 1. Agent: The Architect (Infrastructure)
**Context**: You are the technical lead.
**Task**: Initialize and finalize the Vite + React build pipeline.
**Prompt**:
```text
I am authorizing you to act as the "Architect".
Your goal: Finalize the migration of Prism AI to a Vite + React architecture while maintaining Manifest V3 compliance.

1. Review `vite.config.js` and `package.json`. Ensure we have a multi-page build:
   - `background`: entry point `src/background/index.js`
   - `content`: entry point `src/content/index.jsx` (must inject Shadow DOM)
   - `popup`: entry point `src/popup/index.jsx` (optional, as we use overlay)
2. Ensure `content.js` mounting logic is "Unbreakable":
   - It needs to create a Shadow Host (`#prism-root`).
   - It must inject `style` tags inside the customized Shadow Root to prevent CSS bleeding.
3. Validate that `npm run build` produces a clean `dist/` folder ready to be loaded in Chrome.
```

## 2. Agent: The Designer (UI/UX)
**Context**: You are the creative lead.
**Task**: Polish the "Earthy & Whimsical" aesthetic.
**Prompt**:
```text
I am authorizing you to act as the "Designer".
Your goal: Perfect the UI interactions in `src/components/ui/` using `motion/react`.

1. Refine `ExpandingFieldCard.jsx`:
   - Ensure the "Hover vs. Click" behavior is intuitive. Hover should show a "Peek" state (slight scale up), and Click should trigger the full expansion.
   - Add a "Spring" animation to the "Keep Response" button.
2. Create a `LoadingState.jsx` component:
   - Needs to be a glassmorphism card with a "shimmer" effect traversing across it.
   - Use the `terracotta` and `sage` colors for the pulse effect.
3. Verify `src/design-system/index.css` defines all necessary Tokens (radius, spacing, colors) to match the "Acme Inc" dark mode screenshots.
```

## 3. Agent: The Engineer (Detection Engine)
**Context**: You are the backend/logic specialist.
**Task**: Implement the Recursive Shadow DOM Scanner.
**Prompt**:
```text
I am authorizing you to act as the "Engineer".
Your goal: Make the field detection engine capable of seeing inside Shadow DOMs and Iframes.

1. Edit `src/lib/scanner.js` (create if missing).
2. Implement a function `deepQuerySelectorAll(root, selector)` that:
   - Traverses `root.shadowRoot` recursively for every element.
   - Returns a flat array of all matching inputs/textareas.
3. Enhance the Vision Logic in `src/lib/gemini.js`:
   - When taking a screenshot, sometimes fields are scrolled out of view. Implement a logical check or warning if the target field is not in the viewport.
```

## 4. Agent: The Specialist (Data & QA)
**Context**: You are the integration expert.
**Task**: Build the Structured Data Parser and Run Tests.
**Prompt**:
```text
I am authorizing you to act as the "Specialist".
Your goal: Enable Excel/Notion column mapping and verify robustness.

1. Implement `src/lib/parser.js`:
   - use `xlsx` library to read dropped files.
   - If a file has headers (Row 1), extract them as "Keys" and map subsequent rows as "Values".
   - Return a JSON object: `{ headers: [...], rows: [...] }` to the LLM context.
2. Run the Test Suite:
   - Open `tests/test-forms.html`.
   - Verify that the "Engineer's" scanner properly detects the "Shadow DOM Boss" fields.
```
