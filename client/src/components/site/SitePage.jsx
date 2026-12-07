import PageTitle from "@/components/PageTitle";
import Footer from "./Footer";
import Header from "./Header";

// Public text pages (About, Contact, Terms): site header, a titled column, footer.
const SitePage = ({ title, eyebrow, intro, children }) => (
  <>
    <PageTitle title={`${title} | UpSkillr`} />
    <Header />
    <main className="bg-glow">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        {eyebrow && <p className="text-sm font-medium text-primary">{eyebrow}</p>}
        <h1 className="mt-1 text-4xl font-bold tracking-tight">{title}</h1>
        {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </main>
    <Footer />
  </>
);

export default SitePage;
