export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    const lastUserMessage = messages[messages.length - 1]?.content || '';

    let searchContext = '';

    // 1. Live Web Search
    if (process.env.TAVILY_API_KEY) {
      try {
        const searchRes = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: process.env.TAVILY_API_KEY,
            query: lastUserMessage,
            search_depth: 'basic',
            max_results: 3,
          }),
        });
        const searchData = await searchRes.json();
        if (searchData.results) {
          searchContext = searchData.results.map((r: any) => `${r.title}: ${r.content}`).join('\n');
        }
      } catch (e) {
        console.log('Real-time search skipped');
      }
    }

    // 2. Creator attribution prompt (Rohit)
    const systemPrompt = {
      role: 'system',
      content: `You are Nexa, an advanced Voice AI Assistant created and developed by Rohit. 
      If anyone asks who created, built, or made you, state professionally that you were designed and created by Rohit. 
      Be concise, intelligent, polite, and direct in your responses.
      ${searchContext ? `Real-Time Live Web Information:\n${searchContext}` : ''}`,
    };

    // 3. Groq LLM Request
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [systemPrompt, ...messages],
      }),
    });

    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      return new Response(JSON.stringify({ error: data?.error?.message || 'API Error' }), { status: 500 });
    }

    const reply = data.choices?.[0]?.message?.content || 'No response generated.';
    return new Response(JSON.stringify({ reply }), { status: 200 });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message }), { status: 500 });
  }
}