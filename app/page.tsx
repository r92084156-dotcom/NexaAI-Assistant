'use client';

import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, Square, Trash2, Edit3, LogOut, Mail, Lock, Check, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function NexaAssistant() {
  // Auth State
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Chat & App States
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<'STANDING BY' | 'LISTENING' | 'THINKING' | 'SPEAKING'>('STANDING BY');
  const statusRef = useRef('STANDING_BY');
  
  // Audio Control State (Tracks which message index is currently playing)
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  // Edit State
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Load Saved User & Chat History from localStorage
  useEffect(() => {
    const savedEmail = localStorage.getItem('nexa_user_email');
    if (savedEmail) {
      setUserEmail(savedEmail);
      const savedChats = localStorage.getItem(`nexa_chats_${savedEmail}`);
      if (savedChats) {
        setMessages(JSON.parse(savedChats));
      }
    }
  }, []);

  // Save Chat History whenever messages update
  useEffect(() => {
    if (userEmail) {
      localStorage.setItem(`nexa_chats_${userEmail}`, JSON.stringify(messages));
    }
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, userEmail]);

  // Email Validation Regex
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Login / Signup Form Handler
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');

    if (!validateEmail(emailInput)) {
      setEmailError('Please enter a valid email address (e.g., name@gmail.com)');
      return;
    }

    if (passwordInput.length < 6) {
      setEmailError('Password must be at least 6 characters long.');
      return;
    }

    const cleanEmail = emailInput.trim().toLowerCase();
    localStorage.setItem('nexa_user_email', cleanEmail);
    setUserEmail(cleanEmail);
    setEmailInput('');
    setPasswordInput('');

    const savedChats = localStorage.getItem(`nexa_chats_${cleanEmail}`);
    setMessages(savedChats ? JSON.parse(savedChats) : []);
  };

  // Logout Handler
  const handleLogout = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    localStorage.removeItem('nexa_user_email');
    setUserEmail(null);
    setMessages([]);
    setSpeakingIndex(null);
  };

  // Clear Chat History
  const clearChatHistory = () => {
    if (confirm('Are you sure you want to delete all chat history?')) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setMessages([]);
      setSpeakingIndex(null);
      if (userEmail) {
        localStorage.removeItem(`nexa_chats_${userEmail}`);
      }
    }
  };

  // Toggle Text-To-Speech (Start/Stop Audio on Click)
  const toggleSpeakText = (text: string, index: number) => {
    if (!('speechSynthesis' in window)) return;

    // If already speaking this message -> STOP
    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      setStatus('STANDING BY');
      return;
    }

    // Stop any currently playing audio before starting new
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.1;

    utterance.onstart = () => {
      setStatus('SPEAKING');
      setSpeakingIndex(index);
    };

    utterance.onend = () => {
      setStatus('STANDING BY');
      setSpeakingIndex(null);
    };

    utterance.onerror = () => {
      setStatus('STANDING BY');
      setSpeakingIndex(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Continuous Microphone Logic
  const toggleContinuousListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported in this browser. Please use Google Chrome.');
      return;
    }

    if (status === 'LISTENING') {
      if (recognitionRef.current) recognitionRef.current.stop();
      setStatus('STANDING BY');
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => setStatus('LISTENING');

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setInput((prev) => (prev ? prev + ' ' + finalTranscript : finalTranscript));
      }
    };

    recognition.onerror = () => setStatus('STANDING BY');

    recognition.onend = () => {
      if (statusRef.current === 'LISTENING') {
        setTimeout(() => {
          try {
            recognition.start();
          } catch (e) {
            setStatus('STANDING BY');
          }
        }, 150);
      } else {
        setStatus('STANDING BY');
      }
    };

    try {
      recognition.start();
      setStatus('LISTENING');
    } catch (err) {
      setStatus('STANDING BY');
    }
  };
  // Send or Update Message
  const handleSend = async () => {
    if (!input.trim()) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch(e){}
    }
    
    // Cancel speaking if sending a new query
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeakingIndex(null);
    setStatus('THINKING');

    let updatedMessages = [...messages];

    if (editingIndex !== null) {
      updatedMessages[editingIndex].content = input;
      setEditingIndex(null);
    } else {
      updatedMessages.push({ role: 'user', content: input });
    }

    setMessages(updatedMessages);
    setInput('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await res.json();

      if (data.reply) {
        setMessages([...updatedMessages, { role: 'assistant', content: data.reply }]);
        setStatus('STANDING BY');
      } else {
        setStatus('STANDING BY');
      }
    } catch (err) {
      console.error(err);
      setStatus('STANDING BY');
    }
  };

  const handleEditMessage = (index: number, content: string) => {
    setInput(content);
    setEditingIndex(index);
  };

  // --- 1. ChatGPT Style Login UI ---
  if (!userEmail) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white p-4 font-sans">
        <div className="w-full max-w-sm sm:max-w-md bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-md">
          
          <div className="flex justify-center mb-3">
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl">
              <Sparkles className="w-8 h-8 text-cyan-400" />
            </div>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-center text-white">
            {isSignUp ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-xs text-slate-400 text-center mt-1 mb-6">
            Sign in with your email to access Nexa AI Assistant
          </p>

          <form onSubmit={handleAuth} className="space-y-4">
            {emailError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                {emailError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email address</label>
              <div className="flex items-center bg-slate-950 border border-slate-800 focus-within:border-cyan-500 rounded-xl px-3 py-2.5 transition-all">
                <Mail size={18} className="text-slate-500 mr-2.5" />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-transparent border-none outline-none text-white text-sm placeholder-slate-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="flex items-center bg-slate-950 border border-slate-800 focus-within:border-cyan-500 rounded-xl px-3 py-2.5 transition-all">
                <Lock size={18} className="text-slate-500 mr-2.5" />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent border-none outline-none text-white text-sm placeholder-slate-600"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-all shadow-lg text-sm mt-2"
            >
              {isSignUp ? 'Continue' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              onClick={() => { setIsSignUp(!isSignUp); setEmailError(''); }}
              className="text-cyan-400 hover:underline font-semibold ml-1"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- 2. Main Responsive Nexa UI ---
  return (
    <div className="flex flex-col items-center justify-between min-h-screen bg-slate-950 text-white p-3 sm:p-4 font-sans relative overflow-hidden">
      
      {/* Top Responsive Header */}
      <div className="w-full max-w-2xl flex justify-between items-center py-3 border-b border-slate-800/80 z-10 gap-2">
        <div className="flex items-center gap-2 truncate">
          <h1 className="text-lg sm:text-xl font-bold tracking-wider text-cyan-400 shrink-0">NEXA AI</h1>
          <span className="text-[10px] sm:text-xs bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full text-slate-400 truncate max-w-[140px] sm:max-w-[200px]">
            {userEmail}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={clearChatHistory}
            title="Clear Chat History"
            className="p-2 rounded-full bg-slate-900 hover:bg-red-950/60 border border-slate-800 hover:border-red-800/50 text-slate-400 hover:text-red-400 transition-all"
          >
            <Trash2 size={16} />
          </button>

          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-all"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Glowing Orb Animation */}
      <div className="flex flex-col items-center justify-center my-auto z-10 my-3 sm:my-5">
        <div className="relative flex items-center justify-center">
          <motion.div
            animate={{
              scale: status === 'SPEAKING' ? [1, 1.25, 1] : status === 'LISTENING' ? [1, 1.2, 1] : status === 'THINKING' ? [0.9, 1.1, 0.9] : [1, 1.05, 1],
              opacity: status === 'THINKING' ? [0.5, 0.9, 0.5] : [0.7, 1, 0.7],
            }}
            transition={{ repeat: Infinity, duration: status === 'SPEAKING' ? 0.8 : 2 }}
            className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full blur-2xl absolute ${
              status === 'LISTENING' ? 'bg-red-500' :
              status === 'THINKING' ? 'bg-amber-500' :
              status === 'SPEAKING' ? 'bg-emerald-500' : 'bg-cyan-500'
            }`}
          />
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center shadow-2xl z-10">
            <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase text-center px-2">
              {status}
            </span>
          </div>
        </div>
      </div>

      {/* Responsive Chat History Container */}
      <div className="w-full max-w-2xl h-[42vh] sm:h-64 overflow-y-auto mb-2 space-y-3 px-1 sm:px-2 text-xs sm:text-sm z-10 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="text-center text-slate-600 my-auto pt-12 text-xs">
            Start talking to Nexa by typing or activating continuous voice mic!
          </div>
        ) : (
          messages.map((msg, index) => (
            <div key={index} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[88%] sm:max-w-[80%] p-3 rounded-2xl relative group ${
                msg.role === 'user' ? 'bg-cyan-600 text-white rounded-br-none' : 'bg-slate-900 border border-slate-800/80 text-slate-200 rounded-bl-none'
              }`}>
                {msg.content}

                {/* Speaker Toggle Button (Start / Stop) */}
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => toggleSpeakText(msg.content, index)}
                    className={`absolute -bottom-3 right-2 p-1.5 rounded-full border shadow transition-all ${
                      speakingIndex === index 
                        ? 'bg-red-500 text-white border-red-400 animate-pulse' 
                        : 'bg-slate-800 text-cyan-400 border-slate-700 hover:bg-slate-700'
                    }`}
                    title={speakingIndex === index ? "Stop Speaking" : "Play Audio"}
                  >
                    {speakingIndex === index ? <Square size={12} className="fill-current" /> : <Volume2 size={12} />}
                  </button>
                )}

                {/* Edit Message Option for User */}
                {msg.role === 'user' && (
                  <button
                    onClick={() => handleEditMessage(index, msg.content)}
                    className="absolute -top-2.5 -left-3 p-1 bg-slate-800 border border-slate-700 rounded-full text-slate-300 hover:text-cyan-400 shadow opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    title="Edit Message"
                  >
                    <Edit3 size={11} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Bar & Footer Disclaimer */}
      <div className="w-full max-w-2xl z-10">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-2 rounded-full backdrop-blur-md shadow-xl">
          
          {/* Continuous Mic Button */}
          <button
            onClick={toggleContinuousListening}
            title="Continuous Mic (Stays active until you send)"
            className={`p-2.5 sm:p-3 rounded-full transition-all shrink-0 ${
              status === 'LISTENING' ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-cyan-400'
            }`}
          >
            {status === 'LISTENING' ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={editingIndex !== null ? "Edit message... Press Enter" : "Type or speak continuously..."}
            className="flex-1 bg-transparent border-none outline-none text-white px-2 text-xs sm:text-sm placeholder-slate-500"
          />

          <button
            onClick={handleSend}
            className={`p-2.5 sm:p-3 font-bold rounded-full transition-all shrink-0 ${
              editingIndex !== null ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
            title={editingIndex !== null ? "Update" : "Send"}
          >
            {editingIndex !== null ? <Check size={18} /> : <Send size={18} />}
          </button>
        </div>

        {/* AI Disclaimer */}
        <p className="text-[10px] sm:text-xs text-slate-500 text-center mt-2 px-2 tracking-wide">
          Nexa is an AI and can make mistakes. Verify important info.
        </p>
      </div>

    </div>
  );
}