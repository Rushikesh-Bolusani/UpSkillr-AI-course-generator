import { useState } from "react";
import SitePage from "@/components/site/SitePage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// Same address as the Terms page. There is no mail server, so Send opens the visitor's own mail app.
const CONTACT_EMAIL = "rushikeshbolusani2006@gmail.com";

const ContactUs = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const onSubmit = (e) => {
    e.preventDefault();
    const subject = `Message from ${form.name.trim()}`;
    const body = `${form.message.trim()}\n\nFrom: ${form.name.trim()} <${form.email.trim()}>`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <SitePage title="Contact" eyebrow="Get in touch" intro="Questions, feedback or a request for more courses? Send a message.">
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border bg-card p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Name
            <Input required maxLength={100} value={form.name} onChange={set("name")} placeholder="Your name" />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Email
            <Input required type="email" maxLength={200} value={form.email} onChange={set("email")} placeholder="you@example.com" />
          </label>
        </div>
        <label className="block space-y-1.5 text-sm font-medium">Message
          <Textarea required maxLength={3000} value={form.message} onChange={set("message")} placeholder="How can we help?" className="min-h-36" />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Send opens your email app with this message addressed to {CONTACT_EMAIL}.</p>
          <Button type="submit" variant="startButton">Send message</Button>
        </div>
      </form>
    </SitePage>
  );
};

export default ContactUs;
