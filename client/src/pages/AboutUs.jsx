import { Link } from "react-router-dom";
import SitePage from "@/components/site/SitePage";
import { Button } from "@/components/ui/button";

const facts = [
  ["Outline first", "You choose a category, topic, level, length and number of chapters. Gemini drafts an outline you can edit before anything else is written."],
  ["Then every chapter", "Each chapter is written in its own request, with a matching YouTube video. A failed chapter can be retried without losing the rest."],
  ["Learn and check", "Mark chapters done as you read, take a five-question quiz per chapter, and get a certificate when you finish."],
  ["Share with everyone", "Finished courses are public. Anyone with the link can read them, and they appear in Explore."],
];

const AboutUs = () => (
  <SitePage title="About UpSkillr" eyebrow="About" intro="UpSkillr turns a topic into a complete, structured course in a few minutes.">
    <div className="grid gap-4 sm:grid-cols-2">
      {facts.map(([title, text]) => (
        <div key={title} className="rounded-2xl border bg-card p-6">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{text}</p>
        </div>
      ))}
    </div>
    <p className="mt-8 text-muted-foreground">
      It's an open-source PERN app (PostgreSQL, Express, React, Node), with sign-in by Clerk and content by Google Gemini.
    </p>
    <Button asChild variant="startButton" className="mt-6"><Link to="/create-course">Create a course</Link></Button>
  </SitePage>
);

export default AboutUs;
