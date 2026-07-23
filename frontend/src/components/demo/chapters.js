// The guided-demo script: a hub of self-directed chapters, each a beat of ONE
// patient's visit (John Smith, here for a persistent cough and fever — the seeded
// demo encounter). Chapters are data, not code: the runner interprets these beats.
//
// Beat shape:
//   { key, element?, title, body,
//     doThis?    -> interactive instruction line
//     gate?      -> DEMO_EVENTS name that completes an interactive beat
//     collect?   -> { event, need:[...] } complete once every value is seen
//     success?   -> confirmation shown when the interactive beat completes
//     prep?      -> async (ctx) => void   quick setup (navigate / switch section / emit)
//     prepare?   -> async (ctx) => ({ fallback?, body? })  long setup w/ spinner
//     preparingText? -> shown with a spinner while `prepare` runs }
//
// ctx = { navigate, navigateToSection, emitDemo, waitForElement, pingBackend }

import { Mic, Sparkles, Search, Brain, FileText, Route } from 'lucide-react';
import { DEMO_EVENTS, emitDemo } from './demoEvents';

export const DEMO_PATH = '/patient/P001/episode/E001';
export const DEMO_PATIENT = 'John Smith';
export const DEMO_COMPLAINT = 'persistent cough and fever';
const LIFECYCLE_ANCHOR = '[data-tour="encounter-lifecycle"]';

// Navigate onto the encounter workspace and (optionally) open a SOAP section.
const gotoSoap = (section) => async ({ navigate, navigateToSection, waitForElement }) => {
  navigate(DEMO_PATH);
  await waitForElement(LIFECYCLE_ANCHOR, 8000);
  if (section) {
    navigateToSection(section);
    await new Promise((r) => setTimeout(r, 300));
  }
};

export const chapters = [
  {
    id: 'voice',
    icon: Mic,
    title: 'Dictate a note by voice',
    blurb: 'Speak, and watch it become a structured note.',
    interactive: true,
    beats: [
      {
        key: 'voice-intro',
        element: '[data-tour="voice-documentation"]',
        title: `Meet ${DEMO_PATIENT}`,
        body: `He's here for a ${DEMO_COMPLAINT}. Every visit begins with documentation. Here, you can just talk instead of type.`,
        prep: gotoSoap(null),
      },
      {
        key: 'voice-do',
        element: '[data-tour="voice-documentation"]',
        title: 'Try it yourself',
        body: 'Your browser does the speech-to-text live and keyless, so nothing is uploaded. You can even speak in Filipino. Try it.',
        prep: async () => {
          emitDemo(DEMO_EVENTS.EXPAND_VOICE);
          await new Promise((r) => setTimeout(r, 250));
        },
        doThis: 'Press the mic and say a sentence (e.g. "persistent cough and fever for three days"), stop, then press "Apply to SOAP Sections." No microphone? Press "Demo" instead.',
        gate: DEMO_EVENTS.VOICE_APPLIED,
        success: 'Your words just became a structured SOAP note, with no typing.',
      },
    ],
  },
  {
    id: 'assistant',
    icon: Sparkles,
    title: 'Ask the AI assistant',
    blurb: 'A second-pass differential, on demand at the point of care.',
    interactive: false,
    // The only chapter that wants the assistant panel on screen; every other
    // transition closes it (see DemoContext) so it stops covering the workspace.
    usesAssistant: true,
    beats: [
      {
        key: 'assistant-intro',
        element: '[data-demo="ai-panel"]',
        title: 'Insight on demand',
        body: 'Open it any time mid-visit and the assistant drafts clinical reasoning and a differential for you. This demo runs without an AI key, so pick one of the sample questions above the chat box to see a full worked answer. Every reply is labelled as a sample.',
        prep: async (ctx) => {
          await gotoSoap('assessment')(ctx);
          emitDemo(DEMO_EVENTS.OPEN_ASSISTANT);
          await ctx.waitForElement('[data-demo="ai-panel"]', 4000);
        },
      },
    ],
  },
  {
    id: 'icd10',
    icon: Search,
    title: 'Code a diagnosis (ICD-10)',
    blurb: 'Search a real ICD-10 database and attach a code.',
    interactive: true,
    beats: [
      {
        key: 'icd10-intro',
        element: '[data-tour="icd10-coding"]',
        title: 'Real diagnosis coding',
        body: 'Diagnoses here are coded against a real, bundled ICD-10 database, the same standard clinics bill with. This search is genuinely live.',
        prep: gotoSoap('assessment'),
      },
      {
        key: 'icd10-do',
        element: '[data-tour="icd10-coding"]',
        title: 'Search a code',
        body: 'The database is bundled with the demo, so results are real.',
        doThis: 'In the "Primary Diagnosis" box, type a word like "bronchitis" or "cough", then click one of the results.',
        gate: DEMO_EVENTS.ICD10_SELECTED,
        success: 'You just coded a diagnosis against a real ICD-10 database.',
        preparingText: 'Waking up the demo server. The free tier sleeps, so the first search can take about 30 seconds. Hang tight.',
        prepare: async ({ pingBackend }) => {
          const awake = await pingBackend(40000);
          if (!awake) {
            return {
              fallback: true,
              body: 'The demo server is still waking up. In a live session, this box searches thousands of real ICD-10 codes as you type and attaches the one you pick. No keys, no mock data. Let\'s keep going.',
            };
          }
          return {};
        },
      },
    ],
  },
  {
    id: 'ranked',
    icon: Brain,
    title: 'AI-ranked differential',
    blurb: 'Candidate diagnoses ranked by probability, with evidence.',
    interactive: false,
    beats: [
      {
        key: 'ranked-intro',
        element: '[data-tour="ranked-differential"]',
        title: 'Ranked with probabilities',
        body: 'The assistant orders candidate diagnoses by probability and shows the evidence behind each one, so the reasoning is transparent. This ranking is a labelled preview.',
        prep: gotoSoap('assessment'),
      },
    ],
  },
  {
    id: 'soap',
    icon: FileText,
    title: 'Tour the SOAP note',
    blurb: 'Click through S · O · A · P, the FHIR-aligned structure.',
    interactive: true,
    beats: [
      {
        key: 'soap-intro',
        element: '[data-tour="soap-navigation"]',
        title: 'A structured record',
        body: 'Every note is Subjective, Objective, Assessment, Plan. It follows the HL7 FHIR R4 standard, so records stay interoperable between systems.',
        prep: gotoSoap('subjective'),
      },
      {
        key: 'soap-do',
        element: '[data-tour="soap-navigation"]',
        title: 'Walk the four sections',
        body: 'Each section holds a different part of the visit.',
        doThis: 'Click each tab in turn: Subjective, Objective, Assessment, then Plan.',
        collect: {
          event: DEMO_EVENTS.SOAP_VISITED,
          need: ['subjective', 'objective', 'assessment', 'plan'],
        },
        success: 'That\'s the whole structured note. Every part of the visit, in one record.',
      },
    ],
  },
  {
    id: 'journey',
    icon: Route,
    title: 'The whole visit, start to finish',
    blurb: 'Follow one patient from intake to treatment.',
    interactive: false,
    beats: [
      {
        key: 'journey-dashboard',
        element: '[data-tour="dashboard"]',
        title: 'Start at the dashboard',
        body: 'This is the clinician\'s home. Real patients and active work, already loaded.',
        prep: async ({ navigate, waitForElement }) => {
          navigate('/');
          await waitForElement('[data-tour="dashboard"]', 6000);
        },
      },
      {
        key: 'journey-encounter',
        element: '[data-tour="demo-encounter"]',
        title: 'Open the patient',
        body: `${DEMO_PATIENT} is mid-visit for a ${DEMO_COMPLAINT}. This one record is where the whole visit lives.`,
      },
      {
        key: 'journey-lifecycle',
        element: LIFECYCLE_ANCHOR,
        title: 'One connected record',
        body: 'Intake → assessment → physical exam → diagnosis → labs → treatment, all in a single encounter, not scattered across screens.',
        prep: gotoSoap(null),
      },
      {
        key: 'journey-soap',
        element: '[data-tour="soap-navigation"]',
        title: 'Captured as SOAP',
        body: 'Everything is written into a structured, FHIR-aligned SOAP note as the visit unfolds.',
        prep: async ({ navigateToSection }) => {
          navigateToSection('subjective');
          await new Promise((r) => setTimeout(r, 250));
        },
      },
      {
        key: 'journey-close',
        title: 'That\'s the full journey',
        body: 'Speech-to-note, a real ICD-10 database, an on-demand AI assistant, and a FHIR-aligned record. One continuous workflow, built end to end.',
      },
    ],
  },
];

export const getChapter = (id) => chapters.find((c) => c.id === id) || null;

export const nextChapterId = (id) => {
  const idx = chapters.findIndex((c) => c.id === id);
  if (idx === -1 || idx === chapters.length - 1) return null;
  return chapters[idx + 1].id;
};
