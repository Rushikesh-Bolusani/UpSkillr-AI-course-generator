import { UserInputContext } from "@/context/UserInputContext";
import CategoryList from "@/shared/CategoryList";
import React, { useContext } from "react";

const SelectCategory = () => {
  const { userCourseInput, setUserCourseInput } = useContext(UserInputContext);
  const handleCategoryChange = (category) => {
    setUserCourseInput((prev) => ({
      ...prev,
      category: category,
    }));
  };
  return (
    <div className="">
      <h2 className="my-5">Select the course category</h2>
      <div className="grid grid-cols-3 gap-10  ">
        {CategoryList.map((item, index) => (
          <div
            key={item.id}
            className={`flex flex-col p-5 border items-center rounded-xl hover:border-primary hover:bg-primary/10 cursor-pointer ${
              userCourseInput?.category == item.name &&
              "border-primary bg-primary/10"
            }`}
            onClick={() => handleCategoryChange(item.name)}
          >
                        <h2>{item.name}</h2>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SelectCategory;
