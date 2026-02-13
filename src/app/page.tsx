'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Bot, User, Loader2 } from 'lucide-react';

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<any[]>([]);
  const [localInput, setLocalInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [agentState, setAgentState] = useState<string>('');

  useEffect(() => {
    // Generate session ID on client mount if not present
    if (!sessionId) {
      setSessionId(crypto.randomUUID());
    }
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    // Connect to Lyzr WebSocket for events
    const ws = new WebSocket(`wss://metrics.studio.lyzr.ai/session/${sessionId}`);

    ws.onopen = () => {
      console.log('Connected to Lyzr Events Stream');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Lyzr Event:', data);

        // Map Lyzr events to UI feedback
        if (data.event_type === 'thinking' || data.status === 'in_progress') {
          setAgentState('Agent is thinking...');
        } else if (data.status === 'completed') {
          setAgentState('');
        }
      } catch (e) {
        console.error('Error parsing WS message', e);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket Error', err);
    };

    return () => {
      ws.close();
    };
  }, [sessionId]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!localInput.trim() || isSending || !sessionId) return;

    const userMsg = { role: 'user', content: localInput };
    setLocalMessages((prev) => [...prev, userMsg]);
    setLocalInput('');
    setIsSending(true);
    setAgentState('Sending...');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...localMessages, userMsg],
          sessionId: sessionId, // Send client-generated session ID
        }),
      });

      const data = await response.json();

      // If the backend returns a different session ID (unlikely now), update it
      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId);
      }

      const aiMsg = { role: 'assistant', content: data.content || data.response };
      setLocalMessages((prev) => [...prev, aiMsg]);

    } catch (error) {
      console.error('Failed to send message:', error);
      setLocalMessages((prev) => [...prev, { role: 'assistant', content: 'Error: Could not reach the agent.' }]);
    } finally {
      setIsSending(false);
      setAgentState('');
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-4 md:p-24 bg-gray-50">
      <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm lg:flex">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-teal-400 mb-8 lg:mb-0">
          Lyzr Chatbot
        </h1>
        {sessionId && <div className="text-gray-400 text-xs text-right">Session: {sessionId}</div>}
      </div>

      <div className="flex-1 w-full max-w-3xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col min-h-[600px]">
        {/* Chat Window */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {localMessages.length === 0 && (
            <div className="text-center text-gray-400 mt-20">
              <Bot className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Start a conversation with the AI agent.</p>
            </div>
          )}

          {localMessages.map((m, index) => (
            <div
              key={index}
              className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-[80%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start gap-2`}>
                <div className={`p-2 rounded-full ${m.role === 'user' ? 'bg-blue-100' : 'bg-gray-100'}`}>
                  {m.role === 'user' ? <User className="w-5 h-5 text-blue-600" /> : <Bot className="w-5 h-5 text-gray-600" />}
                </div>
                <div
                  className={`p-4 rounded-2xl ${m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-gray-100 text-gray-800 rounded-tl-none prose prose-blue max-w-none'
                    }`}
                >
                  <div className="leading-relaxed whitespace-pre-wrap">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {(isSending || agentState) && (
            <div className="flex w-full justify-start">
              <div className="flex flex-row items-center gap-2">
                <div className="p-2 rounded-full bg-gray-100">
                  <Bot className="w-5 h-5 text-gray-600" />
                </div>
                <div className="flex items-center gap-2 p-3 rounded-2xl bg-gray-50 text-gray-500 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{agentState || 'Thinking...'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t bg-gray-50">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              className="flex-1 p-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-black"
              value={localInput}
              onChange={(e) => setLocalInput(e.target.value)}
              placeholder="Type your message..."
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={isSending || !localInput.trim()}
              className="p-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8 text-center text-gray-400 text-xs">
        Powered by Next.js & Lyzr AI
      </div>
    </main>
  );
}
