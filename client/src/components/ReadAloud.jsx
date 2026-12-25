import { useEffect, useState } from 'react';
import { formatLongDate } from '../lib/dates.js';
import { STATUS, statusFor } from '../lib/glucose.js';

function buildSpeech(reports, isToday) {
  const { daily, monthToDate } = reports;
  const when = isToday ? 'Today' : `On ${formatLongDate(reports.date)}`;
  const parts = [`${when}, you have logged ${daily.readings.length} of 4 readings.`];
  for (const r of daily.readings) {
    parts.push(`${r.slotLabel}: ${r.value} milligrams per decilitre, ${STATUS[statusFor(r.slot, r.value)].label}.`);
  }
  if (!daily.empty) parts.push(`Your average for the day is ${Math.round(daily.stats.average)}.`);
  if (!monthToDate.empty) {
    parts.push(`This month so far, your average is ${Math.round(monthToDate.stats.average)}, from ${monthToDate.stats.count} readings.`);
  }
  return parts.join(' ');
}

/** Speaks the day's summary with the browser's built-in voice (helps low-vision and elderly users). */
export function ReadAloud({ reports, isToday }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  if (!supported || !reports) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(buildSpeech(reports, isToday));
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.speak(utterance);
    setSpeaking(true);
  }

  return (
    <button type="button" className="btn btn--glass" onClick={toggle} aria-pressed={speaking}>
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span> {speaking ? 'Stop' : 'Read aloud'}
    </button>
  );
}
