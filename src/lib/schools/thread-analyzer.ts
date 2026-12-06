/**
 * Babbal Exchange — School Outreach AI Thread Intelligence Analyzer
 * Uses Google Gemini (gemini-3.5-flash-lite) when GEMINI_API_KEY is configured,
 * with a deterministic NLP fallback so summaries, opportunity scores (0-100),
 * intent detection, extracted dates, and smart reply drafts ALWAYS work.
 */

export type ThreadIntent =
  | 'ACCEPTED'
  | 'MEETING_REQUESTED'
  | 'HIGH_INTEREST'
  | 'QUESTION_OR_INFO'
  | 'FOLLOW_UP_NEEDED'
  | 'NOT_INTERESTED'
  | 'OPT_OUT'
  | 'NEUTRAL';

export interface ThreadMessageInput {
  direction: 'outbound' | 'inbound';
  from_email?: string | null;
  recipient_email?: string | null;
  subject: string;
  body: string;
  created_at: string;
}

export interface ThreadAnalysisResult {
  summary: string;
  intent: ThreadIntent;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  opportunity_score: number;
  urgency: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  needs_reply: boolean;
  action_items: string[];
  detected_dates: string[];
  suggested_reply: string;
  recommended_stage: string | null;
  analyzer_mode: 'gemini_ai' | 'built_in_intelligence';
  analyzed_at: string;
}

export function extractDateMentions(text: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(\d{4}-\d{2}-\d{2})\b/g,
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?)\b/gi,
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+\d{4})?)\b/gi,
    /\b(tomorrow|next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)|this\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/gi,
    /\b(\d{1,2}:\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))\b/gi,
  ];
  for (const rx of patterns) {
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      if (!found.includes(m[1])) found.push(m[1]);
    }
  }
  return found.slice(0, 6);
}

export function intentToOutreachStage(intent: ThreadIntent): string | null {
  switch (intent) {
    case 'ACCEPTED':
      return 'APPROVED';
    case 'MEETING_REQUESTED':
      return 'MEETING_REQUESTED';
    case 'HIGH_INTEREST':
      return 'INTERESTED';
    case 'QUESTION_OR_INFO':
      return 'REPLIED';
    case 'FOLLOW_UP_NEEDED':
      return 'FOLLOW_UP_REQUIRED';
    case 'NOT_INTERESTED':
      return 'NOT_INTERESTED';
    case 'OPT_OUT':
      return 'DO_NOT_CONTACT';
    default:
      return null;
  }
}

export function heuristicAnalyzeThread(
  messages: ThreadMessageInput[],
  schoolName: string,
  contactPerson?: string | null
): ThreadAnalysisResult {
  const inbound = messages.filter((m) => m.direction === 'inbound');
  const outbound = messages.filter((m) => m.direction === 'outbound');
  const lastMsg = messages[messages.length - 1] || null;
  const latestInbound = inbound[inbound.length - 1] || null;
  const fullText = messages.map((m) => `${m.subject} ${m.body}`).join('\n');
  const focusText = latestInbound ? `${latestInbound.subject} ${latestInbound.body}` : fullText;
  const lower = focusText.toLowerCase();

  let intent: ThreadIntent = 'NEUTRAL';
  let sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' = 'NEUTRAL';
  let opportunityScore = 40;
  let urgency: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';

  const hasOptOut = /\b(unsubscribe|stop emailing|remove us|do not contact|opt out)\b/i.test(lower);
  const hasNotInterested = /\b(not interested|no thank|decline|busy right now|not looking)\b/i.test(lower);
  const hasAccepted =
    /\b(we accept|approved|officially join|count us in|confirm our participation|signed up|ready to start|welcome aboard|agree to partner|स्वीकृत|सहभागी हुन तयार)\b/i.test(
      lower
    );
  const hasMeeting =
    /\b(meet|meeting|call|zoom|google meet|visit|schedule|appointment|demo|talk|available on|time slot|भेटघाट|कल)\b/i.test(
      lower
    );
  const hasInterest =
    /\b(interested|love to|sounds great|please share|send more|proposal|brochure|collaborate|partner|onboard|join|participate|खुसी|इच्छुक)\b/i.test(
      lower
    );
  const hasQuestion = /\?|cost|price|fee|free|how does|details|requirement|safeguarding|when|where/i.test(
    lower
  );

  if (hasOptOut) {
    intent = 'OPT_OUT';
    sentiment = 'NEGATIVE';
    opportunityScore = 0;
    urgency = 'HIGH';
  } else if (hasNotInterested) {
    intent = 'NOT_INTERESTED';
    sentiment = 'NEGATIVE';
    opportunityScore = 10;
    urgency = 'LOW';
  } else if (hasAccepted) {
    intent = 'ACCEPTED';
    sentiment = 'POSITIVE';
    opportunityScore = 100;
    urgency = 'URGENT';
  } else if (hasMeeting) {
    intent = 'MEETING_REQUESTED';
    sentiment = 'POSITIVE';
    opportunityScore = 92;
    urgency = 'URGENT';
  } else if (hasInterest) {
    intent = 'HIGH_INTEREST';
    sentiment = 'POSITIVE';
    opportunityScore = 82;
    urgency = 'HIGH';
  } else if (hasQuestion) {
    intent = 'QUESTION_OR_INFO';
    sentiment = 'POSITIVE';
    opportunityScore = 70;
    urgency = 'HIGH';
  } else if (outbound.length > 0 && inbound.length === 0) {
    intent = 'FOLLOW_UP_NEEDED';
    sentiment = 'NEUTRAL';
    opportunityScore = 45;
    urgency = 'MEDIUM';
  }

  const needsReply = Boolean(lastMsg && lastMsg.direction === 'inbound' && intent !== 'OPT_OUT');
  const detectedDates = extractDateMentions(focusText);
  const lastSnippet = (lastMsg?.body || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const greeting = contactPerson || 'Principal / Administration Team';

  const summary =
    inbound.length === 0
      ? `${outbound.length} outbound email(s) sent to ${schoolName} with no reply yet. Recommended: follow up in 3–5 days.`
      : `${schoolName} replied (${inbound.length} inbound, ${outbound.length} outbound). Intent: ${intent.replace(/_/g, ' ')}. Latest: "${lastSnippet}${lastSnippet.length >= 160 ? '…' : ''}"`;

  const actionItems: string[] = [];
  if (intent === 'OPT_OUT') {
    actionItems.push('Mark school as Do Not Contact / Opted Out immediately.');
  } else if (intent === 'ACCEPTED') {
    actionItems.push('Onboard school into EX Changeable School programme & schedule kickoff.');
  } else if (intent === 'MEETING_REQUESTED') {
    actionItems.push('Confirm meeting date/time immediately and add to Calendar.');
    if (detectedDates.length > 0) actionItems.push(`Mentioned timing: ${detectedDates.join(', ')}.`);
  } else if (intent === 'HIGH_INTEREST') {
    actionItems.push('Reply within 24 hours with safeguarding guide and propose a 10-minute call.');
  } else if (intent === 'QUESTION_OR_INFO') {
    actionItems.push('Answer their questions clearly and share https://www.babbalexchange.com/ex-changeable#school.');
  } else {
    actionItems.push('Schedule polite follow-up reminder in 4 days.');
  }

  let suggestedReply = '';
  if (intent === 'MEETING_REQUESTED') {
    suggestedReply = `Dear ${greeting},\n\nThank you for your prompt reply! We would be delighted to connect with ${schoolName}. ${detectedDates.length ? `The timing you mentioned (${detectedDates[0]}) works well for us — ` : ''}please let us know if you prefer a quick phone call, Google Meet, or an in-person visit.\n\nWarm regards,\nBabbal Exchange — EX Changeable School Team`;
  } else if (intent === 'ACCEPTED') {
    suggestedReply = `Dear ${greeting},\n\nWonderful news — we are thrilled to welcome ${schoolName} to the EX Changeable School programme! We will share your coordinator onboarding guide and safeguarding checklist right away so we can plan your first zero-cash exchange day.\n\nWarm regards,\nBabbal Exchange — EX Changeable School Team`;
  } else if (intent === 'HIGH_INTEREST' || intent === 'QUESTION_OR_INFO') {
    suggestedReply = `Dear ${greeting},\n\nThank you so much for your interest from ${schoolName}! Participation in EX Changeable School is 100% free and cashless, supervised by your school coordinator. Would a brief 10-minute introduction call this week work for you?\n\nWarm regards,\nBabbal Exchange — EX Changeable School Team`;
  } else if (intent === 'OPT_OUT') {
    suggestedReply = `Dear ${greeting},\n\nThank you for letting us know. We have removed ${schoolName} from our outreach list and will not send further emails.\n\nBest regards,\nBabbal Exchange Team`;
  } else {
    suggestedReply = `Dear ${greeting},\n\nI hope all is well at ${schoolName}. I am writing to gently follow up on our earlier note about the zero-cash EX Changeable School programme. Please let us know if you would like a quick overview.\n\nWarm regards,\nBabbal Exchange — EX Changeable School Team`;
  }

  return {
    summary,
    intent,
    sentiment,
    opportunity_score: opportunityScore,
    urgency,
    needs_reply: needsReply,
    action_items: actionItems,
    detected_dates: detectedDates,
    suggested_reply: suggestedReply,
    recommended_stage: intentToOutreachStage(intent),
    analyzer_mode: 'built_in_intelligence',
    analyzed_at: new Date().toISOString(),
  };
}

export async function analyzeSchoolThread(
  messages: ThreadMessageInput[],
  schoolName: string,
  contactPerson?: string | null
): Promise<ThreadAnalysisResult> {
  const base = heuristicAnalyzeThread(messages, schoolName, contactPerson);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || messages.length === 0) return base;

  try {
    const model = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite';
    const transcript = messages
      .slice(-8)
      .map(
        (m, idx) =>
          `[${idx + 1}] ${m.direction.toUpperCase()} (${m.created_at})\nSubject: ${m.subject}\n${m.body.slice(0, 800)}`
      )
      .join('\n---\n');

    const prompt = `Analyze this Babbal Exchange EX Changeable School outreach email thread with "${schoolName}". Return strictly valid JSON with keys: summary (1-2 sentences), intent (one of ACCEPTED, MEETING_REQUESTED, HIGH_INTEREST, QUESTION_OR_INFO, FOLLOW_UP_NEEDED, NOT_INTERESTED, OPT_OUT, NEUTRAL), sentiment (POSITIVE, NEUTRAL, NEGATIVE), opportunity_score (0-100 integer), urgency (URGENT, HIGH, MEDIUM, LOW), action_items (array of 1-3 short strings), suggested_reply (concise polite reply from Babbal Exchange — EX Changeable School Team, zero cash).\n\nTHREAD:\n${transcript}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      }
    );
    if (!res.ok) return base;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return base;
    const parsed = JSON.parse(rawText) as Partial<ThreadAnalysisResult>;
    const validIntents: ThreadIntent[] = [
      'ACCEPTED',
      'MEETING_REQUESTED',
      'HIGH_INTEREST',
      'QUESTION_OR_INFO',
      'FOLLOW_UP_NEEDED',
      'NOT_INTERESTED',
      'OPT_OUT',
      'NEUTRAL',
    ];
    const intent = parsed.intent && validIntents.includes(parsed.intent) ? parsed.intent : base.intent;

    return {
      ...base,
      summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : base.summary,
      intent,
      sentiment:
        parsed.sentiment && ['POSITIVE', 'NEUTRAL', 'NEGATIVE'].includes(parsed.sentiment)
          ? parsed.sentiment
          : base.sentiment,
      opportunity_score:
        typeof parsed.opportunity_score === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.opportunity_score)))
          : base.opportunity_score,
      urgency:
        parsed.urgency && ['URGENT', 'HIGH', 'MEDIUM', 'LOW'].includes(parsed.urgency)
          ? parsed.urgency
          : base.urgency,
      action_items:
        Array.isArray(parsed.action_items) && parsed.action_items.length
          ? parsed.action_items.slice(0, 4).map(String)
          : base.action_items,
      suggested_reply:
        typeof parsed.suggested_reply === 'string' && parsed.suggested_reply.trim()
          ? parsed.suggested_reply.trim()
          : base.suggested_reply,
      recommended_stage: intentToOutreachStage(intent),
      analyzer_mode: 'gemini_ai',
      analyzed_at: new Date().toISOString(),
    };
  } catch {
    return base;
  }
}
