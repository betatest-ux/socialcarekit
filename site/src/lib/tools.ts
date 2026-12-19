/** Static catalogue of the tools: same order, titles and blurbs as the PHP site. */
/** settings / nations: who the tool is for (src/lib/audience.ts); left out means everyone. */
export interface Tool { title: string; blurb: string; icon: string; settings?: string[]; nations?: string[] }

export const tools: Record<string, Tool> = {
  'sleep-in-pay-checker': {
    title: 'Sleep-in Pay & Minimum Wage Checker',
    blurb: 'Check whether your sleep-in shifts take your pay below the National Minimum Wage, using the Mencap v Tomlinson-Blake rules.',
    icon: 'moon',
    settings: ['care-homes', 'supported-living', 'childrens-homes', 'fostering-supported'],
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
    settings: ['adults', 'children'], nations: ['england'],
  },
  'acronym-decoder': {
    title: 'Acronym Decoder',
    blurb: 'LAC, LADO, MASH, DoLS, CHC… a searchable plain-English glossary of 200+ social care acronyms.',
    icon: 'book',
  },
  'body-map': {
    title: 'Body Map Recorder',
    blurb: 'Record marks and injuries on a printable body map. Runs entirely in your browser — nothing is saved to any server.',
    icon: 'person',
  },
  'visual-timer': {
    title: 'Visual Timer & Now/Next Board',
    blurb: 'A calm, full-screen now-and-next board with a visual countdown and 600+ printable pictures. Works offline on a tablet.',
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
  'home-care-pay-checker': {
    title: 'Home Care Pay Checker',
    blurb: 'Check your pay still reaches the minimum wage once travel time between visits, unpaid meetings and uniform costs are counted.',
    icon: 'car',
    settings: ['home-care'],
  },
  'payslip-checker': {
    title: 'Payslip Checker',
    blurb: 'Enter your pay and tax code to see the income tax, National Insurance and pension you should be paying, and spot mistakes.',
    icon: 'pound',
  },
  'sick-pay-calculator': {
    title: 'Statutory Sick Pay Calculator',
    blurb: 'Work out your Statutory Sick Pay under the April 2026 rules: paid from your first day off, at £123.25 a week or 80% of your earnings.',
    icon: 'heart',
  },
  'notice-and-redundancy-calculator': {
    title: 'Notice & Redundancy Pay Calculator',
    blurb: 'How much notice you must give and get, and your statutory redundancy pay, based on your age, service and weekly pay.',
    icon: 'door',
  },
  'fluid-balance-chart': {
    title: 'Fluid Balance Chart',
    blurb: 'Record drinks and output with one tap, see totals against the target, get prompts for dehydration, and print a completed or blank fluid chart.',
    icon: 'drop',
    settings: ['adults'],
  },
  'repositioning-chart': {
    title: 'Repositioning Chart',
    blurb: 'A turning chart that builds the schedule from the care plan, records positions and skin checks, and flags overdue turns and skin damage.',
    icon: 'bed',
    settings: ['adults'],
  },
  'bowel-chart': {
    title: 'Bowel Chart (Bristol Stool Scale)',
    blurb: 'Record bowel movements with the Bristol Stool Scale and get prompts for constipation, diarrhoea and infection control. Print completed or blank.',
    icon: 'list',
    settings: ['adults'],
  },
  'news2-calculator': {
    title: 'NEWS2 Calculator',
    blurb: 'Enter observations to get the NEWS2 score, what it means and who to call, with soft signs, sepsis red flags and an SBAR prompt.',
    icon: 'pulse',
    settings: ['adults'],
  },
  'my-training-record': {
    title: 'My Training Record',
    blurb: 'Your own record of the training you have done, with due dates, out-of-date warnings and calendar reminders. Saved on your device only.',
    icon: 'cap',
  },
  'shift-rota': {
    title: 'Shift Rota & Reminders',
    blurb: 'Set up your shift pattern and your rota fills itself in every month, with your hours, rest-break checks and reminders before each shift.',
    icon: 'calendar',
  },
  'cpd-log': {
    title: 'CPD Log',
    blurb: 'Record your learning and reflections, total your CPD hours, track NMC revalidation and print a portfolio for supervision or appraisal.',
    icon: 'notebook',
  },
  'incident-assessor': {
    title: 'Incident Assessor',
    blurb: 'Answer a few questions about an incident and get a severity rating, immediate actions, who to tell and what to record.',
    icon: 'alert',
  },
  'childrens-home-start-up-costs': {
    title: "Children's Home Start-up Cost and Fee Calculator",
    blurb: "Plan the cost of opening a children's home in England and the weekly fee you need to break even, with Ofsted's registration and annual fees built in.",
    icon: 'pound',
    settings: ['childrens-homes'],
    nations: ['england'],
  },
  'overtime-and-enhanced-pay-calculator': {
    title: "Overtime and Enhanced Pay Calculator",
    blurb: "Add up overtime, nights, weekends and bank holiday pay, and check you're paid at least the minimum wage once unpaid time is counted.",
    icon: 'pound',
  },
  'maternity-and-paternity-pay-calculator': {
    title: "Maternity and Paternity Pay Calculator",
    blurb: "Check if you qualify for Statutory Maternity Pay or Paternity Pay, your qualifying week and key dates, and how much you'll get each week.",
    icon: 'heart',
  },
  'pension-auto-enrolment-checker': {
    title: "Pension Auto-enrolment Checker",
    blurb: "Check whether your employer must put you in a workplace pension, and roughly how much you and your employer pay in.",
    icon: 'pound',
  },
  'mileage-and-travel-calculator': {
    title: "Mileage and Travel Calculator",
    blurb: "Compare your mileage payments with HMRC's approved rates and see how much tax relief you could claim on the difference.",
    icon: 'car',
  },
  'supervision-and-appraisal-tracker': {
    title: "Supervision and Appraisal Tracker",
    blurb: "See when each person in your team is due supervision and appraisal, who's overdue, and add the dates to your calendar.",
    icon: 'person',
  },
  'dbs-and-right-to-work-tracker': {
    title: "DBS and Right to Work Tracker",
    blurb: "Track DBS rechecks under your policy and right to work follow-up checks before anyone's permission to work runs out.",
    icon: 'list',
  },
  'reg-44-and-45-action-tracker': {
    title: "Reg 44 and Reg 45 Action Tracker",
    blurb: "For children's homes: track monthly Reg 44 visits, six-monthly Reg 45 reviews, the 28-day deadline to send the report to Ofsted, and every action.",
    icon: 'notebook',
  },
  'cqc-evidence-tracker': {
    title: "CQC Evidence Tracker",
    blurb: "List your evidence against CQC's five key questions, with owners, where it's kept and review dates, ready for an assessment.",
    icon: 'star',
  },
  'staffing-and-rota-cost-planner': {
    title: "Staffing Ratio and Rota Cost Planner",
    blurb: "Plan staff on each shift, see your staffing ratio, and estimate the weekly and yearly cost of your rota with National Insurance, pension and holiday cover.",
    icon: 'grid',
  },
};

export type Crumb = [string, string | null];

/** Tools that are free to use (everything not set as premium under Data → Premium access). */
import { premiumAccess } from './premium-access.mjs';
export const isPremiumTool = (slug: string) => premiumAccess().tools.includes(slug);
export const freeToolCount = () => Object.keys(tools).filter((s) => !isPremiumTool(s)).length;

/** Title, description and breadcrumbs for a tool page (ToolsController::toolMeta). */
export function toolMeta(slug: string) {
  const t = tools[slug];
  return {
    title: t.title,
    description: t.blurb,
    aud: { settings: t.settings, nations: t.nations },
    breadcrumbs: [['Home', '/'], ['Tools', '/tools/'], [t.title, null]] as Crumb[],
  };
}
