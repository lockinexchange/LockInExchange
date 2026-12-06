import { BRAND } from '@/lib/brand/config';
import { SchoolProspectRecord } from '@/lib/schools/nepal-geography';

export interface SchoolEmailTemplate {
  key: string;
  label: string;
  language: 'en' | 'ne';
  subject: string;
  body: string;
}

export const SCHOOL_EMAIL_TEMPLATES: SchoolEmailTemplate[] = [
  {
    key: 'intro_ex_changeable_en',
    label: 'EX Changeable School Introduction (English)',
    language: 'en',
    subject: 'Invitation: Turn {{school_name}} Into a Centre for Community Exchange',
    body: `Dear {{recipient_greeting}},

Greetings from Babbal Exchange (${BRAND.url}).

We are reaching out to introduce **EX Changeable School** — a 100% cashless, supervised school programme built around our simple belief: **Have This. Need That. EXCHANGE it.**

Through EX Changeable School, students, teachers, and families in {{municipality}}, {{district}} can organise safe, teacher-supervised exchange and Give Away activities such as:
• Term-end textbook and stationery exchange
• School uniform reuse and sharing
• Sports equipment and library book swaps
• Sustainability and circular-living workshops

Participation is completely free — there are no fees, no cash buying or selling, and strict child-safeguarding guidelines supervised by your school coordinator.

Learn more or submit an interest application at:
${BRAND.url}/ex-changeable#school

If you would prefer not to receive future emails from Babbal Exchange, simply reply with "Unsubscribe" and we will honour your request immediately.

Warm regards,
Babbal Exchange — EX Changeable School Team
${BRAND.supportEmail} | ${BRAND.url}`,
  },
  {
    key: 'intro_ex_changeable_ne',
    label: 'EX Changeable School परिचय (नेपाली)',
    language: 'ne',
    subject: 'निमन्त्रणा: {{school_name}} मा सामुदायिक सट्टापट्टा (EX Changeable School) कार्यक्रम',
    body: `आदरणीय {{recipient_greeting}},

बब्बल एक्सचेन्ज (Babbal Exchange — ${BRAND.url}) को तर्फबाट नमस्कार।

हामी {{municipality}}, {{district}} स्थित {{school_name}} लाई **EX Changeable School** कार्यक्रममा सहभागी हुन हार्दिक निमन्त्रणा गर्दछौं। यो १००% नगदरहित (Cashless) र विद्यालयको प्रत्यक्ष निगरानीमा सञ्चालन हुने सामुदायिक सट्टापट्टा तथा नि:शुल्क साझा (Give Away) अभियान हो।

विद्यालयमा सञ्चालन गर्न सकिने प्रमुख गतिविधिहरू:
• पुराना पाठ्यपुस्तक तथा स्टेशनरी सट्टापट्टा
• विद्यालय पोशाक तथा खेलकुद सामग्रीको पुनः प्रयोग
• विद्यार्थीहरूको नेतृत्वमा वातावरण संरक्षण र दिगो जीवनशैली अभ्यास

यो कार्यक्रम पूर्ण रूपमा नि:शुल्क छ र बाल सुरक्षा (Child Safeguarding) मापदण्ड अनुसार विद्यालय संयोजककै निगरानीमा सञ्चालन हुन्छ।

थप जानकारी तथा आवेदनका लागि:
${BRAND.url}/ex-changeable#school

भविष्यमा इमेल प्राप्त गर्न नचाहनुभएमा कृपया "Unsubscribe" लेखी जवाफ दिनुहोला।

धन्यवाद,
बब्बल एक्सचेन्ज — EX Changeable School टोली
${BRAND.supportEmail} | ${BRAND.url}`,
  },
  {
    key: 'book_stationery_swap_en',
    label: 'Book & Stationery Exchange Drive (English)',
    language: 'en',
    subject: 'Cashless Book & Stationery Exchange Day for {{school_name}}',
    body: `Dear {{recipient_greeting}},

Every academic term, usable textbooks, storybooks, and stationery sit unused while other students need them.

Babbal Exchange (${BRAND.url}) would love to support {{school_name}} in hosting a zero-cash **EX Changeable Book & Stationery Drive** supervised by your faculty. There are no platform fees and no monetary transactions — just practical reuse that builds community habits early.

Explore the programme details here: ${BRAND.url}/ex-changeable#school

Reply to this email if you would like a brief 10-minute introduction call. (Reply "Unsubscribe" anytime to opt out.)

Best regards,
Babbal Exchange Team
${BRAND.supportEmail} | ${BRAND.url}`,
  },
  {
    key: 'followup_polite_en',
    label: 'Polite Follow-Up (English)',
    language: 'en',
    subject: 'Following up: EX Changeable School Programme for {{school_name}}',
    body: `Dear {{recipient_greeting}},

I hope all is well at {{school_name}}. I am following up briefly on our earlier note about the **EX Changeable School** cashless book, uniform, and sports equipment exchange initiative.

If this is something your extracurricular or sustainability coordinator would like to explore for the upcoming term, we would be glad to share our safeguarding guide and setup checklist.

Programme info: ${BRAND.url}/ex-changeable#school
(If this is not a priority right now or you prefer no further emails, simply reply "Unsubscribe".)

Warm regards,
Babbal Exchange Team
${BRAND.supportEmail} | ${BRAND.url}`,
  },
];

export function renderPersonalizedSchoolEmail(
  templateKey: string,
  school: SchoolProspectRecord
): { subject: string; body: string; language: 'en' | 'ne' } {
  const tpl =
    SCHOOL_EMAIL_TEMPLATES.find((t) => t.key === templateKey) || SCHOOL_EMAIL_TEMPLATES[0];
  const greeting = school.contact_person_name
    ? `${school.contact_person_name}${school.contact_person_role ? ` (${school.contact_person_role})` : ''}`
    : tpl.language === 'ne'
      ? 'प्रधानाध्यापक ज्यू / विद्यालय प्रशासन'
      : `Principal / Administration Team at ${school.official_name}`;

  const replaceVars = (str: string) =>
    str
      .replaceAll('{{school_name}}', school.official_name)
      .replaceAll('{{municipality}}', school.municipality)
      .replaceAll('{{district}}', school.district)
      .replaceAll('{{province}}', school.province)
      .replaceAll('{{recipient_greeting}}', greeting);

  return {
    subject: replaceVars(tpl.subject),
    body: replaceVars(tpl.body),
    language: tpl.language,
  };
}

/**
 * Sends a 1-school-at-a-time outreach email via configured provider (Resend).
 * NEVER fabricates delivery success when EMAIL_API_KEY is missing.
 */
export async function dispatchSchoolEmail(params: {
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
}): Promise<{
  status: 'accepted' | 'failed' | 'provider_not_configured';
  providerMessageId?: string;
  providerResponse: string;
}> {
  const provider = (process.env.EMAIL_PROVIDER || 'console').toLowerCase();
  const apiKey = process.env.EMAIL_API_KEY?.trim() || '';
  const from = process.env.EMAIL_FROM || 'Babbal Exchange <hello@mail.babbalexchange.com>';
  const replyTo = (params.replyTo || BRAND.supportEmail).trim();

  if (provider === 'resend' && apiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          reply_to: replyTo,
          subject: params.subject,
          text: params.body,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          status: 'failed',
          providerResponse: data?.message || `Resend error (${res.status})`,
        };
      }
      return {
        status: 'accepted',
        providerMessageId: data.id,
        providerResponse: `Accepted by Resend (id: ${data.id})`,
      };
    } catch (err) {
      return {
        status: 'failed',
        providerResponse: err instanceof Error ? err.message : 'Email provider request failed',
      };
    }
  }

  return {
    status: 'provider_not_configured',
    providerResponse:
      'Email saved as approved draft. Configure EMAIL_PROVIDER=resend and EMAIL_API_KEY in Vercel (with verified babbalexchange.com SPF/DKIM) to dispatch live.',
  };
}
