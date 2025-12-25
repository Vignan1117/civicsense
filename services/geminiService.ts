
import { GoogleGenAI, Type } from "@google/genai";
import { ComplaintCategory, Priority } from "../types";

export async function analyzeComplaint(description: string): Promise<{ 
  category: ComplaintCategory; 
  priority: Priority;
  slaHours: number;
  reasoning: string;
  initialResponse: string;
}> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `As an AI Civic Assistant, analyze this infrastructure complaint: "${description}"
    
    Determine:
    1. Category: Roads, Water, Electricity, Sanitation, Public Safety, Parks, or Others.
    2. Priority: CRITICAL (immediate danger/life threat), HIGH (major disruption), MEDIUM (nuisance), LOW (minor/aesthetic).
    3. SLA: Expected resolution time in hours (24, 48, 72, or 168).
    4. Reasoning: Why this priority/category was chosen.
    5. Initial Response: A reassuring message to the citizen.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          priority: { type: Type.STRING },
          slaHours: { type: Type.NUMBER },
          reasoning: { type: Type.STRING },
          initialResponse: { type: Type.STRING },
        },
        required: ["category", "priority", "slaHours", "reasoning", "initialResponse"],
      },
    },
  });

  try {
    const result = JSON.parse(response.text || '{}');
    return {
      category: result.category as ComplaintCategory,
      priority: (result.priority as string).toUpperCase() as Priority,
      slaHours: result.slaHours,
      reasoning: result.reasoning,
      initialResponse: result.initialResponse
    };
  } catch (e) {
    return { 
      category: 'Others', 
      priority: 'MEDIUM', 
      slaHours: 72, 
      reasoning: 'AI failed to categorize',
      initialResponse: 'We have received your report and will investigate shortly.'
    };
  }
}

export async function suggestResolution(description: string, category: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Suggest a professional resolution remark for: ${category} - ${description}`,
  });
  return response.text || "Investigate the site and proceed with standard maintenance protocols.";
}
