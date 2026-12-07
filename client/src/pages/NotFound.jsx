import { Link } from "react-router-dom";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <div className="grid min-h-screen place-items-center bg-glow p-6 text-center">
    <PageTitle title="Page not found | UpSkillr" />
    <div>
      <p className="text-gradient text-7xl font-bold">404</p>
      <h1 className="mt-4 text-2xl font-bold">This page doesn't exist</h1>
      <p className="mt-2 text-muted-foreground">The link may be broken, or the course was deleted.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild variant="outline"><Link to="/explore-course">Explore courses</Link></Button>
        <Button asChild><Link to="/">Go home</Link></Button>
      </div>
    </div>
  </div>
);

export default NotFound;
