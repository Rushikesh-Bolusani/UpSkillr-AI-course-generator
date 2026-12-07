import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RxGithubLogo } from "react-icons/rx";
import ThemeToggle from "@/components/ThemeToggle";

import React from "react";

const Header = () => {
  return (
    <>
    <div className="flex justify-between gap-4 p-5 shadow-sm items-center">
      <div className="flex items-center gap-2">
      <Link  to={'/'}  className="flex justify-center items-center gap-2">
      <img src={'/logo.png'} width={44} height={44} alt="Logo" /> <span className="hidden sm:inline font-bold text-xl">AI Course Generator</span>
      </Link>
      </div>
      <div className="flex justify-center items-center gap-4 sm:gap-10 cursor-pointer">
       <ThemeToggle />
       <a href="https://github.com/Rushikesh-Bolusani/UpSkillr-AI-course-generator" target="_blank" rel="noreferrer" aria-label="GitHub">
         <RxGithubLogo className="text-3xl"/>
       </a>          
      <Link to={'/dashboard'} >

      <Button variant="startButton" > Get started</Button>
      </Link>
      </div>
    </div>
    </>
  );
};

export default Header;
