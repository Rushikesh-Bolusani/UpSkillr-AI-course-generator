import { Link } from "react-router-dom";

const Logo = ({ to = "/", className = "" }) => (
  <Link to={to} className={`flex items-center gap-2.5 ${className}`}>
    <img src="/logo.png" width={36} height={36} alt="" className="rounded-lg" />
    <span className="text-lg font-semibold tracking-tight">
      UpSkillr<span className="text-primary">.</span>
    </span>
  </Link>
);

export default Logo;
