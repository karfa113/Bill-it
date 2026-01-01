
// Use correct imports as per guidelines
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Expense, BillRecipient } from "../types";

export class GeminiService {
  async generateStylishBillMessage(items: Expense[], recipient: BillRecipient, total: number) {
    const prompt = `Generate a stylish, professional, and friendly billing summary for the following items:
    Recipient: ${recipient.name || 'Valued Customer'} (${recipient.email || recipient.phone})
    Items: ${items.map(i => `${i.name} (x${i.quantity}) - ₹${(i.price * i.quantity).toFixed(2)}`).join(', ')}
    Total: ₹${total.toFixed(2)}
    
    The message should be formatted beautifully for a mobile screen. Include emojis and a polite closing. 
    Use a tone that is premium and modern. Provide the output in a clean textual format suitable for SMS or Email. All currency should be in Indian Rupees (₹).`;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      return response.text || "";
    } catch (error) {
      console.error("Error generating bill message:", error);
      return `Bill Summary\nTotal: ₹${total.toFixed(2)}\nThank you for your business.`;
    }
  }

  async getMonthlySummary(expenses: Expense[]) {
    if (expenses.length === 0) return "No data available for analysis.";

    const prompt = `Analyze these monthly expenses (in Indian Rupees ₹) and provide a 2-sentence summary of spending habits and one helpful tip:
    Expenses: ${JSON.stringify(expenses)}
    Format: Summary: [2 sentences]. Tip: [1 sentence].`;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      return response.text || "Insights currently unavailable.";
    } catch (error) {
      console.error("Error getting summary:", error);
      return "Unable to generate AI insights at this time.";
    }
  }

  async getDetailedAudit(expenses: Expense[], budget: number) {
    if (expenses.length === 0) return null;
    
    const total = expenses.reduce((sum, e) => sum + (e.price * e.quantity), 0);
    const prompt = `Act as a senior financial auditor. Analyze these expenses against a budget of ₹${budget}.
    Data: ${JSON.stringify(expenses)}
    Total Spent: ₹${total}
    
    Provide a detailed financial audit in this exact JSON-like structure (but as text):
    Score: [0-100]
    Status: [Excellent/Fair/Critical]
    Forecast: [Predicted end-of-month total]
    Observation: [One critical observation about the biggest spending category]
    Advice: [One actionable step to save money this month]`;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
      });
      return response.text || "";
    } catch (error) {
      return null;
    }
  }

  /**
   * Generates a high-quality HTML invoice for email clients.
   * Based on the user-provided Epic Games Store template style.
   */
  async generateHtmlInvoice(items: Expense[], recipient: BillRecipient, billId: string) {
    const total = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const prompt = `You are a billing API. Generate a professional HTML email receipt (inline CSS) exactly like an Epic Games receipt.
    
    Style Guide:
    - Theme: Light Mode (Background white, clean gray dividers)
    - Font: Helvetica/Arial
    - Sections: Header (Billing ID, Bill To, Billing Date, Source), Table (Description, Qty, Price), Total.
    - REMOVE "Publisher" and "Discount" columns as per user request.
    - ADD a "Qty" column.
    
    Data:
    - Billing ID: ${billId}
    - Bill To: ${recipient.email || recipient.name || 'Valued Customer'}
    - Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
    - Source: Bill It
    - Items: ${items.map(i => `${i.name} | Qty: x${i.quantity} | Total Price: ₹${(i.price * i.quantity).toFixed(2)}`).join('; ')}
    - Grand Total: ₹${total.toLocaleString('en-IN')} INR
    
    Return ONLY the raw HTML string without markdown code blocks. Use a robust <table> based layout for email compatibility.`;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      return response.text?.replace(/```html/g, '').replace(/```/g, '').trim() || "";
    } catch (error) {
      console.error("HTML Generation Error:", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();
