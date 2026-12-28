'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Header } from '@/components/Header';
import { engine } from '@/lib/api';
import { DEFAULT_MODELS, loadSettings } from '@/lib/settings';
import { activeProject, useProject } from '@/lib/useProject';
import {
  BotMessageSquare,
  Send,
  Sparkles,
  User,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  evidence?: string[];
  suggested_actions?: string[];
}

export default function AssistantPage() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiModel, setAiModel] = useState('');

  useEffect(() => {
    const { apiKey, provider, model } = loadSettings();
    if (apiKey) setAiModel(model || DEFAULT_MODELS[provider]);
  }, []);

  const { project, analysis, error } = useProject();
  const [messages, setMessages] = useState<Message[]>([]);

  const example = analysis?.nodes.find((n) => n.layer === 'SERVICE' && n.node_type === 'CLASS') ?? analysis?.nodes[0];
  const exampleName = example?.label.replace(/[<>/()]/g, '').trim();
  const prompts = [
    'How to use it',
    ...(exampleName ? [`What breaks if I change ${exampleName}?`] : []),
    'Show security findings',
    'Show performance findings',
    'Where is test coverage missing?',
  ];

  const greeting: Message = {
    role: 'assistant',
    content: error
      ? `### This project isn't available\n\n${error}`
      : `### Hello! I'm your PreBreak AI Engineering Assistant\n\nAsk me what a change could break in **${project?.name ?? 'your project'}**, or about its security, performance and test findings.`,
    evidence: analysis
      ? [`${analysis.total_components} components and ${analysis.total_dependencies} dependencies in ${analysis.total_files} files`]
      : [],
  };

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: textToSend }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const data = await engine.ask(activeProject().slug, textToSend);
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: data.response,
          evidence: data.grounded_evidence,
          suggested_actions: data.suggested_actions,
        },
      ]);
    } catch (e) {
      setMessages([...newMessages, { role: 'assistant', content: `**I couldn't answer that.** ${(e as Error).message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 pb-16 flex flex-col h-screen">
      <Header
        title="Project-Aware AI Co-Pilot"
        subtitle="Grounded Codebase Intelligence Driven by Deterministic Graph Evidence"
      />

      <div className="p-6 max-w-5xl mx-auto w-full flex-1 flex flex-col min-h-0 space-y-4">
        {/* Step-by-Step Usage & Model Selector Card */}
        <div className="p-4 rounded-xl bg-card border border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <Sparkles className="w-5 h-5 text-accent" />
            </div>
            <div>
              <div className="text-xs font-bold text-primaryText flex items-center gap-2">
                <span>Grounded AI Engine Status:</span>
                <span className="px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/30 font-mono text-[10px] font-bold">
                  READY
                </span>
              </div>
              <p className="text-[11px] text-mutedText mt-0.5">
                Answers are built from your project's dependency graph and findings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Link
              href="/dashboard/settings"
              className="px-3 py-1.5 rounded-lg bg-secondary hover:bg-tertiary border border-border text-xs text-secondaryText hover:text-primaryText font-medium flex items-center gap-1.5 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 text-accent" />
              <span>{aiModel ? `Answers written by ${aiModel}` : 'Connect an AI model'}</span>
            </Link>
          </div>
        </div>

        {/* Step-by-Step Guided Suggestions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-mutedText font-semibold">1-Click Guided Prompts:</span>
          {prompts.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              className="px-3 py-1 rounded-lg bg-card hover:bg-tertiary border border-border text-xs text-secondaryText hover:text-primaryText font-medium transition-all shadow-sm"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Messages Container */}
        <div className="flex-1 overflow-y-auto rounded-xl bg-card border border-border p-6 space-y-6 shadow-sm">
          {[greeting, ...messages].map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3.5 ${
                m.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                  m.role === 'user'
                    ? 'bg-accent text-white'
                    : 'bg-secondary border border-border text-accent'
                }`}
              >
                {m.role === 'user' ? <User className="w-4 h-4" /> : <BotMessageSquare className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-3xl rounded-2xl p-5 text-[14px] leading-relaxed space-y-3 ${
                  m.role === 'user'
                    ? 'bg-accent text-white'
                    : 'bg-secondary border border-border text-primaryText shadow-sm'
                }`}
              >
                {/* Render Rich Formatted Markdown HTML */}
                <div className="prose prose-slate max-w-none text-[14px] leading-relaxed">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ node, ...props }) => <h1 className="text-lg font-bold text-primaryText mt-2 mb-2" {...props} />,
                      h2: ({ node, ...props }) => <h2 className="text-base font-bold text-primaryText mt-2 mb-1.5" {...props} />,
                      h3: ({ node, ...props }) => <h3 className="text-sm font-bold text-primaryText mt-2 mb-1 flex items-center gap-1.5" {...props} />,
                      h4: ({ node, ...props }) => <h4 className="text-xs font-bold text-primaryText uppercase font-mono mt-2 mb-1" {...props} />,
                      p: ({ node, ...props }) => <p className="mb-2 leading-relaxed" {...props} />,
                      ul: ({ node, ...props }) => <ul className="list-disc list-inside space-y-1 my-2" {...props} />,
                      ol: ({ node, ...props }) => <ol className="list-decimal list-inside space-y-1 my-2" {...props} />,
                      li: ({ node, ...props }) => <li className="text-[13.5px] leading-relaxed" {...props} />,
                      pre: ({ children }) => <>{children}</>,
                      code: ({ node, className, children, ...props }: any) => {
                        if (!className && !String(children).includes('\n')) {
                          return (
                            <code className="px-1.5 py-0.5 rounded bg-tertiary font-mono text-[12px] text-accent font-semibold border border-border" {...props}>
                              {children}
                            </code>
                          );
                        }
                        return (
                          <pre className="p-3 my-2 rounded-lg bg-tertiary border border-border font-mono text-xs overflow-x-auto text-primaryText">
                            <code {...props}>{children}</code>
                          </pre>
                        );
                      },
                      strong: ({ node, ...props }) => <strong className="font-bold text-primaryText" {...props} />,
                    }}
                  >
                    {m.content}
                  </ReactMarkdown>
                </div>

                {/* Grounded Evidence Box */}
                {m.evidence && m.evidence.length > 0 && (
                  <div className="pt-3 border-t border-border/80 space-y-1.5 text-xs">
                    <div className="font-mono font-semibold text-secondaryText flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-success" />
                      <span>Grounded AST & Graph Evidence:</span>
                    </div>
                    <ul className="space-y-1 font-mono text-mutedText list-disc list-inside">
                      {m.evidence.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Suggested Action Chips */}
                {m.suggested_actions && m.suggested_actions.length > 0 && (
                  <div className="pt-2 border-t border-border/80 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono text-mutedText font-semibold">Next Steps:</span>
                    {m.suggested_actions.map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(act)}
                        className="px-2.5 py-0.5 rounded-full bg-tertiary hover:bg-card border border-border text-[11px] font-medium text-secondaryText hover:text-primaryText transition-colors"
                      >
                        {act}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-xs text-mutedText font-mono p-3 bg-secondary rounded-xl border border-border">
              <span className="w-2.5 h-2.5 rounded-full bg-accent animate-ping" />
              <span>Traversing AST dependency graph and synthesizing grounded response...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-2.5 rounded-xl bg-card border border-border flex items-center gap-2 shadow-sm">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything about architecture, breaking changes, or refactoring plans..."
            className="flex-1 bg-transparent px-4 py-2 text-xs text-primaryText placeholder-mutedText outline-none font-sans"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-all flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Ask Co-Pilot</span>
          </button>
        </div>
      </div>
    </div>
  );
}
