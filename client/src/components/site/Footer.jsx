import { Link } from "react-router-dom";
import { FaLinkedin } from "react-icons/fa6";
import { RxGithubLogo } from "react-icons/rx";
import Logo from "@/components/Logo";

const columns = [
  { title: "Product", links: [["Explore courses", "/explore-course"], ["Create a course", "/create-course"], ["Dashboard", "/dashboard"]] },
  { title: "Company", links: [["About", "/about"], ["Contact", "/contact"], ["Terms & Conditions", "/terms"]] },
];

const Footer = () => (
  <footer className="border-t bg-muted/30">
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
      <div className="md:col-span-2 space-y-3">
        <Logo />
        <p className="max-w-sm text-sm text-muted-foreground">
          Turn any topic into a structured course with chapters, videos and quizzes, written by AI and edited by you.
        </p>
        <div className="flex gap-3 text-xl text-muted-foreground">
          <a href="https://github.com/Rushikesh-Bolusani" target="_blank" rel="noreferrer" aria-label="GitHub" className="hover:text-foreground">
            <RxGithubLogo />
          </a>
          <a href="https://www.linkedin.com/in/rushikesh-bolusani-2527992b0" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-foreground">
            <FaLinkedin />
          </a>
        </div>
      </div>
      {columns.map((c) => (
        <div key={c.title}>
          <h3 className="text-sm font-semibold">{c.title}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {c.links.map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="text-muted-foreground hover:text-foreground">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    <div className="border-t py-6 text-center text-xs text-muted-foreground">
      © {new Date().getFullYear()} UpSkillr. Built with PostgreSQL, Express, React and Node.
    </div>
  </footer>
);

export default Footer;
