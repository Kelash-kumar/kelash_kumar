import 'server-only';
import data from '@/content/portfolio.json';
import type { AboutStep, Pick } from './types';

/** What the dots spell for skills whose name is too long. Every other skill is spelled as it is. */
const SHORT: Record<string, string> = {
  'OpenAI API Integration': 'OPENAI', 'LLM Integration': 'LLM', 'Knowledge Base Pipelines': 'KNOWLEDGE', 'Text Chunking': 'CHUNKS',
  'Prompt Engineering': 'PROMPTS', 'Structured Output Validation': 'JSON', 'Prompt Injection Defense': 'DEFENSE', 'Token and Cost Tracking': 'TOKENS',
  'Anthropic Claude': 'CLAUDE', 'Google Gemini': 'GEMINI', 'xAI Grok': 'GROK', 'Vercel AI SDK': 'AI SDK', 'OpenAI Codex': 'CODEX',
  'JavaScript (ES6+)': 'JAVASCRIPT', 'Redux Toolkit': 'REDUX', 'Tailwind CSS': 'TAILWIND', 'Socket.IO (WebSockets)': 'SOCKET.IO',
  'Role-Based Access Control': 'ROLES', 'Job Scheduling': 'SCHEDULE', 'Retries and Failure Recovery': 'RETRY', 'Docker Compose': 'COMPOSE',
  'GitHub Actions': 'ACTIONS', 'GoHighLevel API': 'GOHIGHLEVEL', 'Google Analytics 4': 'GA4', 'Google Tag Manager': 'GTM',
};

/** Where a skill was used, when the project's own tech list does not say so. */
const PLATFORM = 'ai-chatbot-platform', JOB = 'intellishare';
const USED: Record<string, string> = {
  'OpenAI API Integration': PLATFORM, 'LLM Integration': PLATFORM, RAG: PLATFORM, 'Knowledge Base Pipelines': PLATFORM, 'Text Chunking': PLATFORM,
  'Prompt Engineering': PLATFORM, 'Structured Output Validation': PLATFORM, 'Prompt Injection Defense': PLATFORM, 'Token and Cost Tracking': PLATFORM,
  'Retries and Failure Recovery': PLATFORM, 'CI/CD': PLATFORM, 'Docker Compose': 'intellishare-website', Redis: JOB, BullMQ: JOB, 'Node-Cron': JOB, 'Job Scheduling': JOB, 'REST APIs': JOB, 'Role-Based Access Control': JOB,
};

/** "Next.js 15" and "Next.js" are the same skill, and so are "React 19" and "React.js". */
const key = (s: string) => s.toLowerCase().replace(/\(.*\)|\.js\b| \d+$/g, '').trim();
const featured = new Set(data.projects.filter(p => p.featured).map(p => p.id));
const seeProject = (id: string | null) => (id && featured.has(id) ? { label: 'See the project', href: `/work/${id}` } : null);

function skill(name: string): Pick {
  const projects = data.projects.filter(p =>
    p.techStack.some(t => key(t) === key(name)) || ('aiProviders' in p && p.aiProviders?.includes(name)) || USED[name] === p.id);
  const places = [...(USED[name] === JOB ? ['my work at Intellishare LLC'] : []), ...projects.map(p => p.title)];
  return {
    label: name,
    word: SHORT[name] ?? name.toUpperCase(),
    title: name,
    text: places.length ? `Used in ${new Intl.ListFormat('en').format(places)}.` : 'Also in my toolkit.',
    link: seeProject(projects.find(p => featured.has(p.id))?.id ?? null),
  };
}

const mail = (subject: string) => `mailto:${data.contact.email}?subject=${encodeURIComponent(subject)}`;

export const about: AboutStep[] = [
  { short: 'My story', groups: [{ name: 'Years', picks: data.about.story.map(({ projectId, ...s }) => ({ ...s, link: seeProject(projectId) })) }] },
  { short: 'What I do', groups: [{ name: 'Services', picks: data.services.map(s => ({ label: s.title, word: s.word, title: s.title, text: s.description, link: seeProject(s.projectId) })) }] },
  { short: 'Skills', groups: data.skills.map(({ category, items }) => ({ name: category, picks: items.map(name => skill(name)) })) },
  { short: 'Open to', groups: [{ name: 'Open to', picks: data.about.openTo.map(({ subject, ...o }) => ({ ...o, link: { label: 'Write to me', href: mail(subject) } })) }] },
];
