import axios from 'axios';

const HF_TOKEN = process.env.EXPO_PUBLIC_HF_TOKEN ?? '';

export async function hfTopEmotionLabel(text: string): Promise<string> {
  const url =
    'https://router.huggingface.co/hf-inference/models/j-hartmann/emotion-english-distilroberta-base';

  try {
    if (!HF_TOKEN) {
      return 'neutral';
    }

    const res = await axios.post(
      url,
      { inputs: text },
      {
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const decoded = res.data as Array<Array<{ label: string; score: number }>>;
    const first = decoded[0] ?? [];
    first.sort((a, b) => b.score - a.score);
    return (first[0]?.label ?? 'neutral').toLowerCase();
  } catch (e) {
    console.warn('HF failed', e);
    return 'neutral';
  }
}
