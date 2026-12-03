import PageTitle from "@/components/PageTitle";
import Header from "@/components/site/Header";
import Explore from "./Explore";

const ExplorePublic = () => (
  <>
    <PageTitle title="Explore Courses | AI Course Generator" />
    <Header />
    <div className="p-10"><Explore /></div>
  </>
);

export default ExplorePublic;
