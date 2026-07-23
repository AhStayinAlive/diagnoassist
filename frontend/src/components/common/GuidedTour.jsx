import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { driver } from 'driver.js';
import { Compass } from 'lucide-react';
import { useNavigation } from '../../contexts/NavigationContext';
import 'driver.js/dist/driver.css';

const TOUR_SEEN_KEY = 'diagnoassist_guided_tour_seen_v1';
const DEMO_ENCOUNTER_PATH = '/patient/P001/episode/E001';

const waitForElement = (selector, timeout = 5000) => new Promise((resolve) => {
  const startedAt = Date.now();
  const find = () => {
    const element = document.querySelector(selector);
    if (element || Date.now() - startedAt >= timeout) {
      resolve(element);
      return;
    }
    window.setTimeout(find, 80);
  };
  find();
});

export default function GuidedTour() {
  const navigate = useNavigate();
  const location = useLocation();
  const { navigateToSection } = useNavigation();
  const activeDriverRef = useRef(null);
  const autoStartedRef = useRef(false);

  const startTour = useCallback(async () => {
    activeDriverRef.current?.destroy();

    if (location.pathname !== '/' && location.pathname !== '/dashboard') {
      navigate('/');
    }
    const dashboard = await waitForElement('[data-tour="dashboard"]');
    if (!dashboard) return;

    localStorage.setItem(TOUR_SEEN_KEY, 'true');

    const tour = driver({
      animate: true,
      allowClose: true,
      overlayClickBehavior: 'none',
      showProgress: true,
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: 'Next',
      prevBtnText: 'Back',
      doneBtnText: 'Finish',
      steps: [
        {
          element: '[data-tour="dashboard"]',
          popover: {
            title: 'A working clinical dashboard',
            description: 'The demo opens inside the product with a doctor, patients, and active work already loaded.'
          }
        },
        {
          element: '[data-tour="demo-encounter"]',
          popover: {
            title: 'Continue an active encounter',
            description: 'This patient record is in progress, so every workflow is ready to explore.',
            onNextClick: async () => {
              navigate(DEMO_ENCOUNTER_PATH);
              if (await waitForElement('[data-tour="encounter-lifecycle"]')) {
                tour.moveNext();
              }
            }
          }
        },
        {
          element: '[data-tour="encounter-lifecycle"]',
          popover: {
            title: 'The full encounter lifecycle',
            description: 'Follow care from intake through assessment, exam, diagnosis, labs, and treatment in one workspace.'
          }
        },
        {
          element: '[data-tour="voice-documentation"]',
          popover: {
            title: 'Speech becomes structured notes',
            description: 'Dictation uses your browser’s real speech recognition, then organizes the transcript into the encounter.'
          }
        },
        {
          element: '[data-tour="soap-navigation"]',
          popover: {
            title: 'FHIR R4-aligned SOAP structure',
            description: 'Subjective, Objective, Assessment, and Plan keep the note structured and ready for interoperable records.',
            onNextClick: async () => {
              navigateToSection('assessment');
              if (await waitForElement('[data-tour="ai-insight"]')) {
                tour.moveNext();
              }
            }
          }
        },
        {
          element: '[data-tour="ai-insight"]',
          popover: {
            title: 'Differential insight on demand',
            description: 'Open the clinical assistant whenever you want a second-pass differential or reasoning prompt.',
            onNextClick: async () => {
              if (await waitForElement('[data-tour="icd10-coding"]')) {
                tour.moveNext();
              }
            }
          }
        },
        {
          element: '[data-tour="icd10-coding"]',
          popover: {
            title: 'Real ICD-10 coding search',
            description: 'Search the bundled clinical database by diagnosis or code and attach a result to the assessment.'
          }
        },
        {
          element: '[data-tour="ranked-differential"]',
          popover: {
            title: 'AI-ranked differential',
            description: 'Candidate diagnoses are ordered with clear probability scores and the evidence behind the ranking.'
          }
        }
      ],
      onDestroyed: () => {
        activeDriverRef.current = null;
      }
    });

    activeDriverRef.current = tour;
    tour.drive();
  }, [location.pathname, navigate, navigateToSection]);

  useEffect(() => {
    if (
      !autoStartedRef.current &&
      (location.pathname === '/' || location.pathname === '/dashboard') &&
      !localStorage.getItem(TOUR_SEEN_KEY)
    ) {
      const timer = window.setTimeout(() => {
        autoStartedRef.current = true;
        startTour();
      }, 500);
      return () => window.clearTimeout(timer);
    }
  }, [location.pathname, startTour]);

  useEffect(() => () => activeDriverRef.current?.destroy(), []);

  return (
    <button
      type="button"
      onClick={startTour}
      className="fixed right-4 top-14 z-[45] inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
      aria-label="Take the guided product tour"
    >
      <Compass className="h-4 w-4" />
      Take the tour
    </button>
  );
}
