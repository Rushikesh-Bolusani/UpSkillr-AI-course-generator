import PageTitle from "@/components/PageTitle";
import React from 'react'
import Header from '@/components/site/Header'
import Footer from '@/components/site/Footer'

const AboutUs = () => {
  return (
    <>
    <Header/>
    <PageTitle title="About Us | AI Course Generator" />
    <div className="container mx-auto px-4 py-8">
    <h1 className="text-2xl font-bold mb-4">About Us</h1>
    <p className="mb-4 text-xl">
      AI Course Generator turns a topic into a complete course. You choose a category, a level, a length and the number of chapters,
      and Gemini drafts an outline for you to review and edit.
    </p>
    <p className="mb-4 text-xl">
      Once the outline looks right, the app writes the content for every chapter and adds a related YouTube video to each one.
      You can track your progress as you read, and share any course with a link.
    </p>
    <p className="mb-4 text-lg">
      Courses you publish appear in Explore, where other learners can find them.
    </p>
  </div>
  <Footer/>
    </>
  )
}

export default AboutUs
