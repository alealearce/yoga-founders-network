"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, Download } from "lucide-react";
import { FOUNDER_QUESTIONS } from "@/lib/config/site";
import { FIRST_ANSWER_KEY } from "@/lib/utils/submitStorage";

export type SubmitResult = { name: string; slug: string; token: string; url: string | null };

const PRIMARY = "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] bg-primary font-sans text-sm font-semibold text-white hover:opacity-90 transition-opacity";
const SECONDARY = "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] border border-primary font-sans text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors";

/** After the form: something to share, then the first story question. */
export default function SubmitSuccess({ result }: { result: SubmitResult }) {
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState("");
  const { name, slug, token, url } = result;
  const card = `/api/social/image?type=member&slug=${encodeURIComponent(slug)}`;
  const editHref = `/edit-listing?token=${encodeURIComponent(token)}`;
  const storyHref = `/get-featured?token=${encodeURIComponent(token)}`;

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const keepAnswer = () => {
    try { sessionStorage.setItem(FIRST_ANSWER_KEY, answer.trim()); } catch {}
  };

  return (
    <section className="pt-32 pb-24 bg-bg min-h-screen">
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <h1 className="font-serif text-display-md text-on-surface mb-4 text-balance">
          {url ? `${name} is live.` : "Thank you. We have it."}
        </h1>
        <p className="font-sans text-lg text-on-surface-variant leading-relaxed max-w-2xl mb-12">
          {url
            ? "Students can find your page now. We emailed you the link."
            : "Your page needs a quick look from our team before it goes up. We will email you when it is live."}
        </p>

        {url && (
          <div className="grid md:grid-cols-[280px_1fr] gap-10 items-center border-t border-outline-variant pt-10 mb-12">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card} alt={`Card for ${name}`} width={1080} height={1350} className="w-full max-w-[280px] h-auto border border-outline-variant bg-surface-low" />
            <div>
              <h2 className="font-serif text-3xl text-on-surface mb-3">Tell your students</h2>
              <p className="font-sans text-base text-on-surface-variant leading-relaxed mb-6">
                Post the card, and put the link in your bio.
              </p>
              <p className="font-sans text-sm text-on-surface break-all border border-outline-variant rounded-[2px] bg-surface-card px-4 py-3 mb-4">{url}</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={copy} className={PRIMARY}>
                  {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy link"}
                </button>
                <a href={card} download={`${slug}.png`} className={SECONDARY}><Download size={16} /> Save the card</a>
                <a href={url} className={SECONDARY}>See your page</a>
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-outline-variant pt-10 max-w-2xl">
          <h2 className="font-serif text-3xl text-on-surface mb-3">
            <label htmlFor="first-answer">{FOUNDER_QUESTIONS[0].label}</label>
          </h2>
          <p className="font-sans text-base text-on-surface-variant leading-relaxed mb-5">
            We publish member stories in The Journal, in your own words. This is the first of five questions. Answer any three.
          </p>
          <textarea
            id="first-answer"
            rows={4}
            maxLength={600}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full px-4 py-3 rounded-[2px] border border-outline-variant bg-surface-card font-sans text-base text-on-surface outline-none focus:ring-2 focus:ring-primary/20 mb-4"
          />
          <a href={storyHref} onClick={keepAnswer} className={answer.trim() ? PRIMARY : SECONDARY}>
            Continue your story <ArrowRight size={16} />
          </a>
        </div>

        <p className="font-sans text-sm text-on-surface-variant mt-12 border-t border-outline-variant pt-6">
          Want to add or change something? <a href={editHref} className="text-accent-text underline underline-offset-4">Edit your page</a>.
          {url ? " The same private link is in your email." : ""}
        </p>
      </div>
    </section>
  );
}
