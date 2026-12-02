import type { ReactNode } from 'react';
import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { AppPage } from './pages/AppPage';
import { HistoryPage } from './pages/HistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ResearchPage } from './pages/ResearchPage';
import { SampleReviewPage } from './pages/SampleReviewPage';
import { NdaReviewPage } from './pages/NdaReviewPage';
import { TermsReaderPage } from './pages/TermsReaderPage';
import { OfferReviewPage } from './pages/OfferReviewPage';
import { FreelanceReviewPage } from './pages/FreelanceReviewPage';
import { OfferComparisonPage } from './pages/OfferComparisonPage';
import { PrivacyDataPage } from './pages/PrivacyDataPage';
import { SavedReviewPage, SavedReviewsPage } from './pages/SavedReviewsPage';
import { localDocumentAccessAvailable, localNdaReviewAvailable } from './lib/ndaReview';

// Opacity only: a transform or filter here would re-anchor the landing
// page's position:fixed navbar to this wrapper.
function PageFade({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.3, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } }}
    >
      {children}
    </motion.div>
  );
}

function App() {
  const location = useLocation();

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageFade><LandingPage /></PageFade>} />
          <Route path="/dashboard" element={<PageFade><DashboardPage /></PageFade>} />
          <Route path="/app" element={localDocumentAccessAvailable() ? <PageFade><AppPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/review/sample-nda" element={<PageFade><SampleReviewPage /></PageFade>} />
          <Route path="/review/terms" element={<PageFade><TermsReaderPage /></PageFade>} />
          <Route path="/review/offer" element={<PageFade><OfferReviewPage /></PageFade>} />
          <Route path="/review/freelance" element={<PageFade><FreelanceReviewPage /></PageFade>} />
          <Route path="/compare" element={<PageFade><OfferComparisonPage /></PageFade>} />
          <Route path="/review/nda" element={localNdaReviewAvailable() ? <PageFade><NdaReviewPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/reviews" element={localNdaReviewAvailable() ? <PageFade><SavedReviewsPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/reviews/:id" element={localNdaReviewAvailable() ? <PageFade><SavedReviewPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/history" element={localDocumentAccessAvailable() ? <PageFade><HistoryPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/analytics" element={localDocumentAccessAvailable() ? <PageFade><AnalyticsPage /></PageFade> : <Navigate to="/review/sample-nda" replace />} />
          <Route path="/privacy" element={<PageFade><PrivacyDataPage /></PageFade>} />
          <Route path="/research" element={<PageFade><ResearchPage /></PageFade>} />
        </Routes>
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
