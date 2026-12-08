import { useEffect, useState } from "react";
import { useUser } from "@clerk/react";
import toast from "react-hot-toast";
import { HiOutlineCamera } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // Clerk's limit for profile images
const BIO_MAX = 300;

// Photo, name and bio live in the user's Clerk account; afterwards the server copies name and photo onto their courses.
const EditProfileDialog = ({ open, onOpenChange, api, onSaved }) => {
  const { user } = useUser();
  const [photo, setPhoto] = useState(); // a File to upload, null to remove, undefined to keep
  const [preview, setPreview] = useState();
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setPhoto(undefined);
    setPreview(undefined);
    setBio(typeof user.unsafeMetadata?.bio === "string" ? user.unsafeMetadata.bio : "");
  }, [open, user]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pick = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Pick an image file (JPG, PNG, GIF or WebP)");
    if (file.size > MAX_PHOTO_BYTES) return toast.error("Pick an image under 10 MB");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      if (photo !== undefined) await user.setProfileImage({ file: photo });
      await user.update({
        firstName: form.get("firstName").trim(),
        lastName: form.get("lastName").trim(),
        // customPhoto: an uploaded photo replaces the default (and its "+" badge); removing it brings the default back.
        unsafeMetadata: { ...user.unsafeMetadata, bio: bio.trim(), ...(photo !== undefined && { customPhoto: photo !== null }) },
      });
      await user.reload();
      await api.post("/profiles/me/sync");
      toast.success("Profile saved");
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(e.errors?.[0]?.longMessage || e.message || "Couldn't save your profile");
    } finally {
      setSaving(false);
    }
  };

  const shown = photo === null ? null : preview || (user?.hasImage ? user.imageUrl : null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>Your photo, name and bio show on your public profile and on your courses.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-4">
            {shown ? (
              <img src={shown} alt="" className="size-20 rounded-full object-cover" />
            ) : (
              <span className="grid size-20 place-items-center rounded-full bg-muted text-2xl font-semibold text-muted-foreground" aria-hidden>
                {(user?.firstName || user?.fullName || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <label className="cursor-pointer focus-within:ring-2 focus-within:ring-ring">
                  <HiOutlineCamera aria-hidden /> {shown ? "Change photo" : "Upload photo"}
                  <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" onChange={pick} />
                </label>
              </Button>
              {shown && (
                <Button type="button" variant="ghost" size="sm" onClick={() => { setPhoto(null); setPreview(undefined); }}>
                  Remove
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              First name
              <Input name="firstName" required maxLength={60} defaultValue={user?.firstName ?? ""} autoComplete="given-name" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Last name
              <Input name="lastName" maxLength={60} defaultValue={user?.lastName ?? ""} autoComplete="family-name" />
            </label>
          </div>

          <label className="grid gap-1.5 text-sm font-medium">
            Bio
            <Textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))} rows={4} placeholder="What you teach, learn or care about" aria-describedby="bio-count" />
            <span id="bio-count" className="text-xs font-normal text-muted-foreground">{bio.length}/{BIO_MAX}</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileDialog;
