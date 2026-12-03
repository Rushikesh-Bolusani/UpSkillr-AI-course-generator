import { lazy, Suspense, useState } from "react";
import { Outlet, Route, Routes } from "react-router-dom";
import { RedirectToSignIn, SignedIn, SignedOut, SignIn, SignUp } from "@clerk/clerk-react";
import DashboardHeader from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import { UserCourseListContext } from "@/context/UserCourseListContext";
import { UserInputContext } from "@/context/UserInputContext";
import AboutUs from "@/pages/AboutUs";
import AuthPage from "@/pages/AuthPage";
import ContactUs from "@/pages/ContactUs";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import TermsAndCondition from "@/pages/TermsAndCondition";

const AdminUsers = lazy(() => import("@/pages/AdminUsers"));
const Course = lazy(() => import("@/pages/Course"));
const CourseFinish = lazy(() => import("@/pages/CourseFinish"));
const CourseLayout = lazy(() => import("@/pages/CourseLayout"));
const CourseStart = lazy(() => import("@/pages/CourseStart"));
const CreateCourse = lazy(() => import("@/pages/CreateCourse"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Explore = lazy(() => import("@/pages/Explore"));
const ExplorePublic = lazy(() => import("@/pages/ExplorePublic"));
const Logout = lazy(() => import("@/pages/Logout"));
const Upgrade = lazy(() => import("@/pages/Upgrade"));

const Protected = () => (
  <>
    <SignedIn><Outlet /></SignedIn>
    <SignedOut><RedirectToSignIn /></SignedOut>
  </>
);

const DashboardLayout = () => {
  // { isAdmin, courseCount, courseLimit } from GET /api/me
  const [account, setAccount] = useState();
  return (
    <UserCourseListContext.Provider value={{ account, setAccount }}>
      <div className="md:w-64 hidden md:block"><Sidebar /></div>
      <div className="md:ml-64">
        <DashboardHeader />
        <div className="p-10"><Outlet /></div>
      </div>
    </UserCourseListContext.Provider>
  );
};

const CreateCourseLayout = () => {
  const [userCourseInput, setUserCourseInput] = useState({});
  const [account, setAccount] = useState();
  return (
    <UserCourseListContext.Provider value={{ account, setAccount }}>
      <UserInputContext.Provider value={{ userCourseInput, setUserCourseInput }}>
        <DashboardHeader />
        <Outlet />
      </UserInputContext.Provider>
    </UserCourseListContext.Provider>
  );
};

const App = () => (
  <Suspense fallback={null}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/contact" element={<ContactUs />} />
      <Route path="/terms" element={<TermsAndCondition />} />
      <Route path="/explore-course" element={<ExplorePublic />} />
      <Route path="/sign-in/*" element={<AuthPage><SignIn routing="path" path="/sign-in" /></AuthPage>} />
      <Route path="/sign-up/*" element={<AuthPage><SignUp routing="path" path="/sign-up" /></AuthPage>} />
      <Route path="/course/:courseId" element={<Course />} />
      <Route path="/course/:courseId/start" element={<CourseStart />} />
      <Route element={<Protected />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="explore" element={<Explore />} />
          <Route path="upgrade" element={<Upgrade />} />
          <Route path="admin-users" element={<AdminUsers />} />
          <Route path="logout" element={<Logout />} />
        </Route>
        <Route path="/create-course" element={<CreateCourseLayout />}>
          <Route index element={<CreateCourse />} />
          <Route path=":courseId" element={<CourseLayout />} />
          <Route path=":courseId/finish" element={<CourseFinish />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

export default App;
