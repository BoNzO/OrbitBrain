"use client";
import { useState, useEffect } from "react";

const PHRASES = [
  "Il tuo primo pensiero darà vita a un mondo.",
  "Ogni sistema solare inizia con una scintilla.",
  "Cosa ti passa per la mente in questo momento?",
  "I pianeti aspettano di nascere dalle tue parole.",
  "Non serve sapere cosa scrivere. Basta iniziare.",
];

export function RotatingPhrase() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % PHRASES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p
      key={index}
      className="font-body text-brand-500/60 text-sm animate-[fadeIn_1s_ease] transition-opacity"
    >
      {PHRASES[index]}
    </p>
  );
}
