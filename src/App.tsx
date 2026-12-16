import Board from './module/Board'
import bombomb from '../public/images/bobomb-color.gif'
import { BombombBackground } from './components/BobombBackground'

function App() {
  return (
      <div id='game' className='relative min-h-screen overflow-x-clip p-4 sm:p-8'>
         <header className={`flex w-full justify-center items-center`}>
               <h1 className='text-4xl sm:text-6xl font-sans font-bold'>Bombsnifferdle</h1>
         </header>
         <BombombBackground bombomb={bombomb}/>
         <main className='flex items-center justify-center pt-6'>
               <Board/>
         </main>
      </div>
  )
}

export default App
