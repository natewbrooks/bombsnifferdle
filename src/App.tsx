import { useState } from 'react'
import Board from './module/Board'
import bombomb from '../public/images/bombomb.gif'
import { BombombBackground } from './components/BombombBackground'

function App() {
  return (
     <div className='p-8'>
        <header className={`flex w-full justify-center items-center`}>
            <h1 className='text-4xl font-sans font-bold'>Bombsnifferdle</h1>
        </header>
         <BombombBackground bombomb={bombomb}/>
        <main className='flex items-center justify-center pt-20'>
            <Board/>
        </main>
     </div>
  )
}

export default App
