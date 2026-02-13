'use client';

import { useState, useEffect } from 'react';
import { Save, Eye, EyeOff, Key } from 'lucide-react';

export default function SettingsPage() {
    const [apiKey, setApiKey] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const savedApiKey = localStorage.getItem('lyzr_api_key');
        if (savedApiKey) setApiKey(savedApiKey);
    }, []);

    const handleSave = () => {
        if (!apiKey.trim()) {
            alert('Please enter your API key');
            return;
        }

        localStorage.setItem('lyzr_api_key', apiKey);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <div className="h-full bg-slate-900 flex items-center justify-center p-6">
            <div className="w-full max-w-md">
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700/50 p-8 shadow-2xl">

                    {/* Header */}
                    <div className="flex items-center gap-4 mb-8">
                        <div className="p-3 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl shadow-lg shadow-purple-900/30">
                            <Key className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">API Settings</h1>
                            <p className="text-slate-400 text-sm">Configure your Lyzr API key</p>
                        </div>
                    </div>

                    {/* API Key Input */}
                    <div className="space-y-3 mb-6">
                        <label className="block text-sm font-semibold text-slate-300">
                            Lyzr API Key
                        </label>
                        <div className="relative">
                            <input
                                type={showApiKey ? "text" : "password"}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder="sk-..."
                                className="w-full px-4 py-3.5 pr-20 bg-slate-900/70 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                {apiKey && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setApiKey('');
                                            localStorage.removeItem('lyzr_api_key');
                                        }}
                                        className="p-1.5 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-slate-800"
                                        title="Clear API Key"
                                    >
                                        <span className="sr-only">Clear</span>
                                        ×
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="p-1.5 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-slate-800"
                                >
                                    {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500">
                            Your key is stored locally. If you see a default key, please clear it.
                        </p>
                    </div>

                    {/* Save Button */}
                    <button
                        onClick={handleSave}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl transition-all font-semibold shadow-lg shadow-purple-900/30 hover:shadow-purple-900/50"
                    >
                        <Save className="w-5 h-5" />
                        Save Configuration
                    </button>

                    {saved && (
                        <div className="mt-4 p-3 bg-green-900/20 border border-green-700/30 rounded-xl">
                            <p className="text-green-400 text-sm font-medium text-center">
                                ✓ Settings saved successfully
                            </p>
                        </div>
                    )}

                    {/* Help Section */}
                    <div className="mt-8 pt-6 border-t border-slate-700/50">
                        <p className="text-xs text-slate-400 mb-3 font-medium">Need help?</p>
                        <a
                            href="https://studio.lyzr.ai"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-purple-400 hover:text-purple-300 transition-colors inline-flex items-center gap-1"
                        >
                            Get your API key from Lyzr Studio →
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
