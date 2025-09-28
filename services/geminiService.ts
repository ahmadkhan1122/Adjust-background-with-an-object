import { GoogleGenAI, Modality } from "@google/genai";

interface ImageData {
  data: string;
  mimeType: string;
}

type Quality = 'Standard' | 'High' | 'Ultra';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const BASE_PROMPT = `Act as an expert photo editor. Your task is to create a photorealistic composite image from the two provided images. The first image contains a subject object, and the second is the background scene.

Isolate the subject from the first image and seamlessly blend it into the second image. The final result must be a single, cohesive photograph.

Crucially, ensure the subject's lighting, shadows, scale, and perspective perfectly match the background. To complete the effect, apply a dramatic and vivid HDR (High Dynamic Range) effect to the entire final scene, enhancing detail and texture.

Output *only* the resulting image, with no text or explanation.`;

const getPromptForQuality = (quality: Quality): string => {
  switch (quality) {
    case 'High':
      return `${BASE_PROMPT}\n\nQuality Instructions: Focus on achieving hyper-realism. Pay special attention to soft, diffused shadows and ensure the color temperature of the subject is perfectly harmonized with the ambient light of the background.`;
    case 'Ultra':
      return `${BASE_PROMPT}\n\nQuality Instructions: Produce a masterpiece of the highest possible fidelity, indistinguishable from a professional photograph. Meticulously craft every detail, including contact shadows, ambient occlusion, and accurate specular reflections on the subject based on the scene's light sources. The textural and color integration must be flawless.`;
    case 'Standard':
    default:
      return BASE_PROMPT;
  }
};


export async function generateBlendedImage(
  objectImage: ImageData, 
  backgroundImage: ImageData,
  quality: Quality
): Promise<string | null> {
  try {
    const prompt = getPromptForQuality(quality);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: objectImage.data,
              mimeType: objectImage.mimeType,
            },
          },
          {
            inlineData: {
              data: backgroundImage.data,
              mimeType: backgroundImage.mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    if (response.candidates && response.candidates.length > 0) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType = part.inlineData.mimeType;
          return `data:${mimeType};base64,${base64ImageBytes}`;
        }
      }
    }
    
    return null; // No image part found

  } catch (error) {
    console.error('Error calling Gemini API:', error);
    throw new Error('The AI failed to blend the images. This can happen with complex scenes or certain image types. Please try different images, adjust your framing, or try again later.');
  }
}
