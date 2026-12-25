import 'server-only';
import data from '@/content/portfolio.json';
import type { StaticImageData } from 'next/image';
import chatbotDashboard from '@/content/screens/chatbot-dashboard.webp';
import chatbotEditor from '@/content/screens/chatbot-editor.webp';
import chatbotUsers from '@/content/screens/chatbot-users.webp';
import intellishareHome from '@/content/screens/intellishare-home.webp';
import panelChatbot from '@/content/screens/panel-chatbot.webp';
import panelIntellishare from '@/content/screens/panel-intellishare.webp';
import panelStayshare from '@/content/screens/panel-stayshare.webp';
import stayshareContacts from '@/content/screens/stayshare-contacts.webp';
import stayshareSales from '@/content/screens/stayshare-sales.webp';
import { about } from './about';
import type { Look, ProjectId, Screen, SiteData } from './types';

/** The four projects in the gallery. A new one also needs a picture (lib/art.ts) and a demo (components/demos). */
const LOOKS: Record<ProjectId, Look> = {
  'ai-chatbot-platform': { word: 'CHATBOT', short: 'AI Chatbots', room: '#32110c', lamp: '#ff6f59', action: 'Talk to it' },
  'stayshare-crm': { word: 'STAYSHARE', short: 'StayShare', room: '#062b2c', lamp: '#2cc7bf', action: 'Try to break it' },
  'nse-trading-platform': { word: 'NSE LIVE', short: 'NSE Trading', room: '#2a2204', lamp: '#f5c92f', action: 'Control the stream' },
  'intellishare-website': { word: 'FASTER', short: 'Intellishare', room: '#101a48', lamp: '#8ea6ff', action: 'Slow it down' },
};

const screen = ({ src, width, height }: StaticImageData, alt: string): Screen => ({ src, width, height, alt });

/** Made by scripts/prepare-screens.mjs, which covers customer data. Never add a raw screenshot here. */
const PICTURES: Partial<Record<ProjectId, { panel: string; screens: Screen[] }>> = {
  'ai-chatbot-platform': { panel: panelChatbot.src, screens: [
    screen(chatbotEditor, 'Edit a chatbot and see a live preview'),
    screen(chatbotDashboard, 'Dashboard with AI requests, tokens and cost'),
    screen(chatbotUsers, 'Users with their roles and access'),
  ] },
  'stayshare-crm': { panel: panelStayshare.src, screens: [
    screen(stayshareSales, 'Sales report with filters, charts and export'),
    screen(stayshareContacts, 'Contacts with smart lists, filters and bulk actions'),
  ] },
  'intellishare-website': { panel: panelIntellishare.src, screens: [screen(intellishareHome, 'Home page of intellishare.ai')] },
};

/** One line of proof under each number on the Experience page, keyed by the number. */
const PROOF: Record<number, string> = {
  2: 'Intellishare LLC, United States. Jul 2024 to Oct 2026.',
  8: 'OpenAI, Claude, Gemini, Grok, Mistral, DeepSeek, Groq and Cohere.',
  80: 'Live dashboards and one-click PDF and Excel reports did the work.',
  50: 'One shared library behind the whole StayShare CRM.',
};

const isShown = (id: string): id is ProjectId => id in LOOKS;

/** Only what the page shows. Everything else in portfolio.json stays on the server. */
export const site: SiteData = {
  name: data.profile.name,
  title: data.profile.title,
  projects: data.projects.flatMap(p =>
    isShown(p.id) ? [{ id: p.id, title: p.title, tagline: p.tagline, tech: p.techStack, metrics: p.metrics, look: LOOKS[p.id],
      panel: PICTURES[p.id]?.panel ?? null, screens: PICTURES[p.id]?.screens ?? [] }] : [],
  ),
  stats: data.stats.map(s => ({
    word: `${s.value}${s.suffix}`,
    short: `${s.prefix ?? ''}${s.value}${s.suffix}`,
    title: s.prefix ? `About ${s.value}${s.suffix} ${s.label.toLowerCase()}` : s.label,
    proof: PROOF[s.value] ?? '',
  })),
  about,
  contact: {
    heading: data.contactSection.heading,
    email: data.contact.email,
    phone: data.contact.phone.showOnSite ? { display: data.contact.phone.display, href: data.contact.phone.href } : null,
    links: data.socials.filter(s => s.name !== 'Email').map(({ name, url }) => ({ name, url })),
  },
};

export const seo = data.seo;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
