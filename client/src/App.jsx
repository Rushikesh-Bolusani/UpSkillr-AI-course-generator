import { lazy, Suspense, useState } from "react";
import { Outlet, Route, Routes } from "react-router-dom";
import { RedirectToSignIn, Show, SignIn, SignUp } from "@clerk/react";
import DashboardHeader from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { UserCourseListContext } from "@/context/UserCourseListContext";
import { UserInputContext } from "@/context/UserInputContext";
import AboutUs from "@/pages/AboutUs";
import AuthPage from "@/pages/AuthPage";
import ContactUs from "@/pages/ContactUs";
import Header from "@/components/site/Header";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import TermsAndCondition from "@/pages/TermsAndCondition";

const AdminUsers = lazy(() => import("@/pages/AdminUsers"));
const Course = lazy(() => import("@/pages/Course"));
const CourseFinish = lazy(() => import("@/pages/CourseFinish"));
const CourseLayout = lazy(() => import("@/pages/CourseLayout"));
const CourseStart = lazy(() => import("@/pages/CourseStart"));
const Certificate = lazy(() => import("@/pages/Certificate"));
const CreateCourse = lazy(() => import("@/pages/CreateCourse"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Explore = lazy(() => import("@/pages/Explore"));
const ExplorePublic = lazy(() => import("@/pages/ExplorePublic"));
const Logout = lazy(() => import("@/pages/Logout"));
const Profile = lazy(() => import("@/pages/Profile"));
const Progress = lazy(() => import("@/pages/Progress"));
const Upgrade = lazy(() => import("@/pages/Upgrade"));

const Protected = () => (
  <>
    <Show when="signed-in"><Outlet /></Show>
    <Show when="signed-out"><RedirectToSignIn /></Show>
  </>
);

// Signed-in pages: sidebar (profile + menu) on desktop, header with a menu on mobile.
const AppLayout = () => {
  // { isAdmin, courseCount, courseLimit } from GET /api/me
  const [account, setAccount] = useState();
  const [userCourseInput, setUserCourseInput] = useState({});
  return (
    <UserCourseListContext.Provider value={{ account, setAccount }}>
      <UserInputContext.Provider value={{ userCourseInput, setUserCourseInput }}>
        <Sidebar />
        <div className="md:pl-64">
          <DashboardHeader />
          <main className="mx-auto max-w-6xl p-4 sm:p-6 md:p-8"><Outlet /></main>
        </div>
      </UserInputContext.Provider>
    </UserCourseListContext.Provider>
  );
};

// Course, Explore and profile links are shared publicly: visitors get the site header, signed-in users the app layout.
const CourseShell = () => (
  <>
    <Show when="signed-in"><AppLayout /></Show>
    <Show when="signed-out">
      <Header />
      <main className="mx-auto max-w-6xl p-4 sm:p-6 md:p-10"><Outlet /></main>
    </Show>
  </>
);

const App = () => (
  <Suspense fallback={null}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/contact" element={<ContactUs />} />
      <Route path="/terms" element={<TermsAndCondition />} />
      <Route path="/sign-in/*" element={<AuthPage><SignIn routing="path" path="/sign-in" /></AuthPage>} />
      <Route path="/sign-up/*" element={<AuthPage><SignUp routing="path" path="/sign-up" /></AuthPage>} />
      <Route element={<CourseShell />}>
        <Route path="/course/:courseId" element={<Course />} />
        <Route path="/explore-course" element={<ExplorePublic />} />
        <Route path="/u/:userId" element={<Profile />} />
      </Route>
      <Route path="/course/:courseId/start" element={<CourseStart />} />
      <Route path="/course/:courseId/certificate" element={<Certificate />} />
      <Route element={<Protected />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/explore" element={<Explore />} />
          <Route path="/dashboard/progress" element={<Progress />} />
          <Route path="/dashboard/upgrade" element={<Upgrade />} />
          <Route path="/dashboard/admin-users" element={<AdminUsers />} />
          <Route path="/dashboard/logout" element={<Logout />} />
          <Route path="/create-course" element={<CreateCourse />} />
          <Route path="/create-course/:courseId" element={<CourseLayout />} />
          <Route path="/create-course/:courseId/finish" element={<CourseFinish />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

export default App;
