import React from 'react'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"
  
const Loading = ({loading}) => {
  return (

<AlertDialog open={loading}>
 
  <AlertDialogContent>
    <AlertDialogHeader>
    
      <AlertDialogTitle className="sr-only">Generating course</AlertDialogTitle>
      <AlertDialogDescription asChild>
        <div className='flex items-center flex-col py-12'>
            <img src={'/LoadingCourse.gif'} width={100} height={100} alt="" />
            <h2>Please wait... Ai working on your Course.</h2>
        </div>
      </AlertDialogDescription>
    </AlertDialogHeader>
    
  </AlertDialogContent>
</AlertDialog>

  )
}

export default Loading
