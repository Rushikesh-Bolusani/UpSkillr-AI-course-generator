import { Link } from "react-router-dom";
import React from 'react'
import { Button } from '@/components/ui/button'

const Upgrade = () => {
  return (
    <div className="p-6 max-w-2xl mx-auto text-center space-y-4">
      <h2 className="font-semibold text-2xl">Upgrade Your Plan</h2>
      <p className="text-muted-foreground">
        You've reached the free course limit. Contact the administrator to request more courses.
      </p>
      <Link to="/contact">
        <Button variant="startButton">Contact Us</Button>
      </Link>
    </div>
  )
}

export default Upgrade
