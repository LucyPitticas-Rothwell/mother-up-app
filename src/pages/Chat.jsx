
import React, { useState, useRef, useEffect } from "react";
import { InvokeLLM } from "@/integrations/Core";
import { User } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, Loader2 } from "lucide-react";

export default function Chat() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "I'm your AI coach. Ask me anything about your postnatal health journey.",
      isBot: true,
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    User.me().then(setUser).catch(console.error);
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const generatePersonalizedPrompt = (userMessage) => {
    let context = `You are a friendly, direct, and empowering AI assistant for new mothers. Your tone is like a cool, knowledgeable coach. Avoid overly soft language. Provide safe, evidence-based advice. User's message: "${userMessage}"\n\n`;

    if (user) {
      context += `User context: Born on ${user.baby_birth_date}, delivery: ${user.delivery_type}, goals: ${user.health_goals?.join(', ') || 'none'}.\n\n`;
    }

    context += `Please provide a helpful, supportive response. Keep it concise.`;
    return context;
  };

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage = { id: Date.now(), text: inputText, isBot: false };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputText;
    setInputText("");
    setIsLoading(true);

    try {
      const prompt = generatePersonalizedPrompt(currentInput);
      const response = await InvokeLLM({ prompt });
      const botMessage = { id: Date.now() + 1, text: response, isBot: true };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Error getting AI response:", error);
      const errorMessage = { id: Date.now() + 1, text: "Sorry, I'm having trouble responding right now. Try again in a moment.", isBot: true };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 top-0 bottom-16 bg-white flex flex-col">
      <header className="p-4 border-b bg-white flex-shrink-0 z-10">
        <h1 className="text-xl font-bold text-center">AI Coach</h1>
      </header>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex items-end gap-2 ${message.isBot ? 'justify-start' : 'justify-end'}`}>
            {message.isBot && <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0"><Bot className="w-5 h-5 text-gray-600" /></div>}
            <div className={`max-w-[80%] p-3 rounded-2xl ${
                message.isBot ? 'bg-gray-200 text-gray-900' : 'bg-slate-800 text-white'
              }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex items-end gap-2 justify-start">
               <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0"><Bot className="w-5 h-5 text-gray-600" /></div>
               <div className="p-3 bg-gray-200 rounded-2xl"><Loader2 className="animate-spin w-5 h-5 text-gray-600" /></div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t flex-shrink-0">
        <form onSubmit={(e) => {e.preventDefault(); sendMessage();}} className="flex gap-2">
          <Input value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Ask a question..." disabled={isLoading} />
          <Button type="submit" disabled={!inputText.trim() || isLoading} className="bg-primary-magenta"><Send className="w-4 h-4" /></Button>
        </form>
      </div>
    </div>
  );
}
