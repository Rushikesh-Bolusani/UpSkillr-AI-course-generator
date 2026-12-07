import { HiOutlineMoon, HiOutlineSun } from "react-icons/hi2";
import { useTheme } from "@/lib/theme";

const ThemeToggle = ({ className = "" }) => {
  const { dark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
      className={`inline-flex items-center justify-center rounded-full p-2 text-xl hover:bg-accent ${className}`}
    >
      {dark ? <HiOutlineSun /> : <HiOutlineMoon />}
    </button>
  );
};

export default ThemeToggle;
