export type Mode = 'work' | 'experience' | 'contact';

export type ProjectId = 'ai-chatbot-platform' | 'stayshare-crm' | 'nse-trading-platform' | 'intellishare-website';

export interface Look {
  /** What the dots spell while this project is in front. */
  word: string;
  /** Short name in the project picker. */
  short: string;
  /** Background colour of the room. */
  room: string;
  /** Accent colour. */
  lamp: string;
  /** Label of the button that opens the demo. */
  action: string;
}

export interface Screen { src: string; width: number; height: number; alt: string }

export interface Project {
  id: ProjectId;
  title: string;
  tagline: string;
  tech: string[];
  metrics: { value: string; label: string }[];
  look: Look;
  /** Picture on the gallery panel. Without one, the panel is drawn by lib/art.ts. */
  panel: string | null;
  /** Real screenshots, shown next to the demo. */
  screens: Screen[];
}

export interface Stat {
  /** What the dots spell, such as "80%". */
  word: string;
  /** Picker label, such as "~80%". */
  short: string;
  title: string;
  proof: string;
}

export interface SiteData {
  name: string;
  title: string;
  projects: Project[];
  stats: Stat[];
  contact: { heading: string; email: string; phone: { display: string; href: string } | null; links: { name: string; url: string }[] };
}
