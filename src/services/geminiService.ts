export async function generateDevotionalInsight(reference: string, verseText: string): Promise<string> {
  try {
    const res = await fetch('/api/generate-devotional', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, verse: verseText }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.devotional) {
        return data.devotional;
      }
    }
  } catch (err) {
    console.error('Error fetching devotional insight from server:', err);
  }

  // Fallback pure Telugu promise quote
  return `ఈ వాగ్దానము ప్రకారం దేవుడు మీకు సకల మేలులను, ఆశీర్వాదములను అనుగ్రహించును గాక. ఈ రోజు పరిశుద్ధాత్మ దేవుని కృపలో ధైర్యంగా ముందుకు సాగండి.`;
}

export async function generateDevotional(): Promise<string> {
  return "యెహోవా నా కాపరి, నాకు లేమి కలుగదు. ఆయన పచ్చికగల చోట్ల నన్ను పరుండజేయుచున్నాడు, ప్రశాంతమైన జలముల యొద్ద నన్ను నడిపించుచున్నాడు.";
}

export async function askPastorAI(question: string): Promise<string> {
  return "దేవుని కృప మరియు సమాధానము మీకు కలుగును గాక. మన ప్రభువైన యేసుక్రీస్తు తన పరిశుద్ధ వాక్యము ద్వారా మిమ్మల్ని దీవించి నడిపించును గాక.";
}
