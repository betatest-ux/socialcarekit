/** Static catalogue of the tools: same order, titles and blurbs as the PHP site. */
export interface Tool { title: string; blurb: string; icon: string }

export const tools: Record<string, Tool> = {
  'sleep-in-pay-checker': {
    title: 'Sleep-in Pay & Minimum Wage Checker',
    blurb: 'Check whether your sleep-in shifts take your pay below the National Minimum Wage, using the Mencap v Tomlinson-Blake rules.',
    icon: 'moon',
  },
  'holiday-accrual-calculator': {
    title: 'Holiday Accrual Calculator',
    blurb: 'Work out statutory holiday for full-year, irregular-hours and part-year workers — including leaver pay in lieu.',
    icon: 'sun',
  },
  'working-time-checker': {
    title: 'Working Time Regulations Checker',
    blurb: "Enter a week's rota and get a RAG-rated check against the Working Time Regulations 1998 — rest breaks, daily rest and the 48-hour limit.",
    icon: 'clock',
  },
  'notification-decision-tool': {
    title: 'Notification Decision Tool',
    blurb: 'Ofsted Reg 40 and CQC Regs 16–18: answer a few questions and find out whether an incident is notifiable, to whom, and how fast.',
    icon: 'bell',
  },
  'acronym-decoder': {
    title: 'Acronym Decoder',
    blurb: 'LAC, LADO, MASH, DoLS, CHC… a searchable plain-English glossary of 180+ social care acronyms.',
    icon: 'book',
  },
  'body-map': {
    title: 'Body Map Recorder',
    blurb: 'Record marks and injuries on a printable body map. Runs entirely in your browser — nothing is saved to any server.',
    icon: 'person',
  },
  'visual-timer': {
    title: 'Visual Timer & Now/Next Board',
    blurb: 'A calm, full-screen now-and-next board with a visual countdown. Works offline on a tablet once loaded.',
    icon: 'timer',
  },
  'training-matrix': {
    title: 'Training Matrix Tracker',
    blurb: 'Track team training with automatic red/amber/green expiry status. Stored only on your device, with CSV export.',
    icon: 'grid',
  },
  'picture-cards': {
    title: 'Picture Cards & Visual Supports',
    blurb: 'Hundreds of free picture cards to search, then print as cut-out cards, a visual timetable, a Now/Next board or a choice board.',
    icon: 'cards',
  },
  'incident-assessor': {
    title: 'Incident Assessor',
    blurb: 'Answer a few questions about an incident and get a severity rating, immediate actions, who to tell and what to record.',
    icon: 'alert',
  },
};

export type Crumb = [string, string | null];

/** Title, description and breadcrumbs for a tool page (ToolsController::toolMeta). */
export function toolMeta(slug: string) {
  const t = tools[slug];
  return {
    title: t.title,
    description: t.blurb,
    breadcrumbs: [['Home', '/'], ['Tools', '/tools/'], [t.title, null]] as Crumb[],
  };
}
