import { Link } from "react-router-dom";

// The wordmark: "UpSkillr" with the 🧠 emoji, tinted to the brand color in a bubble, as the dot of the i (a dotless ı under the icon).
// Screen readers get the plain name; the drawn letters are hidden from them.
export const Wordmark = ({ className = "" }) => (
  <span className={`font-semibold tracking-wide ${className}`}>
    <span className="sr-only">UpSkillr</span>
    <span aria-hidden>
      UpSk
      <span className="relative inline-block">
        ı
        <span className="absolute -top-[0.49em] left-1/2 flex size-[0.65em] -translate-x-1/2 items-center justify-center rounded-full bg-brand/15 ring-1 ring-brand/40">
          {/* emoji colors are fixed, so tint it to the brand hue (256) with a filter */}
          <span className="text-[0.4em] leading-none tracking-normal [filter:grayscale(1)_sepia(1)_saturate(5)_hue-rotate(202deg)_brightness(0.75)] dark:[filter:grayscale(1)_sepia(1)_saturate(5)_hue-rotate(202deg)]">🧠</span>
        </span>
      </span>
      llr<span className="text-brand">.</span>
    </span>
  </span>
);

const Logo = ({ to = "/", className = "" }) => (
  <Link to={to} className={`flex items-center ${className}`}>
    <Wordmark className="text-2xl" />
  </Link>
);

export default Logo;
