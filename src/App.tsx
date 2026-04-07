/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Zap, 
  FileText, 
  Type, 
  Search, 
  Link as LinkIcon, 
  Copy, 
  Check, 
  Globe, 
  Loader2,
  ChevronRight,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { GoogleGenAI } from "@google/genai";
import { cn } from './lib/utils';

// --- Types ---

interface WebsiteConfig {
  url: string;
  topic: string;
}

interface GeneratedContent {
  article: string;
  titles: string[];
  metaDescriptions: string[];
  externalLinks: { title: string; url: string }[];
}

interface SiteResult {
  content: GeneratedContent | null;
  loading: boolean;
  error: string | null;
}

// --- Constants ---

const DEFAULT_SITE: WebsiteConfig = { url: '', topic: 'General' };

// --- Components ---

export default function App() {
  const [site, setSite] = useState<WebsiteConfig>(DEFAULT_SITE);
  const [keyword, setKeyword] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [result, setResult] = useState<SiteResult>({ content: null, loading: false, error: null });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load settings from localStorage
  useEffect(() => {
    const savedSite = localStorage.getItem('content_gen_site');
    if (savedSite) {
      try {
        setSite(JSON.parse(savedSite));
      } catch (e) {
        console.error("Failed to parse saved site", e);
      }
    }
  }, []);

  const saveSettings = () => {
    localStorage.setItem('content_gen_site', JSON.stringify(site));
    setIsSettingsOpen(false);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateContent = async () => {
    if (!keyword.trim()) return;

    setResult({ content: null, loading: true, error: null });

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = "gemini-3-flash-preview";
      
      const prompt = `
        Generate SEO content for a website with the following details:
        Website URL: ${site.url || 'General Website'}
        Topic Context: ${site.topic}
        Target Keyword: ${keyword}

        CRITICAL INSTRUCTIONS:
        1. The "article" MUST be at least 1400-1500 words long. This is a strict requirement.
        2. The article MUST include a "Conclusion" section at the end. The conclusion should be decent (around 150-200 words), summarizing the key points effectively without being overly long.
        3. Provide 3 distinct SEO Title options.
        4. Provide 3 distinct Meta Description options.
        5. Provide 5 high-DA (90+) external links that are DIRECTLY RELEVANT to the keyword "${keyword}". These links should be chosen such that they can be naturally referenced or cited within the conclusion of the article.

        Please provide the output in this structured JSON format:
        {
          "article": "Full markdown article text here...",
          "titles": ["Title 1", "Title 2", "Title 3"],
          "metaDescriptions": ["Meta 1", "Meta 2", "Meta 3"],
          "externalLinks": [{"title": "Site Name", "url": "https://..."}]
        }

        The article should be professional, informative, and optimized for the keyword "${keyword}". Ensure the conclusion feels like a natural wrap-up and incorporates the context of the external links if possible.
      `;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      const data = JSON.parse(response.text || '{}') as GeneratedContent;
      
      setResult({ content: data, loading: false, error: null });
    } catch (err) {
      console.error(`Generation failed:`, err);
      setResult({ content: null, loading: false, error: "Failed to generate content. Please check your connection and try again." });
    }
  };

  const isGenerating = result.loading;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-700">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Zap className="w-6 h-6 text-white fill-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Content<span className="text-indigo-600">Gen</span></h1>
          </div>
          
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600 flex items-center gap-2"
            title="Settings"
          >
            <span className="text-sm font-bold hidden sm:inline">Setup Site</span>
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero / Input Section */}
        <section className="mb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto"
          >
            <h2 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
              SEO Content <span className="text-indigo-600">Generator.</span>
            </h2>
            <p className="text-slate-600 mb-8 text-lg">
              Enter your keyword to generate a 1400+ word article with a conclusion, 3 titles, and 3 meta descriptions.
            </p>

            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex flex-col sm:flex-row gap-3 bg-white p-2 rounded-2xl shadow-xl">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="text" 
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Enter your main keyword..."
                    className="w-full pl-12 pr-4 py-4 rounded-xl border-none focus:ring-0 text-lg font-medium placeholder:text-slate-400"
                  />
                </div>
                <button 
                  onClick={generateContent}
                  disabled={isGenerating || !keyword.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-8 py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 active:scale-95"
                >
                  {isGenerating ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Zap className="w-5 h-5 fill-current" />
                  )}
                  Generate Content
                </button>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Results Section */}
        <div className="space-y-8">
          <AnimatePresence mode="wait">
            {result.loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center text-slate-400 gap-4 py-20"
              >
                <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
                <p className="font-medium animate-pulse">Writing 1400+ words article & SEO data...</p>
              </motion.div>
            ) : result.error ? (
              <motion.div 
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center text-center p-8 py-20"
              >
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
                  <Zap className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h3>
                <p className="text-slate-500 max-w-md">{result.error}</p>
                <button 
                  onClick={generateContent}
                  className="mt-6 text-indigo-600 font-bold hover:underline"
                >
                  Try Again
                </button>
              </motion.div>
            ) : result.content ? (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-10 space-y-12"
              >
                {/* 1. Titles Section */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Type className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-lg font-bold text-slate-800">1. SEO Titles (3 Options)</h3>
                  </div>
                  <div className="space-y-3">
                    {result.content.titles.map((title, idx) => (
                      <div key={idx} className="group relative bg-slate-50 p-4 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800 pr-4">{title}</p>
                        <button 
                          onClick={() => handleCopy(title, `title-${idx}`)}
                          className="p-2 bg-white shadow-sm rounded-lg hover:bg-indigo-50 transition-colors shrink-0"
                        >
                          {copiedId === `title-${idx}` ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 2. Meta Descriptions Section */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Search className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-lg font-bold text-slate-800">2. Meta Descriptions (3 Options)</h3>
                  </div>
                  <div className="space-y-3">
                    {result.content.metaDescriptions.map((desc, idx) => (
                      <div key={idx} className="group relative bg-slate-50 p-4 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all flex items-center justify-between">
                        <p className="text-sm text-slate-600 leading-relaxed pr-4">{desc}</p>
                        <button 
                          onClick={() => handleCopy(desc, `meta-${idx}`)}
                          className="p-2 bg-white shadow-sm rounded-lg hover:bg-indigo-50 transition-colors shrink-0"
                        >
                          {copiedId === `meta-${idx}` ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 3. Article Section */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <h3 className="text-lg font-bold text-slate-800">3. Full Article (1400+ Words)</h3>
                    </div>
                    <button 
                      onClick={() => handleCopy(result.content!.article, 'article')}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100"
                    >
                      {copiedId === 'article' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedId === 'article' ? 'Copied Article' : 'Copy Full Article'}
                    </button>
                  </div>
                  <div className="bg-slate-50 p-6 sm:p-8 rounded-2xl border border-slate-100">
                    <div className="prose prose-slate max-w-none prose-headings:text-slate-900 prose-headings:font-extrabold prose-p:text-slate-600 prose-p:leading-relaxed prose-strong:text-indigo-600">
                      <Markdown>{result.content.article}</Markdown>
                    </div>
                  </div>
                </section>

                {/* 4. External Links Section */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <LinkIcon className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-lg font-bold text-slate-800">4. Keyword-Relevant External Links</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.content.externalLinks.map((link, idx) => (
                      <div key={idx} className="group bg-white p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:shadow-md transition-all flex items-start gap-3">
                        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                          <LinkIcon className="w-5 h-5 text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-slate-800 truncate">{link.title}</p>
                          <p className="text-xs text-slate-400 truncate mb-2">{link.url}</p>
                          <button 
                            onClick={() => handleCopy(link.url, `link-${idx}`)}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                          >
                            {copiedId === `link-${idx}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copiedId === `link-${idx}` ? 'Copied' : 'Copy URL'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            ) : (
              <div className="bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center text-slate-400 text-center py-20">
                <LayoutDashboard className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-lg font-medium">Ready to generate content.</p>
                <p className="text-sm">Enter a keyword and click "Generate Content".</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-xl font-bold text-slate-800">Website Setup</h3>
                </div>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <Zap className="w-5 h-5 text-slate-400 rotate-45" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <p className="text-sm text-slate-500">Configure your website details once to tailor the content.</p>
                
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Website URL</label>
                    <input 
                      type="text" 
                      value={site.url}
                      onChange={(e) => setSite({ ...site, url: e.target.value })}
                      placeholder="example.com"
                      className="w-full px-4 py-2 rounded-xl border-slate-200 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Topic / Niche</label>
                    <input 
                      type="text" 
                      value={site.topic}
                      onChange={(e) => setSite({ ...site, topic: e.target.value })}
                      placeholder="e.g. Tech, Health, Finance"
                      className="w-full px-4 py-2 rounded-xl border-slate-200 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-6 py-2 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={saveSettings}
                  className="px-8 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                >
                  Save Settings
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-200 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-indigo-600 fill-indigo-600" />
            <span className="font-bold text-slate-800">ContentGen</span>
          </div>
          <p className="text-slate-400 text-sm">Built for speed. Optimized for SEO.</p>
        </div>
      </footer>
    </div>
  );
}
