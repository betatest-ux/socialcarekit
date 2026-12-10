import { faqSchema } from './util';

/** FAQ structured data per tool page, as on the PHP site. */
export const toolFaqs: Record<string, object[]> = {
  'sleep-in-pay-checker': [faqSchema([
    { q: 'Do sleep-in shifts count towards the National Minimum Wage?', a: 'Following Royal Mencap Society v Tomlinson-Blake [2021] UKSC 8, time spent asleep during a sleep-in shift does not count as work for NMW purposes. Only time when you are awake for the purposes of working counts.' },
    { q: 'What should I do if I am paid below the minimum wage?', a: 'Raise it with your employer first, then contact ACAS on 0300 123 1100 or complain to HMRC, which enforces the National Minimum Wage. You can also read our staff rights guides.' },
    { q: 'Is my data stored when I use this checker?', a: 'No. The checker runs entirely in your browser. Nothing you type is sent to or stored on our servers.' },
  ])],
  'holiday-accrual-calculator': [faqSchema([
    { q: 'How much statutory holiday do I get?', a: 'Most workers get 5.6 weeks of paid statutory holiday per year, pro-rated for part-time work. For irregular-hours and part-year workers, holiday accrues at 12.07% of hours worked in each pay period for leave years starting on or after 1 April 2024.' },
    { q: 'What is rolled-up holiday pay?', a: 'For irregular-hours and part-year workers, employers may pay a 12.07% uplift on top of normal pay instead of paying when leave is taken. It must be itemised separately on your payslip.' },
  ])],
  'working-time-checker': [faqSchema([
    { q: 'How many hours can I legally work in a week?', a: 'The Working Time Regulations 1998 limit average working time to 48 hours a week, normally averaged over 17 weeks, unless you have signed an opt-out agreement.' },
    { q: 'What rest breaks am I entitled to?', a: "A 20-minute uninterrupted break when working more than 6 hours, 11 hours' rest between working days, and 24 hours' clear rest each week (or 48 hours per fortnight). In residential care, compensatory rest rules can apply." },
  ])],
  'notification-decision-tool': [faqSchema([
    { q: "When must a children's home notify Ofsted?", a: "Regulation 40 of the Children's Homes (England) Regulations 2015 lists notifiable events including the death of a child, serious illness or accident, allegations of abuse, child protection enquiries and incidents requiring police involvement. Notification must be made without delay." },
    { q: 'What must a CQC provider notify?', a: 'Under the CQC (Registration) Regulations 2009 (Regs 16–18), providers must notify deaths, serious injuries, abuse or allegations of abuse, DoLS applications and outcomes, incidents reported to police, and events that stop the service running safely.' },
  ])],
  'body-map': [faqSchema([
    { q: 'Is anything I enter on the body map saved?', a: "No. The body map runs entirely in your browser and nothing is transmitted or stored. Print or save the PDF to your organisation's own recording system before closing the page." },
  ])],
};
