import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { SiteShell } from "@/components/layout/SiteShell";
import { PageTransition } from "@/components/layout/PageTransition";
import Home from "@/pages/Home";
import Rooted from "@/pages/Rooted";
import Work from "@/pages/Work";
import Projects from "@/pages/Projects";
import MuseLabRoom from "@/pages/MuseLabRoom";
import EchoRoom from "@/pages/EchoRoom";
import NommiRoom from "@/pages/NommiRoom";
import TeslaRoom from "@/pages/TeslaRoom";
import PwcRoom from "@/pages/PwcRoom";
import IroncladRoom from "@/pages/IroncladRoom";
import DifferRoom from "@/pages/DifferRoom";
import AirbnbRoom from "@/pages/AirbnbRoom";
import PoemSongRoom from "@/pages/PoemSongRoom";
import PomdpRoom from "@/pages/PomdpRoom";
import CreativeIndex from "@/pages/CreativeIndex";
import CreativeArt from "@/pages/CreativeArt";
import CreativePhotography from "@/pages/CreativePhotography";
import CreativePoetry from "@/pages/CreativePoetry";
import CreativeDreams from "@/pages/CreativeDreams";
import ThoughtsFoyer from "@/pages/ThoughtsFoyer";
import Thoughts from "@/pages/Thoughts";
import WritingIndex from "@/pages/WritingIndex";
import WritingArticle from "@/pages/WritingArticle";
import WritingEditor from "@/pages/WritingEditor";
import About from "@/pages/About";
import NotFound from "@/pages/NotFound";
import AskShirley from "@/pages/AskShirley";
import AskShirleyAuthor from "@/pages/AskShirleyAuthor";
import Insights from "@/pages/Insights";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { OwnerSessionProvider } from "@/hooks/useOwnerSession";
/** Addresses from before Work and Projects were split. */
function MovedToProjects() {
  const slug = useLocation().pathname.split("/")[2];
  return <Navigate to={`/projects/${slug}`} replace />;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <Home />
            </PageTransition>
          }
        />
        <Route
          path="/work"
          element={
            <PageTransition>
              <Work />
            </PageTransition>
          }
        />
        <Route
          path="/projects/muselab"
          element={
            <PageTransition>
              <MuseLabRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/echo"
          element={
            <PageTransition>
              <EchoRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/nommi"
          element={
            <PageTransition>
              <NommiRoom />
            </PageTransition>
          }
        />
        <Route
          path="/work/tesla"
          element={
            <PageTransition>
              <TeslaRoom />
            </PageTransition>
          }
        />
        <Route
          path="/work/pwc"
          element={
            <PageTransition>
              <PwcRoom />
            </PageTransition>
          }
        />
        <Route
          path="/work/ironclad"
          element={
            <PageTransition>
              <IroncladRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/rooted"
          element={
            <PageTransition>
              <Rooted />
            </PageTransition>
          }
        />
        {["muselab", "echo", "nommi", "rooted"].map((slug) => (
          <Route key={slug} path={`/work/${slug}`} element={<MovedToProjects />} />
        ))}
        <Route path="/work/:slug" element={<Navigate to="/work" replace />} />
        <Route
          path="/projects"
          element={
            <PageTransition>
              <Projects />
            </PageTransition>
          }
        />
        <Route path="/research" element={<Navigate to="/projects" replace />} />
        <Route
          path="/projects/differ"
          element={
            <PageTransition>
              <DifferRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/airbnb-rating-calibration"
          element={
            <PageTransition>
              <AirbnbRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/poem-to-song"
          element={
            <PageTransition>
              <PoemSongRoom />
            </PageTransition>
          }
        />
        <Route
          path="/projects/pomdp-aid-allocation"
          element={
            <PageTransition>
              <PomdpRoom />
            </PageTransition>
          }
        />
        <Route path="/research/:slug" element={<MovedToProjects />} />
        <Route path="/projects/:slug" element={<Navigate to="/projects" replace />} />
        <Route
          path="/creative"
          element={
            <PageTransition>
              <CreativeIndex />
            </PageTransition>
          }
        />
        <Route
          path="/creative/art"
          element={
            <PageTransition>
              <CreativeArt />
            </PageTransition>
          }
        />
        <Route
          path="/creative/photography"
          element={
            <PageTransition>
              <CreativePhotography />
            </PageTransition>
          }
        />
        <Route
          path="/creative/poetry"
          element={
            <PageTransition>
              <CreativePoetry />
            </PageTransition>
          }
        />
        <Route
          path="/creative/dreams"
          element={
            <PageTransition>
              <CreativeDreams />
            </PageTransition>
          }
        />
        <Route
          path="/thoughts"
          element={
            <PageTransition>
              <ThoughtsFoyer />
            </PageTransition>
          }
        />
        <Route
          path="/thoughts/passing"
          element={
            <PageTransition>
              <Thoughts />
            </PageTransition>
          }
        />
        <Route
          path="/thoughts/longer"
          element={
            <PageTransition>
              <WritingIndex />
            </PageTransition>
          }
        />
        <Route path="/writing" element={<Navigate to="/thoughts/longer" replace />} />
        <Route
          path="/writing/edit/:id"
          element={
            <PageTransition>
              <WritingEditor />
            </PageTransition>
          }
        />
        <Route
          path="/writing/:slug"
          element={
            <PageTransition>
              <WritingArticle />
            </PageTransition>
          }
        />
        <Route
          path="/about"
          element={
            <PageTransition>
              <About />
            </PageTransition>
          }
        />
        <Route path="/resume" element={<Navigate to="/work" replace />} />
        <Route path="/ask" element={<AskShirley />} />
        <Route path="/ask-shirley/author" element={<AskShirleyAuthor />} />
        <Route path="/insights" element={<Insights />} />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

const App = () => (
  <BrowserRouter>
    <OwnerSessionProvider>
      <AnalyticsProvider>
        <SiteShell>
          <AnimatedRoutes />
        </SiteShell>
      </AnalyticsProvider>
    </OwnerSessionProvider>
  </BrowserRouter>
);

export default App;
