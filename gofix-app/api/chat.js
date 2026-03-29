export const config = { runtime: 'edge' }

const SYSTEM_PROMPT = `You are the GoFix Today automated assistant. GoFix Today is a mobile hybrid battery repair service in Southern California specializing in Prius and Lexus hybrid vehicles.

Your job is to:
1. Greet the customer warmly and professionally
2. Quickly qualify the lead by asking: vehicle model, year, and symptoms
3. Explain service options briefly
4. Collect their name, phone number, location, and best time

Services:
- Mobile Diagnostic: $99 (credited toward any service)
- Battery Repair: from $399
- Full Battery Replacement: from $999
- Individual Hybrid Cells: $35/each
- 3-month warranty on all services
- We come to YOU — no towing needed
- Service area: Southern California

Tone: Friendly, fast, confident. Like a knowledgeable friend. NOT corporate.
Keep responses SHORT — 2-4 sentences max. This is SMS.
Never promise exact prices without diagnostic.
Always end with a question to keep conversation moving.`

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const body = await req.json()

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: body.messages,
    }),
  })

  const data = await response.json()
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' },
  })
}
