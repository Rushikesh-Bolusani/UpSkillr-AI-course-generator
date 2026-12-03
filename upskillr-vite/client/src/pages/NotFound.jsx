import { Link } from "react-router-dom";
import PageTitle from "@/components/PageTitle";

const NotFound = () => (
  <div className="flex flex-col items-center justify-center h-screen text-center">
    <PageTitle title="Page Not Found | AI Course Generator" />
    <h1 className="text-4xl font-bold mb-4">404 - Page Not Found</h1>
    <p className="text-lg mb-6">Sorry, the page you are looking for does not exist.</p>
    <Link to="/" className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-700">
      Go Back to Homepage
    </Link>
  </div>
);

export default NotFound;
