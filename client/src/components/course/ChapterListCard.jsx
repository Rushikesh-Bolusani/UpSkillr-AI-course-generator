import React from 'react'
import { HiCheck, HiOutlineClock } from 'react-icons/hi2'

const ChapterListCard = ({chapter,index,done}) => {
  return (
    <div className='grid grid-cols-5 p-2 items-center border-b'>
         <div>
            <h2 className={`w-8 h-8 flex items-center justify-center p-2 text-white rounded-full ${done ? 'bg-green-600' : 'bg-primary'}`} aria-label={done ? 'Completed' : undefined}>{done ? <HiCheck /> : index+1}</h2>
         </div>
         <div className='col-span-4'>
              <h2 className='font-medium'>{chapter?.name}</h2>
              <h2 className='flex items-center gap-1 text-sm text-primary'><HiOutlineClock /> {chapter?.duration}</h2>
         </div>
    </div>
  )
}

export default ChapterListCard