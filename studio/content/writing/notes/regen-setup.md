# Regen setup — key sites & Mac DMG

Use the in-app guide at `/setup` or the HTML twin at `/setup.html`.

## Order of operations
1. `cp .env.example .env.local`
2. Create keys (click through):
   - Higgsfield: https://cloud.higgsfield.ai
   - OpenAI: https://platform.openai.com/api-keys
   - fal.ai: https://fal.ai/dashboard/keys
   - Replicate: https://replicate.com/account/api-tokens
   - Google credentials: https://console.cloud.google.com/apis/credentials
   - Drive API: https://console.cloud.google.com/apis/library/drive.googleapis.com
   - Litiguh folder: https://drive.google.com/drive/folders/1n-qs33OhjlytqqPyoQMluXfhJ7b_EUpX
3. Check readiness in `/connections`
4. Generate: `npm run assets:generate -- --provider=higgsfield`
5. Download Mac DMG from landing / setup → Control-click → Open

## Also useful
- Anthropic: https://console.anthropic.com/settings/keys
- Gemini: https://aistudio.google.com/app/apikey
- OpenRouter: https://openrouter.ai/keys
- Vercel AI Gateway BYOK: https://vercel.com/docs/ai-gateway/byok
- Firecrawl: https://www.firecrawl.dev/app/api-keys
- KDP: https://kdp.amazon.com/en_US/bookshelf
