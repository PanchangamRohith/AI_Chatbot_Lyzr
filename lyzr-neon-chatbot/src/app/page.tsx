'use client';

import { useEffect, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Bot, User, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<any[]>([]);
  const [localInput, setLocalInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [agentState, setAgentState] = useState<string>('');
  const [apiKey, setApiKey] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sessionId) {
      setSessionId(crypto.randomUUID());
    }

    // Load API key from localStorage
    const savedApiKey = localStorage.getItem('lyzr_api_key');
    setApiKey(savedApiKey);
  }, []);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [localMessages, agentState]);

  useEffect(() => {
    if (!sessionId) return;

    const ws = new WebSocket(`wss://metrics.studio.lyzr.ai/session/${sessionId}`);

    ws.onopen = () => console.log('Connected to Lyzr Events Stream');

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Lyzr Event:', data);

        if (data.event_type === 'thinking' || data.status === 'in_progress') {
          setAgentState('Reasoning...');
        } else if (data.status === 'completed') {
          setAgentState('');
        }
      } catch (e) {
        console.error('Error parsing WS message', e);
      }
    };

    return () => ws.close();
  }, [sessionId]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    // Check if API key is configured
    if (!apiKey) {
      alert('Lyzr API key is missing in settings');
      return;
    }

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
          sessionId: sessionId,
          lyzrApiKey: apiKey,
        }),
      });

      const data = await response.json();

      // Check for API errors
      if (!response.ok || data.error) {
        alert(data.error || 'An error occurred. Please check your settings and try again.');
        setLocalMessages((prev) => prev.slice(0, -1)); // Remove the failed user message
        setIsSending(false);
        setAgentState('');
        return;
      }

      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId);
      }

      const aiMsg = { role: 'assistant', content: data.content || data.response };
      setLocalMessages((prev) => [...prev, aiMsg]);

    } catch (error) {
      console.error('Failed to send message:', error);
      setLocalMessages((prev) => [...prev, { role: 'assistant', content: 'Connection Error: Could not reach the agent.' }]);
    } finally {
      setIsSending(false);
      setAgentState('');
    }
  }

  return (
    <main className="flex h-full flex-col bg-slate-900 text-slate-100">

      {/* API Key Warning */}
      {!apiKey && (
        <div className="bg-yellow-900/20 border-b border-yellow-700/30 p-4">
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <p className="text-sm text-yellow-200">
              API credentials not configured.{' '}
              <Link href="/settings" className="underline font-medium hover:text-yellow-100">
                Go to Settings
              </Link>{' '}
              to add your Lyzr API key.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-purple-600 to-blue-600 rounded-xl shadow-lg shadow-purple-900/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-400">
              Chat
            </h1>
          </div>
          {sessionId && (
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-full border border-slate-700">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-slate-400 font-mono tracking-tight">Active</span>
            </div>
          )}
        </div>
      </header>

      {/* Chat Container */}
      <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-6 overflow-y-auto">

        {localMessages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-slate-800 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-purple-900/20 border border-slate-700">
              <Bot className="w-10 h-10 text-purple-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-3">How can I help you today?</h2>
            <p className="text-slate-400 max-w-md">
              I'm powered by Lyzr AI with Neon Database. Ask me anything!
            </p>
          </div>
        )}

        {localMessages.map((m, index) => (
          <div
            key={index}
            className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex max-w-[85%] md:max-w-[75%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start gap-4`}>

              {/* Avatar */}
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${m.role === 'user'
                ? 'bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg shadow-blue-500/20'
                : 'bg-gradient-to-br from-purple-600 to-indigo-600 shadow-lg shadow-purple-500/20'
                }`}>
                {m.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
              </div>

              {/* Message Bubble */}
              <div className={`relative px-6 py-4 rounded-2xl shadow-sm leading-7 ${m.role === 'user'
                ? 'bg-blue-600 text-white rounded-tr-sm'
                : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-sm'
                }`}>
                <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-700 max-w-none">
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Agent State Indicator */}
        {(isSending || agentState) && (
          <div className="flex justify-start w-full">
            <div className="flex flex-row items-center gap-4">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Bot className="w-4 h-4 text-slate-500" />
              </div>
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700/50">
                <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                <span className="text-sm text-purple-300 font-medium">{agentState || 'Thinking...'}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-slate-800 bg-slate-900/80 backdrop-blur-lg p-4">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={sendMessage} className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl opacity-20 group-hover:opacity-30 transition-opacity blur"></div>
            <div className="relative flex items-center bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden focus-within:border-slate-600 transition-colors">
              <input
                className="flex-1 bg-transparent p-4 text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-50"
                value={localInput}
                onChange={(e) => setLocalInput(e.target.value)}
                placeholder={!apiKey ? "Configure API key in Settings first..." : "Type a message..."}
                disabled={isSending || !apiKey}
              />
              <button
                type="submit"
                disabled={isSending || !localInput.trim() || !apiKey}
                className="p-3 mr-2 bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50 disabled:hover:bg-slate-800 active:scale-95"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <div className="text-center mt-3">
              <p className="text-xs text-slate-600">
                Powered by Lyzr AI + Neon Database
              </p>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
