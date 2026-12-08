import { useUser } from "@clerk/react";
import { HiPlus } from "react-icons/hi2";

// True until the signed-in user uploads a photo here. Google's letter avatar counts as default,
// since it can't be told apart from a real Google photo.
// shortcut: a photo uploaded through Clerk's own account screen doesn't set the flag; the badge stays until one is uploaded here.
export const useDefaultPhoto = () => {
  const { user } = useUser();
  return Boolean(user) && !user.unsafeMetadata?.customPhoto;
};

// The one avatar used everywhere a user appears. `add` shows a "+" badge (your own photo, still the default).
const UserAvatar = ({ src, alt = "", className = "size-8", add = false }) => (
  <span className={`relative inline-block shrink-0 ${className}`}>
    <img src={src} alt={alt} className="size-full rounded-full bg-muted object-cover" />
    {add && (
      <span className="absolute -bottom-0.5 -right-0.5 grid size-[38%] min-w-3.5 min-h-3.5 place-items-center rounded-full bg-primary text-white ring-2 ring-background" aria-hidden>
        <HiPlus className="size-3/4" strokeWidth={1.5} />
      </span>
    )}
  </span>
);

export default UserAvatar;
