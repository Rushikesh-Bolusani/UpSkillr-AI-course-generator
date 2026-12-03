import { useState } from "react";
import toast from "react-hot-toast";
import { HiPencilSquare } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const EditDialog = ({ heading, name, description, onSave }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await onSave(form.get("name"), form.get("description"));
      setOpen(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label={heading}><HiPencilSquare /></DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader><DialogTitle>{heading}</DialogTitle></DialogHeader>
          <label>Course Title<Input name="name" required defaultValue={name} /></label>
          <label>Course Description<Textarea name="description" required className="h-40" defaultValue={description} /></label>
          <DialogFooter><Button type="submit" disabled={saving}>Update</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditDialog;
