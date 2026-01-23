
import { GoogleGenAI } from "@google/genai";
import { Track, Car, RaceState } from "../types";

export async function getEngineerBriefing(track: Track, car: Car): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a professional F1 Race Engineer. Provide a brief (max 40 words) technical briefing for the driver racing on ${track.name} (${track.type}) with the ${car.name}. Mention one key strategy regarding tires, aerodynamics, or engine management based on the track's difficulty: ${track.difficulty}.`,
    });
    return response.text?.trim() || "Push hard, watch the corners, and keep an eye on the telemetry.";
  } catch (error) {
    console.error("Gemini Briefing Error:", error);
    return "The car is ready. The track is dry. Good luck out there, driver.";
  }
}

export async function getPostRaceCommentary(track: Track, state: RaceState): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const avgSpeed = Math.floor(state.speed / 40);
    const damageLevel = state.damage > 50 ? "significant damage" : state.damage > 10 ? "minor scuffs" : "perfect condition";
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a high-energy F1 sports commentator. The driver just finished ${track.name} in ${state.time.toFixed(2)} seconds with an average speed around ${avgSpeed} km/h. Their car is in ${damageLevel}. Give a one-sentence, punchy commentary on this specific performance.`,
    });
    return response.text?.trim() || `Incredible drive! Crossing the line with a solid performance.`;
  } catch (error) {
    console.error("Gemini Commentary Error:", error);
    return `What a finish! A result to be proud of!`;
  }
}

export async function getStrategicAdvice(track: Track, car: Car, state: RaceState): Promise<string> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const telemetry = {
      totalTime: state.time.toFixed(2),
      finalDamage: state.damage.toFixed(1),
      boostEfficiency: state.turboCharge.toFixed(0),
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze this F1 race telemetry for a technical debrief. 
      Track: ${track.name} (${track.difficulty})
      Car: ${car.name}
      Time: ${telemetry.totalTime}s
      Damage: ${telemetry.finalDamage}%
      Remaining ERS: ${telemetry.boostEfficiency}%
      
      Provide 2-3 short bullet points of strategic advice for the next race. Focus on driving style, upgrade priorities (engine, tires, aero, etc.), or damage management. Keep it technical and helpful.`,
    });
    return response.text?.trim() || "Focus on cleaner lines to avoid chassis damage and utilize ERS more aggressively on the main straights.";
  } catch (error) {
    console.error("Gemini Advice Error:", error);
    return "Maintain consistency in cornering and monitor brake temperatures under heavy load.";
  }
}
