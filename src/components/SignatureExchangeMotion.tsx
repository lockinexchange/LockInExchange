'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

/**
 * Signature Exchange Animation — "THE BABBAL MATCH"
 * Two participants connect and exchange a central object across the matching bridge.
 * Automatically becomes static under prefers-reduced-motion.
 */
export function SignatureExchangeMotion() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0B1120] p-7 text-white shadow-xl sm:p-10 bg-editorial-grid">
      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#14B8A6] ring-1 ring-white/15">
            RECIPROCAL MATCHING ENGINE
          </span>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            The Babbal <span className="text-[#FF5733]">Match.</span>
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            You have something. Someone wants it. They have something you need. Our matching engine
            connects compatible listings so you spend less time scrolling and more time exchanging.
          </p>
          <div className="pt-1">
            <Link
              href="/matches"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E64622]"
            >
              Explore Your Potential Matches <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Animated Exchange Visual */}
        <div className="lg:col-span-7">
          <div className="grid items-center gap-4 sm:grid-cols-11">
            <div className="rounded-2xl border border-white/10 bg-[#131C2E]/90 p-5 sm:col-span-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#14B8A6]">
                MEMBER 01 · KATHMANDU
              </span>
              <p className="mt-2 text-xs font-semibold uppercase text-slate-400">Has</p>
              <p className="font-display text-base font-extrabold text-white">Trek Mountain Bike</p>
              <div className="mt-3 border-t border-white/10 pt-2.5">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Wants</p>
                <p className="text-xs font-bold text-[#FF5733]">MacBook / Laptop</p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-4 sm:col-span-3">
              <div className="relative flex h-16 w-full items-center justify-center">
                <div className="h-[2px] w-full bg-gradient-to-r from-[#14B8A6] via-white/30 to-[#FF5733]" />
                <div className="animate-babbal-pass absolute flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF5733] shadow-lg shadow-[#FF5733]/40">
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                </div>
              </div>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#14B8A6]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#14B8A6]">
                <CheckCircle2 className="h-3 w-3" /> DIRECT MATCH
              </span>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#131C2E]/90 p-5 sm:col-span-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF5733]">
                MEMBER 02 · PATAN
              </span>
              <p className="mt-2 text-xs font-semibold uppercase text-slate-400">Has</p>
              <p className="font-display text-base font-extrabold text-white">MacBook Air M1</p>
              <div className="mt-3 border-t border-white/10 pt-2.5">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Wants</p>
                <p className="text-xs font-bold text-[#14B8A6]">Mountain Bicycle</p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-slate-400">
            Matches are suggested based on listing preferences—participants always negotiate and decide.
          </p>
        </div>
      </div>
    </div>
  );
}
