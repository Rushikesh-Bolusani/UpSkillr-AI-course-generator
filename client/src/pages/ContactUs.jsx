import PageTitle from "@/components/PageTitle";
import React, { useState } from 'react'
import Header from '@/components/site/Header'
import Footer from '@/components/site/Footer'


// Same address as the Terms page. There is no mail server, so Send opens the visitor's own mail app.
const CONTACT_EMAIL = "rushikeshbolusani2006@gmail.com";

const ContactUs = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    const subject = `Message from ${name.trim()}`;
    const body = `${message.trim()}

From: ${name.trim()} <${email.trim()}>`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  return (
    <>
    <Header/>
     <PageTitle title="Contact Us | AI Course Generator" />
      <div name="Contact" className='max-w-screen-2xl ontainer mx-auto px-4 md:px-20 my-10 '>
      <h2 className='text-3xl font-semibold mb-4 '>Contact Me</h2>
      <div className=''>
        <form onSubmit={onSubmit}  className='flex w-full flex-col  items-center gap-5 border bottom-1 p-3 shadow-sm'>
            <h2 className='text-2xl font-normal'>Send me a message</h2>
            <p className="text-muted-foreground text-center">Send opens your email app with this message ready to go to {CONTACT_EMAIL}.</p>
            <div className='w-full md:w-1/2 flex flex-col gap-2'>
                <input required aria-label='Name' name='name' value={name} onChange={(e) => setName(e.target.value)} className='w-full h-[50px] rounded-full leading-tight border border-input py-2 px-4 dark:bg-[#1c1b23]' type="text" placeholder='Name'/>

            </div>
            <div className='w-full md:w-1/2 flex flex-col gap-2'>
                <input required aria-label='Email' name='email' value={email} onChange={(e) => setEmail(e.target.value)} className='w-full h-[50px] rounded-full border border-input py-2 px-4  dark:bg-[#1c1b23]' type="email" placeholder='Email'  />
               
            </div>
            <div className='w-full md:w-1/2 flex  flex-col gap-2'>
                <textarea required aria-label='Message' name='message' value={message} onChange={(e) => setMessage(e.target.value)} className='w-full h-[140px] rounded-md border border-input py-2 px-4  dark:bg-[#1c1b23]'  placeholder='Enter Your Message'/>

            </div>
            <div className='w-1/2 flex items-center justify-center'>
                    <button type='submit' className='px-10 text-white font-medium py-3 bg-blue-400 outline-none hover:bg-blue-900 border  rounded-full' >Send</button>
            </div>
        </form>
      </div>
    </div>
  <Footer/>
    </>
  )
}

export default ContactUs
