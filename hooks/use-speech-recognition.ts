'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseSpeechRecognitionOptions {
  onResult?: (result: string) => void;
  onEnd?: () => void;
  [key: string]: any;
}

export function useSpeechRecognition(options?: UseSpeechRecognitionOptions) {
  const [text, setText] = useState('');
  const [interim, setInterim] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let fullFinalText = '';
        let interimText = '';

        // Pehle se lekar ab tak ka poora clean transcript rebuild karein
        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            fullFinalText += transcript + ' ';
          } else {
            interimText += transcript;
          }
        }

        const cleanedText = fullFinalText.trim();
        setText(cleanedText);
        setInterim(interimText);

        if (cleanedText && options?.onResult) {
          options.onResult(cleanedText);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (options?.onEnd) options.onEnd();
      };

      recognition.onerror = (err: any) => {
        console.error('Speech recognition error:', err);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setSupported(false);
    }
  }, []);

  const start = useCallback(() => {
    if (recognitionRef.current) {
      try {
        setText('');
        setInterim('');
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.warn('Recognition start failed:', e);
      }
    }
  }, []);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        setIsListening(false);
      } catch (e) {
        console.warn('Recognition stop failed:', e);
      }
    }
  }, []);

  return {
    supported,
    listening: isListening,
    isListening,
    interim,
    text,
    start,
    stop,
    startListening: start,
    stopListening: stop,
  };
}