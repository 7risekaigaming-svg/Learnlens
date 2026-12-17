export async function aiDraft(lesson) {
  const fallback = { source: 'Local AI · guided draft', text: lesson.tip + ' ' + lesson.example };
  if (!process.env.MODEL) return fallback;
  try {
    const { BedrockRuntimeClient, ConverseCommand } = await import('@aws-sdk/client-bedrock-runtime');
    const r = await new BedrockRuntimeClient({}).send(
      new ConverseCommand({
        modelId: process.env.MODEL,
        inferenceConfig: { maxTokens: 150 },
        messages: [
          {
            role: 'user',
            content: [
              {
                text:
                  'Give a learner two short sentences of advice and one fresh example. No grades. Topic: ' +
                  lesson.title +
                  '. ' +
                  lesson.tip +
                  ' ' +
                  lesson.example,
              },
            ],
          },
        ],
      }),
      { abortSignal: AbortSignal.timeout(8000) },
    );
    const text = r.output?.message?.content?.[0]?.text;
    if (text?.trim()) return { source: 'Amazon Bedrock · review before sending', text: text.trim() };
  } catch {}
  return fallback;
}
