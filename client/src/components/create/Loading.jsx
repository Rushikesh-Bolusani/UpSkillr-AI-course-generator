import React from 'react'
import { Progress } from '@/components/ui/progress'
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
  
const Loading = ({loading, progress}) => {
  return (

<AlertDialog open={loading}>
 
  <AlertDialogContent>
    <AlertDialogHeader>
    
      <AlertDialogTitle className="sr-only">Generating course</AlertDialogTitle>
      <AlertDialogDescription asChild>
        <div className='flex items-center flex-col py-12'>
            <img src={'/LoadingCourse.gif'} width={100} height={100} alt="" />
            <h2 className='text-center'>Generating your course. Please keep this tab open until it finishes.</h2>
            {progress && (
              <div className='w-full max-w-xs mt-4 text-center'>
                <Progress value={(progress.done / progress.total) * 100} aria-label='Chapters written' />
                <p className='text-sm text-muted-foreground mt-2'>{progress.done} of {progress.total} chapters written. Keep this tab open.</p>
              </div>
            )}
        </div>
      </AlertDialogDescription>
    </AlertDialogHeader>
    
  </AlertDialogContent>
</AlertDialog>

  )
}

export default Loading
