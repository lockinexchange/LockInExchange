'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeftRight,
  CheckCircle2,
  Lock,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ExchangeProposal, Listing } from '@/lib/types';
import { useAuth } from '@/components/AuthContext';

interface ChatMsg {
  id: string;
  senderId: string;
  senderName: string;
  messageType: string;
  body: string;
  createdAt: string;
}

function ExchangeHubContent() {
  const { user, authReady, openAuthModal } = useAuth();
  const searchParams = useSearchParams();
  const targetId = searchParams.get('target') || 'lst-1';

  const activeUserId = user?.id || '';
  const activeUserName = user?.displayName || '';

  const [targetListing, setTargetListing] = useState<Listing | null>(null);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const [customOfferTitle, setCustomOfferTitle] = useState('');
  const [proposalMsg, setProposalMsg] = useState('');
  const [proposals, setProposals] = useState<ExchangeProposal[]>([]);

  // Chat & SHARE MY INFO state
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatText, setChatText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePhone, setSharePhone] = useState(true);
  const [shareEmail, setShareEmail] = useState(false);
  const [otherInfo, setOtherInfo] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadAll() {
    if (!user) return;
    const [lstRes, propRes, chatRes] = await Promise.all([
      fetch('/api/listings').then((r) => r.json()),
      fetch('/api/proposals').then((r) => r.json()),
      fetch('/api/chat?conversationId=conv-demo').then((r) => r.json()),
    ]);
    const allListings: Listing[] = lstRes.listings || [];
    setTargetListing(allListings.find((l) => l.id === targetId) || allListings[0] || null);
    setMyListings(allListings.filter((l) => l.ownerId === user.id));
    setProposals(propRes.proposals || []);
    setMessages(chatRes.messages || []);
  }

  useEffect(() => {
    if (user) {
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetId, user]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        Loading Exchange Hub...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Sign In to Access Exchange Hub</h1>
          <p className="text-xs text-slate-600">
            Sending cashless EX Proposals, confirming completions for ExP, and in-app chat require an
            authenticated Babbal Exchange account.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal({ mode: 'signin', redirectTo: '/exchange' })}
            className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  async function submitProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!targetListing) return;
    setFeedback(null);
    const res = await fetch('/api/proposals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetListingId: targetListing.id,
        proposerId: activeUserId,
        proposerName: activeUserName,
        offeredListingIds: selectedOfferIds,
        customOfferTitle: customOfferTitle || undefined,
        message: proposalMsg,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback('EX Proposal sent! Notification dispatched.');
      setCustomOfferTitle('');
      setProposalMsg('');
      loadAll();
    } else {
      setFeedback(data.error);
    }
  }

  async function handleProposalAction(
    proposalId: string,
    action: 'accept' | 'reject' | 'counteroffer' | 'confirm'
  ) {
    setFeedback(null);
    const payload =
      action === 'confirm'
        ? { proposalId, actorId: activeUserId, action: 'confirm_completion' }
        : action === 'counteroffer'
        ? {
            proposalId,
            actorId: activeUserId,
            action: 'transition',
            nextStatus: 'counteroffered',
            counterItems: [{ title: 'Counteroffer: Add Studio Headphones + 10h Design' }],
          }
        : {
            proposalId,
            actorId: activeUserId,
            action: 'transition',
            nextStatus: action === 'accept' ? 'accepted' : 'rejected',
          };

    const res = await fetch('/api/proposals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.exsAwarded) {
        setFeedback(`It's official! Exchange completed. +${data.exsAwarded} ExP credited to both parties!`);
      } else {
        setFeedback(`Proposal updated (${data.proposal.status}).`);
      }
      loadAll();
    } else {
      setFeedback(data.error);
    }
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatText.trim()) return;
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'conv-demo',
        senderId: activeUserId,
        senderName: activeUserName,
        body: chatText,
      }),
    });
    setChatText('');
    loadAll();
  }

  async function confirmShareInfo() {
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'share_contact',
        conversationId: 'conv-demo',
        senderId: activeUserId,
        senderName: activeUserName,
        recipientId: targetListing?.ownerId || 'counterparty',
        sharePhone,
        shareEmail,
        otherInfo,
        explicitConfirmation: true,
      }),
    });
    setShowShareModal(false);
    setFeedback('Contact details shared and recorded in secure audit log.');
    loadAll();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Exchange Proposals & Private Chat</h1>
          <p className="text-xs text-slate-600 sm:text-sm">
            Propose items or services, counteroffer, chat privately, and confirm completion to earn EXs.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="font-semibold text-slate-500">Signed in as:</span>
          <span className="font-bold text-teal-700">{activeUserName}</span>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl bg-teal-50 p-3.5 text-xs font-bold text-teal-900 ring-1 ring-teal-200">
          <Sparkles className="h-4 w-4 text-amber-500" />
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: MAKE AN EXCHANGE OFFER + ACTIVE PROPOSALS */}
        <div className="space-y-6 lg:col-span-7">
          {targetListing && (
            <form onSubmit={submitProposal} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Make an Exchange Offer for: <span className="text-teal-700">{targetListing.title}</span>
                </h2>
              </div>

              {myListings.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-600">Select from your active listings:</p>
                  {myListings.map((ml) => (
                    <label key={ml.id} className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={selectedOfferIds.includes(ml.id)}
                        onChange={(e) =>
                          setSelectedOfferIds((prev) =>
                            e.target.checked ? [...prev, ml.id] : prev.filter((id) => id !== ml.id)
                          )
                        }
                      />
                      <span className="font-semibold">{ml.title}</span>
                    </label>
                  ))}
                </div>
              )}

              <input
                value={customOfferTitle}
                onChange={(e) => setCustomOfferTitle(e.target.value)}
                placeholder="Or describe an item/service to offer (e.g., Sony A6400 + 2 Lenses)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={proposalMsg}
                onChange={(e) => setProposalMsg(e.target.value)}
                placeholder="Add a friendly note for the exchange..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
              >
                <ArrowLeftRight className="h-4 w-4" /> Send EX Proposal
              </button>
            </form>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
              Active EX Proposals ({proposals.length})
            </h2>
            {proposals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                No proposals yet. Send an EX proposal above to test the full negotiation & EXs reward flow.
              </div>
            ) : (
              proposals.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {p.proposerName} ↔ {p.receiverName}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-800">
                      {p.status}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                    <p><strong>Target:</strong> {p.targetListingTitle}</p>
                    <p><strong>Offered:</strong> {p.offeredItems.map((i) => i.title).join(', ')}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(p.status === 'pending' || p.status === 'counteroffered') && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleProposalAction(p.id, 'accept')}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProposalAction(p.id, 'counteroffer')}
                          className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          Counteroffer
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProposalAction(p.id, 'reject')}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {(p.status === 'accepted' || p.status === 'agreed') && (
                      <button
                        type="button"
                        onClick={() => handleProposalAction(p.id, 'confirm')}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm Exchange Completed (Earn +100 ExP)
                      </button>
                    )}
                  </div>
                  <div className="flex gap-4 text-[11px] text-slate-500">
                    <span>Proposer confirmed: {p.proposerConfirmedAt ? 'Yes' : 'Pending'}</span>
                    <span>Receiver confirmed: {p.receiverConfirmedAt ? 'Yes' : 'Pending'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: PRIVATE IN-APP CHAT + SHARE MY INFO */}
        <div className="lg:col-span-5">
          <div className="flex h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-teal-600" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900">Private EX Chat</h3>
                  <p className="text-[10px] text-slate-500">Personal contact info hidden by default</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-700"
              >
                <Share2 className="h-3 w-3" /> SHARE MY INFO
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="text-center text-xs text-slate-400 pt-12">
                  Start negotiating your exchange safely here.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                      m.senderId === activeUserId
                        ? 'ml-auto bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <span className="block text-[10px] font-bold opacity-75">{m.senderName}</span>
                    {m.messageType === 'shared_contact' ? (
                      <div className="mt-1 rounded-lg bg-black/10 p-2 font-mono text-[11px]">
                        <ShieldCheck className="mb-1 inline h-3.5 w-3.5 mr-1" />
                        Shared Contact: {m.body}
                      </div>
                    ) : (
                      <p className="mt-0.5">{m.body}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={sendChat} className="flex gap-2 border-t border-slate-100 p-3">
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-3.5 py-2 text-white hover:bg-teal-700"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Explicit SHARE MY INFO Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Share Your Contact Information</h3>
            <p className="text-xs text-slate-600">
              Select only the details you explicitly consent to share in this conversation. This
              disclosure will be recorded in the security audit log.
            </p>
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={sharePhone} onChange={(e) => setSharePhone(e.target.checked)} />
                Share Phone Number
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={shareEmail} onChange={(e) => setShareEmail(e.target.checked)} />
                Share Email Address
              </label>
              <input
                value={otherInfo}
                onChange={(e) => setOtherInfo(e.target.value)}
                placeholder="Optional meetup landmark or WhatsApp handle"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmShareInfo}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
              >
                Confirm & Share
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExchangePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading Exchange Hub...</div>}>
      <ExchangeHubContent />
    </Suspense>
  );
}
